"use client";
import AdminProtection from "@/prot/prot";
import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {
  CalendarIcon,
  Check,
  UserPlus,
  Clock,
  CheckCircle,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// Define types based on your Supabase schema
type OnboardingRecord = {
  id: string;
  application_id: string;
  employee_name: string;
  job_title: string;
  department: string;
  start_date: string;
  manager_id?: string;
  manager_name?: string;
  manager_email?: string;
  employment_type: string;
  salary?: number;
  status: "pending" | "in_progress" | "completed" | "on_hold";
  completed_onboarding: boolean;
  onboarding_progress: number;
  workspace_assigned: boolean;
  equipment_provided: boolean;
  system_access_granted: boolean;
  orientation_completed: boolean;
  buddy_assigned?: string;
  notes?: string;
  documents_uploaded?: string[];
  created_at: string;
  updated_at: string;
};

type Employee = {
  id: string;
  auth_user_id?: string;
  onboarding_id: string;
  employee_id: string;
  full_name: string;
  email: string;
  phone?: string;
  job_title: string;
  department: string;
  manager_id?: string;
  hire_date: string;
  employment_status: "active" | "inactive" | "terminated" | "on_leave";
  salary?: number;
  address?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  date_of_birth?: string;
  id_number?: string;
  nationality?: string;
  created_at: string;
  updated_at: string;
  onboarding?: OnboardingRecord;
};

type Application = {
  id: string;
  applicant_name: string;
  email: string;
  phone?: string;
  job_id: string;
  status: string;
  date_of_birth?: string;
  id_number?: string;
  nationality?: string;
  job_posts: {
    title: string;
    department: string;
    employment_type: string;
    salary_min?: number;
    salary_max?: number;
  };
};

type OnboardingFormData = {
  manager_name: string;
  manager_email: string;
  salary: string;
  start_date: Date;
  employment_type: string;
  buddy_assigned: string;
  notes: string;
};

type EmployeeFormData = {
  full_name: string;
  email: string;
  phone: string;
  job_title: string;
  department: string;
  employment_status: string;
  salary: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  date_of_birth: string;
  id_number: string;
  nationality: string;
};

const Index = () => {
  const [onboardingRecords, setOnboardingRecords] = useState<
    OnboardingRecord[]
  >([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<OnboardingRecord | null>(
    null
  );
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(
    null
  );
  const [isOnboardingDialogOpen, setIsOnboardingDialogOpen] = useState(false);
  const [isEmployeeDialogOpen, setIsEmployeeDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isEmployeeEditMode, setIsEmployeeEditMode] = useState(false);
  const [activeTab, setActiveTab] = useState("onboarding");
  const [onboardingData, setOnboardingData] = useState<OnboardingFormData>({
    manager_name: "",
    manager_email: "",
    salary: "",
    start_date: new Date(),
    employment_type: "Full-time",
    buddy_assigned: "",
    notes: "",
  });
  const [employeeData, setEmployeeData] = useState<EmployeeFormData>({
    full_name: "",
    email: "",
    phone: "",
    job_title: "",
    department: "",
    employment_status: "active",
    salary: "",
    address: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    date_of_birth: "",
    id_number: "",
    nationality: "",
  });

  // Automated onboarding creation function
  const createOnboardingFromHiredApplication = async (
    application: Application
  ) => {
    try {
      const onboardingData = {
        application_id: application.id,
        employee_name: application.applicant_name,
        job_title: application.job_posts.title,
        department: application.job_posts.department,
        start_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0], // Default start date: 1 week from now
        employment_type: application.job_posts.employment_type,
        salary: application.job_posts.salary_min || null,
        status: "pending",
        completed_onboarding: false,
        onboarding_progress: 0,
        workspace_assigned: false,
        equipment_provided: false,
        system_access_granted: false,
        orientation_completed: false,
      };

      const { data, error } = await supabase
        .schema("recruitment")
        .from("onboarding")
        .insert(onboardingData)
        .select()
        .single();

      if (error) throw error;

      toast.success(
        `Onboarding record created for ${application.applicant_name}`
      );
      return data;
    } catch (error) {
      console.error("Error creating onboarding record:", error);
      toast.error("Failed to create onboarding record");
    }
  };

  // Monitor application status changes
  useEffect(() => {
    const setupApplicationStatusMonitoring = async () => {
      // Set up realtime subscription for application status changes
      const channel = supabase
        .channel("application_status_changes")
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "recruitment",
            table: "application_status_history",
            filter: "new_status=eq.hired",
          },
          async (payload) => {
            console.log("New hire detected:", payload);

            // Fetch the application details
            const { data: application, error } = await supabase
              .schema("recruitment")
              .from("applications")
              .select(
                `
                *,
                job_posts (
                  title,
                  department,
                  employment_type,
                  salary_min,
                  salary_max
                )
              `
              )
              .eq("id", payload.new.application_id)
              .single();

            if (error) {
              console.error("Error fetching application:", error);
              return;
            }

            // Check if onboarding record already exists
            const { data: existingOnboarding } = await supabase
              .schema("recruitment")
              .from("onboarding")
              .select("id")
              .eq("application_id", application.id)
              .single();

            if (!existingOnboarding) {
              await createOnboardingFromHiredApplication(application);
              fetchOnboardingRecords(); // Refresh the list
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    setupApplicationStatusMonitoring();
  }, []);

  // Fetch onboarding records
  const fetchOnboardingRecords = async () => {
    try {
      const { data, error } = await supabase
        .schema("recruitment")
        .from("onboarding")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setOnboardingRecords(data || []);
    } catch (error) {
      console.error("Error fetching onboarding records:", error);
      toast.error("Failed to load onboarding records");
    } finally {
      setLoading(false);
    }
  };

  // Fetch employees
  const fetchEmployees = async () => {
    setEmployeesLoading(true);
    try {
      const { data, error } = await supabase
        .schema("recruitment")
        .from("employees")
        .select(
          `
          *,
          onboarding:onboarding_id (
            id,
            employee_name,
            job_title,
            department,
            start_date,
            status,
            onboarding_progress
          )
        `
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      setEmployees(data || []);
    } catch (error) {
      console.error("Error fetching employees:", error);
      toast.error("Failed to load employees");
    } finally {
      setEmployeesLoading(false);
    }
  };

  useEffect(() => {
    fetchOnboardingRecords();
    fetchEmployees();

    // Set up realtime subscriptions
    const onboardingChannel = supabase
      .channel("onboarding_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "recruitment",
          table: "onboarding",
        },
        () => fetchOnboardingRecords()
      )
      .subscribe();

    const employeeChannel = supabase
      .channel("employee_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "recruitment",
          table: "employees",
        },
        () => fetchEmployees()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(onboardingChannel);
      supabase.removeChannel(employeeChannel);
    };
  }, []);

  // Handle record selection
  const handleSelectRecord = (record: OnboardingRecord) => {
    setSelectedRecord(record);
    setOnboardingData({
      manager_name: record.manager_name || "",
      manager_email: record.manager_email || "",
      salary: record.salary?.toString() || "",
      start_date: new Date(record.start_date),
      employment_type: record.employment_type,
      buddy_assigned: record.buddy_assigned || "",
      notes: record.notes || "",
    });
    setIsEditMode(false);
    setIsOnboardingDialogOpen(true);
  };

  // Handle employee selection
  const handleSelectEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setEmployeeData({
      full_name: employee.full_name,
      email: employee.email,
      phone: employee.phone || "",
      job_title: employee.job_title,
      department: employee.department,
      employment_status: employee.employment_status,
      salary: employee.salary?.toString() || "",
      address: employee.address || "",
      emergency_contact_name: employee.emergency_contact_name || "",
      emergency_contact_phone: employee.emergency_contact_phone || "",
      date_of_birth: employee.date_of_birth || "",
      id_number: employee.id_number || "",
      nationality: employee.nationality || "",
    });
    setIsEmployeeEditMode(false);
    setIsEmployeeDialogOpen(true);
  };

  // Start onboarding process
  const startOnboardingProcess = async (recordId: string) => {
    try {
      const { error } = await supabase
        .schema("recruitment")
        .from("onboarding")
        .update({
          status: "in_progress",
          onboarding_progress: 10,
          updated_at: new Date().toISOString(),
        })
        .eq("id", recordId);

      if (error) throw error;

      toast.success("Onboarding process started");
      fetchOnboardingRecords();
    } catch (error) {
      console.error("Error starting onboarding:", error);
      toast.error("Failed to start onboarding process");
    }
  };

  // Update onboarding checklist
  const updateChecklistItem = async (
    field: keyof OnboardingRecord,
    value: boolean
  ) => {
    if (!selectedRecord) return;

    try {
      const updates: any = {
        [field]: value,
        updated_at: new Date().toISOString(),
      };

      // Recalculate progress
      const checklistFields = [
        "workspace_assigned",
        "equipment_provided",
        "system_access_granted",
        "orientation_completed",
      ];
      const currentChecklist = {
        workspace_assigned: selectedRecord.workspace_assigned,
        equipment_provided: selectedRecord.equipment_provided,
        system_access_granted: selectedRecord.system_access_granted,
        orientation_completed: selectedRecord.orientation_completed,
        [field]: value,
      };

      const completedCount = checklistFields.filter(
        (f) => currentChecklist[f as keyof typeof currentChecklist]
      ).length;
      const progress = (completedCount / checklistFields.length) * 100;

      updates.onboarding_progress = progress;

      // If all items completed, mark as ready for completion
      if (progress === 100) {
        updates.status = "completed";
        updates.completed_onboarding = true;
      }

      const { error } = await supabase
        .schema("recruitment")
        .from("onboarding")
        .update(updates)
        .eq("id", selectedRecord.id);

      if (error) throw error;

      // Update local state
      setSelectedRecord({ ...selectedRecord, ...updates });
      toast.success("Checklist updated");

      // If completed, create employee record
      if (progress === 100 && !selectedRecord.completed_onboarding) {
        await createEmployeeRecord(selectedRecord);
      }
    } catch (error) {
      console.error("Error updating checklist:", error);
      toast.error("Failed to update checklist");
    }
  };

  // Create employee record when onboarding is completed
  const createEmployeeRecord = async (onboardingRecord: OnboardingRecord) => {
    try {
      // Fetch application details to get employee email and other info
      const { data: application, error: appError } = await supabase
        .schema("recruitment")
        .from("applications")
        .select("*")
        .eq("id", onboardingRecord.application_id)
        .single();

      if (appError) {
        console.error("Error fetching application:", appError);
        toast.error("Failed to fetch application details");
        return;
      }

      // Generate employee ID (you can customize this logic)
      const employeeId = `EMP${Date.now().toString().slice(-6)}`;

      const employeeData = {
        onboarding_id: onboardingRecord.id,
        employee_id: employeeId,
        full_name: onboardingRecord.employee_name,
        email: application.email,
        phone: application.phone,
        job_title: onboardingRecord.job_title,
        department: onboardingRecord.department,
        hire_date: onboardingRecord.start_date,
        employment_status: "active",
        salary: onboardingRecord.salary,
        manager_id: onboardingRecord.manager_id,
        date_of_birth: application.date_of_birth,
        id_number: application.id_number,
        nationality: application.nationality,
      };

      const { error } = await supabase
        .schema("recruitment")
        .from("employees")
        .insert(employeeData);

      if (error) throw error;

      toast.success("Employee record created successfully");
      fetchEmployees(); // Refresh employees list
    } catch (error) {
      console.error("Error creating employee record:", error);
      toast.error("Failed to create employee record");
    }
  };

  // Save onboarding details
  const saveOnboardingDetails = async () => {
    if (!selectedRecord) return;

    try {
      const updates = {
        manager_name: onboardingData.manager_name,
        manager_email: onboardingData.manager_email,
        salary: parseFloat(onboardingData.salary) || null,
        start_date: onboardingData.start_date.toISOString().split("T")[0],
        employment_type: onboardingData.employment_type,
        buddy_assigned: onboardingData.buddy_assigned,
        notes: onboardingData.notes,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .schema("recruitment")
        .from("onboarding")
        .update(updates)
        .eq("id", selectedRecord.id);

      if (error) throw error;

      toast.success("Onboarding details updated");
      setIsEditMode(false);
      fetchOnboardingRecords();
    } catch (error) {
      console.error("Error updating onboarding details:", error);
      toast.error("Failed to update onboarding details");
    }
  };

  // Save employee details
  const saveEmployeeDetails = async () => {
    if (!selectedEmployee) return;

    try {
      const updates = {
        full_name: employeeData.full_name,
        email: employeeData.email,
        phone: employeeData.phone || null,
        job_title: employeeData.job_title,
        department: employeeData.department,
        employment_status: employeeData.employment_status,
        salary: parseFloat(employeeData.salary) || null,
        address: employeeData.address || null,
        emergency_contact_name: employeeData.emergency_contact_name || null,
        emergency_contact_phone: employeeData.emergency_contact_phone || null,
        date_of_birth: employeeData.date_of_birth || null,
        id_number: employeeData.id_number || null,
        nationality: employeeData.nationality || null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .schema("recruitment")
        .from("employees")
        .update(updates)
        .eq("id", selectedEmployee.id);

      if (error) throw error;

      toast.success("Employee details updated");
      setIsEmployeeEditMode(false);
      fetchEmployees();
    } catch (error) {
      console.error("Error updating employee details:", error);
      toast.error("Failed to update employee details");
    }
  };

  // Generate HTML report
  const generateHTMLReport = (employeesList: Employee[]) => {
    const reportHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Employee Report - ${new Date().toLocaleDateString()}</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f8f9fa;
            color: #333;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 10px;
            margin-bottom: 30px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        .header h1 {
            margin: 0;
            font-size: 2.5em;
            font-weight: 300;
        }
        .header p {
            margin: 10px 0 0 0;
            font-size: 1.1em;
            opacity: 0.9;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            text-align: center;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            border-left: 4px solid #667eea;
        }
        .stat-number {
            font-size: 2em;
            font-weight: bold;
            color: #667eea;
            margin-bottom: 5px;
        }
        .stat-label {
            color: #666;
            font-size: 0.9em;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .table-container {
            background: white;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        }
        table {
            width: 100%;
            border-collapse: collapse;
        }
        th {
            background: #667eea;
            color: white;
            padding: 15px 12px;
            text-align: left;
            font-weight: 600;
            font-size: 0.9em;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        td {
            padding: 12px;
            border-bottom: 1px solid #eee;
        }
        tr:nth-child(even) {
            background-color: #f8f9fa;
        }
        tr:hover {
            background-color: #e3f2fd;
        }
        .badge {
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 0.8em;
            font-weight: 500;
            text-transform: uppercase;
        }
        .badge.active { background: #d4edda; color: #155724; }
        .badge.inactive { background: #f8d7da; color: #721c24; }
        .badge.terminated { background: #f1c2c7; color: #721c24; }
        .badge.on_leave { background: #fff3cd; color: #856404; }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding: 20px;
            color: #666;
            font-size: 0.9em;
        }
        @media print {
            body { background: white; }
            .header { background: #667eea !important; }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>Employee Directory Report</h1>
        <p>Generated on ${new Date().toLocaleDateString("en-US", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}</p>
    </div>

    <div class="stats">
        <div class="stat-card">
            <div class="stat-number">${employeesList.length}</div>
            <div class="stat-label">Total Employees</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${employeesList.filter((e) => e.employment_status === "active").length}</div>
            <div class="stat-label">Active Employees</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${[...new Set(employeesList.map((e) => e.department))].length}</div>
            <div class="stat-label">Departments</div>
        </div>
        <div class="stat-card">
            <div class="stat-number">${
              employeesList.filter((e) => {
                const hireDate = new Date(e.hire_date);
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                return hireDate >= thirtyDaysAgo;
              }).length
            }</div>
            <div class="stat-label">New Hires (30 days)</div>
        </div>
    </div>

    <div class="table-container">
        <table>
            <thead>
                <tr>
                    <th>Employee ID</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Job Title</th>
                    <th>Department</th>
                    <th>Hire Date</th>
                    <th>Status</th>
                    <th>Salary</th>
                </tr>
            </thead>
            <tbody>
                ${employeesList
                  .map(
                    (employee) => `
                    <tr>
                        <td><strong>${employee.employee_id}</strong></td>
                        <td>${employee.full_name}</td>
                        <td>${employee.email}</td>
                        <td>${employee.job_title}</td>
                        <td>${employee.department}</td>
                        <td>${new Date(employee.hire_date).toLocaleDateString()}</td>
                        <td><span class="badge ${employee.employment_status}">${employee.employment_status.replace("_", " ")}</span></td>
                        <td>${employee.salary ? `ksh${employee.salary.toLocaleString()}` : "N/A"}</td>
                    </tr>
                `
                  )
                  .join("")}
            </tbody>
        </table>
    </div>

    <div class="footer">
        <p>This report contains ${employeesList.length} employee records as of ${new Date().toLocaleString()}</p>
        <p>Generated StepUp Human Resource Management System under sub management of Onboarding Management System</p>
    </div>
</body>
</html>`;

    // Create and download the HTML file
    const blob = new Blob([reportHTML], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `employee-report-${new Date().toISOString().split("T")[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success("HTML report generated and downloaded");
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Status badge variant
  const getStatusVariant = (status: string) => {
    switch (status) {
      case "completed":
      case "active":
        return "default";
      case "on_hold":
      case "terminated":
        return "destructive";
      case "in_progress":
      case "inactive":
        return "secondary";
      default:
        return "outline";
    }
  };

  // Get status icon
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
      case "active":
        return <CheckCircle className="h-4 w-4" />;
      case "in_progress":
        return <Clock className="h-4 w-4" />;
      case "pending":
        return <UserPlus className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">
          Onboarding Management System
        </h1>
        <p className="text-muted-foreground">
          Comprehensive onboarding and employee management system
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="onboarding">New Hire Onboarding</TabsTrigger>
          <TabsTrigger value="employees">Employee Management</TabsTrigger>
        </TabsList>

        <TabsContent value="onboarding" className="space-y-6">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : onboardingRecords.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">
                  No onboarding records found
                </p>
                <p className="text-muted-foreground">
                  Onboarding records will be automatically created when
                  applications are marked as &quot;hired&quot;
                </p>
              </CardContent>
            </Card>
          ) : (
            <AdminProtection>
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Job Title</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {onboardingRecords.map((record) => (
                      <TableRow
                        key={record.id}
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => handleSelectRecord(record)}
                      >
                        <TableCell>
                          <div className="font-medium">
                            {record.employee_name}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            ID: {record.application_id.slice(0, 8)}...
                          </div>
                        </TableCell>
                        <TableCell>{record.job_title}</TableCell>
                        <TableCell>{record.department}</TableCell>
                        <TableCell>{formatDate(record.start_date)}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress
                              value={record.onboarding_progress}
                              className="h-2"
                            />
                            <span className="text-sm text-muted-foreground">
                              {Math.round(record.onboarding_progress)}%
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={getStatusVariant(record.status)}
                            className="flex items-center gap-1 w-fit"
                          >
                            {getStatusIcon(record.status)}
                            {record.status.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex gap-2 justify-end">
                            {record.status === "pending" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startOnboardingProcess(record.id);
                                }}
                              >
                                Start
                              </Button>
                            )}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectRecord(record);
                              }}
                            >
                              Manage
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </AdminProtection>
          )}
        </TabsContent>

        <TabsContent value="employees" className="space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold">Employee Directory</h2>
              <p className="text-muted-foreground">
                Manage and view all employee records
              </p>
            </div>
            <Button
              onClick={() => generateHTMLReport(employees)}
              disabled={employees.length === 0}
            >
              Generate Report
            </Button>
          </div>

          {employeesLoading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-20 w-full" />
              ))}
            </div>
          ) : employees.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium mb-2">
                  No employee records found
                </p>
                <p className="text-muted-foreground">
                  Employee records are created when onboarding is completed
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee ID</TableHead>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Hire Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((employee) => (
                    <TableRow
                      key={employee.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => handleSelectEmployee(employee)}
                    >
                      <TableCell>
                        <div className="font-medium">
                          {employee.employee_id}
                        </div>
                      </TableCell>
                      <TableCell>{employee.full_name}</TableCell>
                      <TableCell>{employee.email}</TableCell>
                      <TableCell>{employee.job_title}</TableCell>
                      <TableCell>{employee.department}</TableCell>
                      <TableCell>{formatDate(employee.hire_date)}</TableCell>
                      <TableCell>
                        <Badge
                          variant={getStatusVariant(employee.employment_status)}
                          className="flex items-center gap-1 w-fit"
                        >
                          {getStatusIcon(employee.employment_status)}
                          {employee.employment_status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectEmployee(employee);
                          }}
                        >
                          Edit
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Onboarding Details Dialog */}
      <Dialog
        open={isOnboardingDialogOpen}
        onOpenChange={setIsOnboardingDialogOpen}
      >
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Onboarding Management</DialogTitle>
            <DialogDescription>
              Managing onboarding for {selectedRecord?.employee_name}
            </DialogDescription>
          </DialogHeader>

          {selectedRecord && (
            <div className="space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    Employee Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Employee Name
                    </Label>
                    <p className="font-medium">
                      {selectedRecord.employee_name}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Job Title
                    </Label>
                    <p className="font-medium">{selectedRecord.job_title}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Department
                    </Label>
                    <p className="font-medium">{selectedRecord.department}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">
                      Current Status
                    </Label>
                    <Badge
                      variant={getStatusVariant(selectedRecord.status)}
                      className="flex items-center gap-1 w-fit"
                    >
                      {getStatusIcon(selectedRecord.status)}
                      {selectedRecord.status.replace("_", " ")}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Onboarding Details Form */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg">Onboarding Details</CardTitle>
                  <Button
                    variant={isEditMode ? "outline" : "default"}
                    size="sm"
                    onClick={() => setIsEditMode(!isEditMode)}
                  >
                    {isEditMode ? "Cancel" : "Edit"}
                  </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Manager Name</Label>
                    {isEditMode ? (
                      <Input
                        value={onboardingData.manager_name}
                        onChange={(e) =>
                          setOnboardingData({
                            ...onboardingData,
                            manager_name: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {onboardingData.manager_name || "Not set"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Manager Email</Label>
                    {isEditMode ? (
                      <Input
                        type="email"
                        value={onboardingData.manager_email}
                        onChange={(e) =>
                          setOnboardingData({
                            ...onboardingData,
                            manager_email: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {onboardingData.manager_email || "Not set"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Start Date</Label>
                    {isEditMode ? (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !onboardingData.start_date &&
                                "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {onboardingData.start_date ? (
                              format(onboardingData.start_date, "PPP")
                            ) : (
                              <span>Pick a date</span>
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <Calendar
                            mode="single"
                            selected={onboardingData.start_date}
                            onSelect={(date) =>
                              date &&
                              setOnboardingData({
                                ...onboardingData,
                                start_date: date,
                              })
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {format(onboardingData.start_date, "PPP")}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Employment Type</Label>
                    {isEditMode ? (
                      <Select
                        value={onboardingData.employment_type}
                        onValueChange={(value) =>
                          setOnboardingData({
                            ...onboardingData,
                            employment_type: value,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Full-time">Full-time</SelectItem>
                          <SelectItem value="Part-time">Part-time</SelectItem>
                          <SelectItem value="Contract">Contract</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {onboardingData.employment_type}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Salary</Label>
                    {isEditMode ? (
                      <Input
                        value={onboardingData.salary}
                        onChange={(e) =>
                          setOnboardingData({
                            ...onboardingData,
                            salary: e.target.value,
                          })
                        }
                        placeholder="amount in Ksh"
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {onboardingData.salary
                          ? `ksh ${parseFloat(onboardingData.salary).toLocaleString()}`
                          : "Not set"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Buddy Assigned</Label>
                    {isEditMode ? (
                      <Input
                        value={onboardingData.buddy_assigned}
                        onChange={(e) =>
                          setOnboardingData({
                            ...onboardingData,
                            buddy_assigned: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {onboardingData.buddy_assigned || "Not assigned"}
                      </p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <Label>Notes</Label>
                    {isEditMode ? (
                      <Textarea
                        value={onboardingData.notes}
                        onChange={(e) =>
                          setOnboardingData({
                            ...onboardingData,
                            notes: e.target.value,
                          })
                        }
                        rows={3}
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded min-h-[80px]">
                        {onboardingData.notes || "No notes"}
                      </p>
                    )}
                  </div>
                </CardContent>
                {isEditMode && (
                  <CardFooter>
                    <Button onClick={saveOnboardingDetails}>
                      Save Changes
                    </Button>
                  </CardFooter>
                )}
              </Card>

              {/* Onboarding Checklist */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    Onboarding Checklist
                  </CardTitle>
                  <div className="flex items-center gap-4">
                    <Progress
                      value={selectedRecord.onboarding_progress}
                      className="h-2 flex-1"
                    />
                    <span className="text-sm font-medium">
                      {Math.round(selectedRecord.onboarding_progress)}%
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      key: "workspace_assigned",
                      label: "Workspace Assigned",
                      value: selectedRecord.workspace_assigned,
                    },
                    {
                      key: "equipment_provided",
                      label: "Equipment Provided",
                      value: selectedRecord.equipment_provided,
                    },
                    {
                      key: "system_access_granted",
                      label: "System Access Granted",
                      value: selectedRecord.system_access_granted,
                    },
                    {
                      key: "orientation_completed",
                      label: "Orientation Completed",
                      value: selectedRecord.orientation_completed,
                    },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() =>
                        updateChecklistItem(
                          item.key as keyof OnboardingRecord,
                          !item.value
                        )
                      }
                    >
                      <div
                        className={cn(
                          "h-5 w-5 rounded-md border-2 flex items-center justify-center transition-colors",
                          item.value
                            ? "bg-green-500 border-green-500 text-white"
                            : "bg-white border-gray-300"
                        )}
                      >
                        {item.value && <Check className="h-4 w-4" />}
                      </div>
                      <span
                        className={cn(
                          "font-medium",
                          item.value && "text-green-700"
                        )}
                      >
                        {item.label}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsOnboardingDialogOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Employee Details Dialog */}
      <Dialog
        open={isEmployeeDialogOpen}
        onOpenChange={setIsEmployeeDialogOpen}
      >
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Employee Management</DialogTitle>
            <DialogDescription>
              Managing employee record for {selectedEmployee?.full_name}
            </DialogDescription>
          </DialogHeader>

          {selectedEmployee && (
            <div className="space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="text-lg">
                    Employee Information
                  </CardTitle>
                  <Button
                    variant={isEmployeeEditMode ? "outline" : "default"}
                    size="sm"
                    onClick={() => setIsEmployeeEditMode(!isEmployeeEditMode)}
                  >
                    {isEmployeeEditMode ? "Cancel" : "Edit"}
                  </Button>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Employee ID</Label>
                    <p className="text-sm p-2 bg-gray-50 rounded font-mono">
                      {selectedEmployee.employee_id}
                    </p>
                  </div>
                  <div>
                    <Label>Full Name</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.full_name}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            full_name: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.full_name}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Email</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        type="email"
                        value={employeeData.email}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            email: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.email}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Phone</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.phone}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            phone: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.phone || "Not provided"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Job Title</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.job_title}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            job_title: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.job_title}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Department</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.department}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            department: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.department}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Employment Status</Label>
                    {isEmployeeEditMode ? (
                      <Select
                        value={employeeData.employment_status}
                        onValueChange={(value) =>
                          setEmployeeData({
                            ...employeeData,
                            employment_status: value,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="inactive">Inactive</SelectItem>
                          <SelectItem value="terminated">Terminated</SelectItem>
                          <SelectItem value="on_leave">On Leave</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.employment_status.replace("_", " ")}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Salary</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.salary}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            salary: e.target.value,
                          })
                        }
                        placeholder="amount in Ksh"
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.salary
                          ? `Ksh ${parseFloat(employeeData.salary).toLocaleString()}`
                          : "Not set"}
                      </p>
                    )}
                  </div>
                  <div className="md:col-span-2">
                    <Label>Address</Label>
                    {isEmployeeEditMode ? (
                      <Textarea
                        value={employeeData.address}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            address: e.target.value,
                          })
                        }
                        rows={2}
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded min-h-[60px]">
                        {employeeData.address || "Not provided"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Emergency Contact Name</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.emergency_contact_name}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            emergency_contact_name: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.emergency_contact_name || "Not provided"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Emergency Contact Phone</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.emergency_contact_phone}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            emergency_contact_phone: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.emergency_contact_phone || "Not provided"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Date of Birth</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        type="date"
                        value={employeeData.date_of_birth}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            date_of_birth: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.date_of_birth
                          ? formatDate(employeeData.date_of_birth)
                          : "Not provided"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>ID Number</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.id_number}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            id_number: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.id_number || "Not provided"}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label>Nationality</Label>
                    {isEmployeeEditMode ? (
                      <Input
                        value={employeeData.nationality}
                        onChange={(e) =>
                          setEmployeeData({
                            ...employeeData,
                            nationality: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <p className="text-sm p-2 bg-gray-50 rounded">
                        {employeeData.nationality || "Not provided"}
                      </p>
                    )}
                  </div>
                </CardContent>
                {isEmployeeEditMode && (
                  <CardFooter>
                    <Button onClick={saveEmployeeDetails}>Save Changes</Button>
                  </CardFooter>
                )}
              </Card>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEmployeeDialogOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Index;
