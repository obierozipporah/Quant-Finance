"use client";
import AdminProtection from "@/prot/prot";
import { useState, useEffect } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreVertical, PlusCircle, Trash2, Edit, Save, Search, Building } from "lucide-react";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/utils/supabase/client";

type Employee = {
  id: string;
  user_id?: string;
  personalDetails: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
    nationalId: string;
    gender: string;
    dateOfBirth: string;
    kraPin: string;
    nssfNo: string;
    shifNo: string;
    emergencyContact: {
      name: string;
      relationship: string;
      phone: string;
    };
  };
  employmentDetails: {
    jobTitle: string;
    jobTitleId: string;
    department: string;
    departmentId: string;
    hireDate: string;
    employmentStatus: "Full-time" | "Part-time" | "Contract" | "Terminated";
    salary: number;
    photo?: string;
    branchId: string;
    branchName: string;
    branchCategory: string;
  };
  bankingDetails: {
    bankName: string;
    bankBranch: string;
    bankAccountNumber: string;
  };
};

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [positions, setPositions] = useState<{ id: string; title: string }[]>([]);
  const [branches, setBranches] = useState<{ id: string; name: string; category: string }[]>([]);
  const [authUsers, setAuthUsers] = useState<{ id: string; email: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Filter states
  const [nameFilter, setNameFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");

  // Fetch employees, departments, positions, branches, and auth users from Supabase
  const fetchData = async () => {
    try {
      setIsLoading(true);

      // Fetch employees with all new fields including banking and branch details
      const { data: empData, error: empError } = await supabase
        .from("employees")
        .select(`
          id,
          user_id,
          first_name,
          last_name,
          email,
          phone,
          address,
          national_id,
          gender,
          date_of_birth,
          kra_pin,
          nssf_no,
          shif_no,
          hire_date,
          employment_status,
          salary,
          photo_url,
          emergency_contact_name,
          emergency_contact_phone,
          emergency_contact_relationship,
          department_id,
          position_id,
          bank_name,
          bank_branch,
          bank_account_number,
          departments:departments!employees_department_id_fkey (id, name),
          positions:positions!employees_position_id_fkey (id, title),
          branch_employees!branch_employees_employee_id_fkey (
            branch_id,
            branches (id, name, category)
          )
        `)
        .eq("status", "active");

      if (empError) throw new Error(`Failed to fetch employees: ${empError.message}`);

      const formattedEmployees: Employee[] = empData.map((emp) => {
        const branchAssignment = emp.branch_employees?.[0];
        const branch = branchAssignment?.branches;

        // 2. PERFECT SOLUTION: Fixed code with proper null checks
        const processEmployeeData = (emp: any, branchAssignment: any, branch: any) => {
          return {
            id: emp.id,
            user_id: emp.user_id,
            personalDetails: {
              firstName: emp.first_name || "",
              lastName: emp.last_name || "",
              email: emp.email,
              phone: emp.phone || "",
              address: emp.address || "",
              nationalId: emp.national_id || "",
              gender: emp.gender || "",
              dateOfBirth: emp.date_of_birth || "",
              kraPin: emp.kra_pin || "",
              nssfNo: emp.nssf_no || "",
              shifNo: emp.shif_no || "",
              emergencyContact: {
                name: emp.emergency_contact_name || "",
                relationship: emp.emergency_contact_relationship || "",
                phone: emp.emergency_contact_phone || "",
              },
            },
            employmentDetails: {
              // Fix 1: positions is a single object, not array
              jobTitle: emp.positions?.title || "",
              jobTitleId: emp.position_id || "",
              // Fix 2: departments is a single object, not array
              department: emp.departments?.name || "",
              departmentId: emp.department_id || "",
              hireDate: emp.hire_date,
              employmentStatus: emp.employment_status as "Full-time" | "Part-time" | "Contract" | "Terminated",
              salary: emp.salary || 0,
              photo: emp.photo_url,
              branchId: branchAssignment?.branch_id || "",
              // Fix 3 & 4: Handle branch properly (could be single object or array)
              branchName: branch?.name || "",
              branchCategory: branch?.category || "",
            },
            bankingDetails: {
              bankName: emp.bank_name || "",
              bankBranch: emp.bank_branch || "",
              bankAccountNumber: emp.bank_account_number || "",
            },
          };
        };

        return processEmployeeData(emp, branchAssignment, branch);
      });
      setEmployees(formattedEmployees);
      setFilteredEmployees(formattedEmployees);

      // Fetch departments
      const { data: deptData, error: deptError } = await supabase
        .from("departments")
        .select("id, name")
        .eq("is_active", true);
      if (deptError) throw new Error(`Failed to fetch departments: ${deptError.message}`);
      setDepartments(deptData || []);

      // Fetch positions
      const { data: posData, error: posError } = await supabase
        .from("positions")
        .select("id, title");
      if (posError) throw new Error(`Failed to fetch positions: ${posError.message}`);
      setPositions(posData || []);

      // Fetch branches
      const { data: branchData, error: branchError } = await supabase
        .from("branches")
        .select("id, name, category")
        .eq("is_active", true);
      if (branchError) throw new Error(`Failed to fetch branches: ${branchError.message}`);
      setBranches(branchData || []);

      // Fetch auth users for linking
      const { data: usersData, error: usersError } = await supabase
        .from("users")
        .select("id, Email");
      if (usersError) console.warn("Could not fetch auth users:", usersError);
      setAuthUsers(usersData?.map(u => ({ id: u.id, email: u.Email || "" })) || []);

    } catch (error: any) {
      console.error("Failed to fetch data:", error);
      toast.error(error.message || "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  // Filter employees based on name and branch
  useEffect(() => {
    let filtered = employees;

    if (nameFilter) {
      filtered = filtered.filter(emp =>
        `${emp.personalDetails.firstName} ${emp.personalDetails.lastName}`
          .toLowerCase()
          .includes(nameFilter.toLowerCase())
      );
    }

    if (branchFilter && branchFilter !== "all") {
      filtered = filtered.filter(emp => emp.employmentDetails.branchId === branchFilter);
    }

    setFilteredEmployees(filtered);
  }, [employees, nameFilter, branchFilter]);

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddEmployee = () => {
    setCurrentEmployee({
      id: "",
      personalDetails: {
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        address: "",
        nationalId: "",
        gender: "",
        dateOfBirth: "",
        kraPin: "",
        nssfNo: "",
        shifNo: "",
        emergencyContact: {
          name: "",
          relationship: "",
          phone: "",
        },
      },
      employmentDetails: {
        jobTitle: "",
        jobTitleId: "",
        department: "",
        departmentId: "",
        hireDate: new Date().toISOString().split("T")[0],
        employmentStatus: "Full-time",
        salary: 0,
        branchId: "",
        branchName: "",
        branchCategory: "",
      },
      bankingDetails: {
        bankName: "",
        bankBranch: "",
        bankAccountNumber: "",
      },
    });
    setIsEditing(true);
    setIsDialogOpen(true);
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const handleEditEmployee = (employee: Employee) => {
    setCurrentEmployee(employee);
    setIsEditing(true);
    setIsDialogOpen(true);
    setPhotoFile(null);
    setPhotoPreview(employee.employmentDetails.photo || null);
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      // Delete branch assignment first
      await supabase
        .from("branch_employees")
        .delete()
        .eq("employee_id", id);

      // Then update employee status
      const { error } = await supabase
        .from("employees")
        .update({ status: "terminated" })
        .eq("id", id);
      if (error) throw new Error(`Failed to delete employee: ${error.message}`);
      await fetchData(); // Refresh data
      toast.success("Employee deleted successfully");
    } catch (error: any) {
      console.error("Failed to delete employee:", error);
      toast.error(error.message || "Failed to delete employee");
    }
  };

  const handleSaveEmployee = async () => {
    if (!currentEmployee) return;

    try {
      // Enhanced validation
      if (
        !currentEmployee.personalDetails.firstName ||
        !currentEmployee.personalDetails.lastName ||
        !currentEmployee.personalDetails.email ||
        !currentEmployee.employmentDetails.hireDate ||
        !currentEmployee.employmentDetails.jobTitleId ||
        !currentEmployee.employmentDetails.departmentId ||
        !currentEmployee.employmentDetails.branchId
      ) {
        throw new Error("First name, last name, email, hire date, job title, department, and branch are required");
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(currentEmployee.personalDetails.email)) {
        throw new Error("Invalid email format");
      }

      // Handle photo upload
      let photoUrl = currentEmployee.employmentDetails.photo;
      if (photoFile) {
        setIsUploading(true);
        const fileExt = photoFile.name.split(".").pop();
        const fileName = `${currentEmployee.id || `new-${Date.now()}`}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("employee-photos")
          .upload(fileName, photoFile, { upsert: true });

        if (uploadError) throw new Error(`Failed to upload photo: ${uploadError.message}`);

        const { data: urlData } = supabase.storage
          .from("employee-photos")
          .getPublicUrl(fileName);

        if (!urlData.publicUrl) throw new Error("Failed to retrieve photo URL");
        photoUrl = urlData.publicUrl;
        setIsUploading(false);
      }

      // Find matching user_id from auth users based on email
      const matchingUser = authUsers.find(user => user.email.toLowerCase() === currentEmployee.personalDetails.email.toLowerCase());

      const employeeData = {
        first_name: currentEmployee.personalDetails.firstName,
        last_name: currentEmployee.personalDetails.lastName,
        email: currentEmployee.personalDetails.email,
        phone: currentEmployee.personalDetails.phone || null,
        address: currentEmployee.personalDetails.address || null,
        national_id: currentEmployee.personalDetails.nationalId || null,
        gender: currentEmployee.personalDetails.gender || null,
        date_of_birth: currentEmployee.personalDetails.dateOfBirth || null,
        kra_pin: currentEmployee.personalDetails.kraPin || null,
        nssf_no: currentEmployee.personalDetails.nssfNo || null,
        shif_no: currentEmployee.personalDetails.shifNo || null,
        hire_date: currentEmployee.employmentDetails.hireDate,
        employment_status: currentEmployee.employmentDetails.employmentStatus,
        salary: currentEmployee.employmentDetails.salary || null,
        emergency_contact_name: currentEmployee.personalDetails.emergencyContact.name || null,
        emergency_contact_phone: currentEmployee.personalDetails.emergencyContact.phone || null,
        emergency_contact_relationship: currentEmployee.personalDetails.emergencyContact.relationship || null,
        department_id: currentEmployee.employmentDetails.departmentId,
        position_id: currentEmployee.employmentDetails.jobTitleId,
        photo_url: photoUrl,
        user_id: matchingUser?.id || null,
        bank_name: currentEmployee.bankingDetails.bankName || null,
        bank_branch: currentEmployee.bankingDetails.bankBranch || null,
        bank_account_number: currentEmployee.bankingDetails.bankAccountNumber || null,
        status: "active",
      };

      let employeeId = currentEmployee.id;

      // Save employee to Supabase
      if (employees.some((emp) => emp.id === currentEmployee.id)) {
        const { error } = await supabase
          .from("employees")
          .update({
            ...employeeData,
            updated_at: new Date().toISOString(),
          })
          .eq("id", currentEmployee.id);

        if (error) throw new Error(`Failed to update employee: ${error.message}`);

        // Update branch assignment
        await supabase
          .from("branch_employees")
          .delete()
          .eq("employee_id", currentEmployee.id);

        if (currentEmployee.employmentDetails.branchId) {
          await supabase
            .from("branch_employees")
            .insert({
              employee_id: currentEmployee.id,
              branch_id: currentEmployee.employmentDetails.branchId,
            });
        }

        toast.success("Employee updated successfully");
      } else {
        const { data: newEmployee, error } = await supabase
          .from("employees")
          .insert(employeeData)
          .select()
          .single();

        if (error) throw new Error(`Failed to add employee: ${error.message}`);

        employeeId = newEmployee.id;

        // Add branch assignment
        if (currentEmployee.employmentDetails.branchId) {
          await supabase
            .from("branch_employees")
            .insert({
              employee_id: employeeId,
              branch_id: currentEmployee.employmentDetails.branchId,
            });
        }

        toast.success("Employee added successfully");
      }

      // Refresh local state
      await fetchData();

      // Reset form
      setIsDialogOpen(false);
      setCurrentEmployee(null);
      setIsEditing(false);
      setPhotoFile(null);
      setPhotoPreview(null);
    } catch (error: any) {
      console.error("Failed to save employee:", error);
      toast.error(error.message || "Failed to save employee");
      setIsUploading(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type)) {
        toast.error("Please upload a valid image (JPEG, PNG, GIF, or WEBP)");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image size must be less than 5MB");
        return;
      }
      setPhotoFile(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const handleRemovePhoto = () => {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (currentEmployee) {
      setCurrentEmployee({
        ...currentEmployee,
        employmentDetails: {
          ...currentEmployee.employmentDetails,
          photo: undefined,
        },
      });
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    if (!currentEmployee) return;

    const { name, value } = e.target;
    const [section, field, subField] = name.split(".");

    if (section === "personalDetails") {
      if (field === "emergencyContact" && subField) {
        setCurrentEmployee({
          ...currentEmployee,
          personalDetails: {
            ...currentEmployee.personalDetails,
            emergencyContact: {
              ...currentEmployee.personalDetails.emergencyContact,
              [subField]: value,
            },
          },
        });
      } else {
        setCurrentEmployee({
          ...currentEmployee,
          personalDetails: {
            ...currentEmployee.personalDetails,
            [field]: value,
          },
        });
      }
    } else if (section === "employmentDetails") {
      setCurrentEmployee({
        ...currentEmployee,
        employmentDetails: {
          ...currentEmployee.employmentDetails,
          [field]: field === "salary" ? Number(value) : value,
        },
      });
    } else if (section === "bankingDetails") {
      setCurrentEmployee({
        ...currentEmployee,
        bankingDetails: {
          ...currentEmployee.bankingDetails,
          [field]: value,
        },
      });
    }
  };

  return (
    <AdminProtection fallbackRoute="/auth/signin">
    <div className="container mx-auto py-8 bg-gradient-to-br from-background via-background to-muted/20 min-h-screen">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Employee Management
          </h1>
          <p className="text-muted-foreground mt-2">Manage your team members and their information</p>
        </div>
        <Button
          onClick={handleAddEmployee}
          className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transition-all duration-200"
        >
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Employee
        </Button>
      </div>

      {/* Filter Section */}
      <Card className="mb-6 border-0 shadow-lg bg-gradient-to-br from-card to-card/80">
        <CardHeader>
          <CardTitle className="text-lg flex items-center">
            <Search className="mr-2 h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nameFilter">Search by Name</Label>
              <Input
                id="nameFilter"
                placeholder="Enter employee name..."
                value={nameFilter}
                onChange={(e) => setNameFilter(e.target.value)}
                className="bg-background/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="branchFilter">Filter by Branch</Label>
              <Select value={branchFilter} onValueChange={setBranchFilter}>
                <SelectTrigger className="bg-background/50">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.name} ({branch.category})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : filteredEmployees.length === 0 ? (
        <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-card/80">
          <CardHeader>
            <CardTitle>No Employees Found</CardTitle>
            <CardDescription>
              {employees.length === 0 ? "Add your first employee to get started" : "No employees match your current filters"}
            </CardDescription>
          </CardHeader>
          <CardFooter>
            {employees.length === 0 ? (
              <Button onClick={handleAddEmployee}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Employee
              </Button>
            ) : (
              <Button onClick={() => { setNameFilter(""); setBranchFilter(""); }}>
                Clear Filters
              </Button>
            )}
          </CardFooter>
        </Card>
      ) : (
        <Card className="border-0 shadow-xl bg-gradient-to-br from-card to-card/80">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Photo</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Job Title</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Branch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEmployees.map((employee) => (
                  <TableRow key={employee.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell>
                      <Avatar className="h-10 w-10 ring-2 ring-primary/20">
                        <AvatarImage
                          src={employee.employmentDetails.photo}
                          alt={`${employee.personalDetails.firstName} ${employee.personalDetails.lastName}`}
                        />
                        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10">
                          {employee.personalDetails.firstName.charAt(0)}{employee.personalDetails.lastName.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-medium">
                      {employee.personalDetails.firstName} {employee.personalDetails.lastName}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {employee.personalDetails.email}
                    </TableCell>
                    <TableCell>{employee.employmentDetails.jobTitle || "Not assigned"}</TableCell>
                    <TableCell>{employee.employmentDetails.department || "Not assigned"}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Building className="mr-1 h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{employee.employmentDetails.branchName || "Not assigned"}</div>
                          {employee.employmentDetails.branchCategory && (
                            <div className="text-xs text-muted-foreground">({employee.employmentDetails.branchCategory})</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${employee.employmentDetails.employmentStatus === "Full-time"
                          ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400"
                          : employee.employmentDetails.employmentStatus === "Part-time"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400"
                            : employee.employmentDetails.employmentStatus === "Contract"
                              ? "bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400"
                              : "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
                          }`}
                      >
                        {employee.employmentDetails.employmentStatus}
                      </span>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0 hover:bg-muted">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                          <DropdownMenuItem
                            onClick={() => handleEditEmployee(employee)}
                            className="hover:bg-muted/80"
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                            onClick={() => handleDeleteEmployee(employee.id)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-6xl overflow-y-auto max-h-[90vh] bg-gradient-to-br from-background to-muted/20">
          <DialogHeader>
            <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              {isEditing
                ? currentEmployee?.id
                  ? "Edit Employee"
                  : "Add New Employee"
                : "Employee Details"}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? currentEmployee?.id
                  ? "Update the employee information below"
                  : "Fill in the details for the new employee"
                : "View employee details"}
            </DialogDescription>
          </DialogHeader>

          {currentEmployee && (
            <div className="grid gap-8 py-6">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Photo Section */}
                <div className="lg:col-span-1">
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-card/80">
                    <CardContent className="p-6">
                      <div className="flex flex-col items-center space-y-4">
                        <Avatar className="h-32 w-32 ring-4 ring-primary/20">
                          <AvatarImage
                            src={photoPreview || currentEmployee.employmentDetails.photo}
                            alt={`${currentEmployee.personalDetails.firstName} ${currentEmployee.personalDetails.lastName}`}
                          />
                          <AvatarFallback className="text-2xl bg-gradient-to-br from-primary/20 to-primary/10">
                            {currentEmployee.personalDetails.firstName.charAt(0)}{currentEmployee.personalDetails.lastName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        {isEditing && (
                          <div className="flex flex-col space-y-2 w-full">
                            <Input
                              id="photo"
                              type="file"
                              accept="image/*"
                              onChange={handlePhotoChange}
                              className="hidden"
                            />
                            <Label htmlFor="photo" className="cursor-pointer">
                              <Button variant="outline" className="w-full" asChild>
                                <span>
                                  {photoPreview || currentEmployee.employmentDetails.photo
                                    ? "Change Photo"
                                    : "Upload Photo"}
                                </span>
                              </Button>
                            </Label>
                            {(photoPreview || currentEmployee.employmentDetails.photo) && (
                              <Button
                                variant="outline"
                                onClick={handleRemovePhoto}
                                className="w-full text-red-600 hover:text-red-700"
                              >
                                Remove Photo
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Main Content */}
                <div className="lg:col-span-3 space-y-6">
                  {/* Personal Details */}
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-card/80">
                    <CardHeader>
                      <CardTitle className="text-lg">Personal Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.firstName">First Name *</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.firstName"
                              name="personalDetails.firstName"
                              value={currentEmployee.personalDetails.firstName}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.firstName}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.lastName">Last Name *</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.lastName"
                              name="personalDetails.lastName"
                              value={currentEmployee.personalDetails.lastName}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.lastName}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.email">Email *</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.email"
                              name="personalDetails.email"
                              type="email"
                              value={currentEmployee.personalDetails.email}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.email}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.phone">Phone</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.phone"
                              name="personalDetails.phone"
                              value={currentEmployee.personalDetails.phone}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.phone}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.nationalId">National ID</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.nationalId"
                              name="personalDetails.nationalId"
                              value={currentEmployee.personalDetails.nationalId}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.nationalId}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.gender">Gender</Label>
                          {isEditing ? (
                            <Select
                              value={currentEmployee.personalDetails.gender}
                              onValueChange={(value) => {
                                setCurrentEmployee({
                                  ...currentEmployee,
                                  personalDetails: {
                                    ...currentEmployee.personalDetails,
                                    gender: value,
                                  },
                                });
                              }}
                            >
                              <SelectTrigger className="bg-background/50">
                                <SelectValue placeholder="Select gender" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Male">Male</SelectItem>
                                <SelectItem value="Female">Female</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                                <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.gender}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.dateOfBirth">Date of Birth</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.dateOfBirth"
                              name="personalDetails.dateOfBirth"
                              type="date"
                              value={currentEmployee.personalDetails.dateOfBirth}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.dateOfBirth ?
                                new Date(currentEmployee.personalDetails.dateOfBirth).toLocaleDateString() : ""}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.kraPin">KRA PIN</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.kraPin"
                              name="personalDetails.kraPin"
                              value={currentEmployee.personalDetails.kraPin}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.kraPin}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.nssfNo">NSSF NO</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.nssfNo"
                              name="personalDetails.nssfNo"
                              value={currentEmployee.personalDetails.nssfNo}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.nssfNo}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.shifNo">SHIF NO</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.shifNo"
                              name="personalDetails.shifNo"
                              value={currentEmployee.personalDetails.shifNo}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.shifNo}
                            </div>
                          )}
                        </div>

                        <div className="md:col-span-2 space-y-2">
                          <Label htmlFor="personalDetails.address">Address</Label>
                          {isEditing ? (
                            <Textarea
                              id="personalDetails.address"
                              name="personalDetails.address"
                              value={currentEmployee.personalDetails.address}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.address}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Emergency Contact */}
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-card/80">
                    <CardHeader>
                      <CardTitle className="text-lg">Emergency Contact</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.emergencyContact.name">Name</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.emergencyContact.name"
                              name="personalDetails.emergencyContact.name"
                              value={currentEmployee.personalDetails.emergencyContact.name}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.emergencyContact.name}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.emergencyContact.relationship">Relationship</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.emergencyContact.relationship"
                              name="personalDetails.emergencyContact.relationship"
                              value={currentEmployee.personalDetails.emergencyContact.relationship}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.emergencyContact.relationship}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="personalDetails.emergencyContact.phone">Phone</Label>
                          {isEditing ? (
                            <Input
                              id="personalDetails.emergencyContact.phone"
                              name="personalDetails.emergencyContact.phone"
                              value={currentEmployee.personalDetails.emergencyContact.phone}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.personalDetails.emergencyContact.phone}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Banking Details */}
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-card/80">
                    <CardHeader>
                      <CardTitle className="text-lg">Banking Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="bankingDetails.bankName">Bank Name</Label>
                          {isEditing ? (
                            <Input
                              id="bankingDetails.bankName"
                              name="bankingDetails.bankName"
                              value={currentEmployee.bankingDetails.bankName}
                              onChange={handleInputChange}
                              className="bg-background/50"
                              placeholder="e.g., Equity Bank"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.bankingDetails.bankName}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="bankingDetails.bankBranch">Bank Branch</Label>
                          {isEditing ? (
                            <Input
                              id="bankingDetails.bankBranch"
                              name="bankingDetails.bankBranch"
                              value={currentEmployee.bankingDetails.bankBranch}
                              onChange={handleInputChange}
                              className="bg-background/50"
                              placeholder="e.g., Nairobi Branch"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.bankingDetails.bankBranch}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="bankingDetails.bankAccountNumber">Account Number</Label>
                          {isEditing ? (
                            <Input
                              id="bankingDetails.bankAccountNumber"
                              name="bankingDetails.bankAccountNumber"
                              value={currentEmployee.bankingDetails.bankAccountNumber}
                              onChange={handleInputChange}
                              className="bg-background/50"
                              placeholder="Enter account number"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.bankingDetails.bankAccountNumber}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Employment Details */}
                  <Card className="border-0 shadow-lg bg-gradient-to-br from-card to-card/80">
                    <CardHeader>
                      <CardTitle className="text-lg">Employment Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="employmentDetails.jobTitle">Job Title *</Label>
                          {isEditing ? (
                            <Select
                              value={currentEmployee.employmentDetails.jobTitleId}
                              onValueChange={(value) => {
                                const selectedPosition = positions.find((pos) => pos.id === value);
                                setCurrentEmployee({
                                  ...currentEmployee,
                                  employmentDetails: {
                                    ...currentEmployee.employmentDetails,
                                    jobTitleId: value,
                                    jobTitle: selectedPosition?.title || "",
                                  },
                                });
                              }}
                            >
                              <SelectTrigger className="bg-background/50">
                                <SelectValue placeholder="Select job title" />
                              </SelectTrigger>
                              <SelectContent>
                                {positions.map((pos) => (
                                  <SelectItem key={pos.id} value={pos.id}>
                                    {pos.title}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.employmentDetails.jobTitle}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="employmentDetails.department">Department *</Label>
                          {isEditing ? (
                            <Select
                              value={currentEmployee.employmentDetails.departmentId}
                              onValueChange={(value) => {
                                const selectedDepartment = departments.find((dept) => dept.id === value);
                                setCurrentEmployee({
                                  ...currentEmployee,
                                  employmentDetails: {
                                    ...currentEmployee.employmentDetails,
                                    departmentId: value,
                                    department: selectedDepartment?.name || "",
                                  },
                                });
                              }}
                            >
                              <SelectTrigger className="bg-background/50">
                                <SelectValue placeholder="Select department" />
                              </SelectTrigger>
                              <SelectContent>
                                {departments.map((dept) => (
                                  <SelectItem key={dept.id} value={dept.id}>
                                    {dept.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.employmentDetails.department}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="employmentDetails.branchId">Branch *</Label>
                          {isEditing ? (
                            <Select
                              value={currentEmployee.employmentDetails.branchId}
                              onValueChange={(value) => {
                                const selectedBranch = branches.find((branch) => branch.id === value);
                                setCurrentEmployee({
                                  ...currentEmployee,
                                  employmentDetails: {
                                    ...currentEmployee.employmentDetails,
                                    branchId: value,
                                    branchName: selectedBranch?.name || "",
                                    branchCategory: selectedBranch?.category || "",
                                  },
                                });
                              }}
                            >
                              <SelectTrigger className="bg-background/50">
                                <SelectValue placeholder="Select branch" />
                              </SelectTrigger>
                              <SelectContent>
                                {branches.map((branch) => (
                                  <SelectItem key={branch.id} value={branch.id}>
                                    {branch.name} ({branch.category})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.employmentDetails.branchName}
                              {currentEmployee.employmentDetails.branchCategory &&
                                ` (${currentEmployee.employmentDetails.branchCategory})`
                              }
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="employmentDetails.hireDate">Hire Date *</Label>
                          {isEditing ? (
                            <Input
                              id="employmentDetails.hireDate"
                              name="employmentDetails.hireDate"
                              type="date"
                              value={currentEmployee.employmentDetails.hireDate}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {new Date(currentEmployee.employmentDetails.hireDate).toLocaleDateString()}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="employmentDetails.employmentStatus">Employment Status</Label>
                          {isEditing ? (
                            <Select
                              value={currentEmployee.employmentDetails.employmentStatus}
                              onValueChange={(value) => {
                                setCurrentEmployee({
                                  ...currentEmployee,
                                  employmentDetails: {
                                    ...currentEmployee.employmentDetails,
                                    employmentStatus: value as "Full-time" | "Part-time" | "Contract" | "Terminated",
                                  },
                                });
                              }}
                            >
                              <SelectTrigger className="bg-background/50">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Full-time">Full-time</SelectItem>
                                <SelectItem value="Part-time">Part-time</SelectItem>
                                <SelectItem value="Contract">Contract</SelectItem>
                                <SelectItem value="Terminated">Terminated</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              {currentEmployee.employmentDetails.employmentStatus}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="employmentDetails.salary">Salary</Label>
                          {isEditing ? (
                            <Input
                              id="employmentDetails.salary"
                              name="employmentDetails.salary"
                              type="number"
                              value={currentEmployee.employmentDetails.salary}
                              onChange={handleInputChange}
                              className="bg-background/50"
                            />
                          ) : (
                            <div className="text-sm p-2 bg-muted/50 rounded">
                              ${currentEmployee.employmentDetails.salary.toLocaleString()}
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            {isEditing ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => setIsDialogOpen(false)}
                  disabled={isUploading}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveEmployee}
                  disabled={isUploading}
                  className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary"
                >
                  {isUploading ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                    </div>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Employee
                    </>
                  )}
                </Button>
              </>
            ) : (
              <Button onClick={() => setIsEditing(true)}>
                <Edit className="mr-2 h-4 w-4" />
                Edit
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
      </AdminProtection>
  );
}