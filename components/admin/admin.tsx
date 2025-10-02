"use client";

import { useState, useEffect } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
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
    DialogTrigger,
} from "@/components/ui/dialog";
import { Loader2, UserPlus, RefreshCw } from "lucide-react";

type Employee = {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    user_id: string;
};

type AdminUser = {
    id: string;
    username: string;
    role: string;
    employee_id: string | null;
    status: string;
    created_at: string;
    updated_at: string;
    Email: string;
};

export default function AdminUser() {
    const supabase = createClientComponentClient();
    const [loading, setLoading] = useState(false);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
    const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        username: "",
        role: "admin",
        status: "Active",
        Email: "",
    });
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    // Fetch existing admin users and available employees
    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                // Fetch existing admin users
                const { data: adminUsersData, error: adminUsersError } = await supabase
                    .from("users")
                    .select("*")
                    .order("created_at", { ascending: false });

                if (adminUsersError) {
                    throw adminUsersError;
                }

                setAdminUsers(adminUsersData || []);

                // Get all employees that DO have a user_id (linked to auth.users)
                // but are not yet in the public.users table
                const { data: employeesData, error: employeesError } = await supabase
                    .from("employees")
                    .select("id, first_name, last_name, email, user_id")
                    .not("user_id", "is", null)
                    .order("first_name", { ascending: true });

                if (employeesError) {
                    throw employeesError;
                }

                // Filter out employees that already have an admin user
                const existingEmployeeIds = adminUsers
                    .filter(user => user.employee_id !== null)
                    .map(user => user.employee_id);

                const availableEmployees = employeesData?.filter(
                    emp => !existingEmployeeIds.includes(emp.id)
                ) || [];

                setEmployees(availableEmployees);
            } catch (error: any) {
                console.error("Error fetching data:", error);
                toast.error("Failed to load data: " + error.message);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [supabase, refreshTrigger]);

    // Handle employee selection
    const handleEmployeeSelect = (employeeId: string) => {
        setSelectedEmployee(employeeId);
        const selectedEmp = employees.find((emp) => emp.id === employeeId);
        if (selectedEmp) {
            // Pre-populate email and generate a username from the first and last name
            const usernameBase = `${selectedEmp.first_name.toLowerCase()}.${selectedEmp.last_name.toLowerCase()}`;
            const username = usernameBase.replace(/[^a-z0-9.]/g, "");

            setFormData({
                ...formData,
                Email: selectedEmp.email || "",
                username: username,
            });
        }
    };

    // Handle form input changes
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    // Handle select changes
    const handleSelectChange = (name: string, value: string) => {
        setFormData({ ...formData, [name]: value });
    };

    // Handle form submission
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!selectedEmployee) {
            toast.error("Please select an employee");
            return;
        }

        if (!formData.username || !formData.Email) {
            toast.error("Username and Email are required");
            return;
        }

        setLoading(true);
        try {
            // Get the selected employee to access their user_id
            const selectedEmp = employees.find(emp => emp.id === selectedEmployee);
            if (!selectedEmp || !selectedEmp.user_id) {
                throw new Error("Selected employee has no associated user_id");
            }

            // First, check if a user with this username or email already exists
            const { data: existingUser, error: checkError } = await supabase
                .from("users")
                .select("id")
                .or(`username.eq.${formData.username},Email.eq.${formData.Email}`)
                .maybeSingle();

            if (checkError) {
                throw checkError;
            }

            if (existingUser) {
                toast.error("A user with this username or email already exists");
                return;
            }

            // Insert new admin user using the auth.users id from the employee record
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { data, error } = await supabase
                .from("users")
                .insert({
                    id: selectedEmp.user_id, // Use the auth.users ID
                    username: formData.username,
                    role: formData.role,
                    status: formData.status,
                    Email: formData.Email,
                    employee_id: selectedEmployee
                })
                .select();

            if (error) {
                throw error;
            }

            toast.success("Admin user added successfully");
            setIsDialogOpen(false);
            setSelectedEmployee(null);
            setFormData({
                username: "",
                role: "admin",
                status: "Active",
                Email: "",
            });
            // Refresh the lists
            setRefreshTrigger(prev => prev + 1);
        } catch (error: any) {
            console.error("Error adding admin user:", error);
            toast.error("Error adding admin user: " + (error.message || JSON.stringify(error)));
        } finally {
            setLoading(false);
        }
    };

    // Handle refresh
    const handleRefresh = () => {
        setRefreshTrigger(prev => prev + 1);
    };

    return (
        <div className="container mx-auto py-6">
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold">Administrative Users</h1>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={handleRefresh}
                        disabled={loading}
                    >
                        {loading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <RefreshCw className="h-4 w-4 mr-2" />
                        )}
                        Refresh
                    </Button>
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button>
                                <UserPlus className="h-4 w-4 mr-2" />
                                Add Admin User
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[500px]">
                            <DialogHeader>
                                <DialogTitle>Add New Administrative User</DialogTitle>
                                <DialogDescription>
                                    Select an employee and assign administrative privileges.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleSubmit}>
                                <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                        <Label htmlFor="employee">Select Employee</Label>
                                        <Select
                                            value={selectedEmployee || ""}
                                            onValueChange={(value) => handleEmployeeSelect(value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select an employee" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {employees.length === 0 ? (
                                                    <SelectItem value="none" disabled>
                                                        No available employees
                                                    </SelectItem>
                                                ) : (
                                                    employees.map((employee) => (
                                                        <SelectItem key={employee.id} value={employee.id}>
                                                            {employee.first_name} {employee.last_name} ({employee.email})
                                                        </SelectItem>
                                                    ))
                                                )}
                                            </SelectContent>
                                        </Select>
                                        <p className="text-xs text-muted-foreground">
                                            Only employees with existing auth accounts are shown
                                        </p>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="username">Username</Label>
                                        <Input
                                            id="username"
                                            name="username"
                                            value={formData.username}
                                            onChange={handleInputChange}
                                            required
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="Email">Email</Label>
                                        <Input
                                            id="Email"
                                            name="Email"
                                            value={formData.Email}
                                            onChange={handleInputChange}
                                            required
                                            type="email"
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="role">Role</Label>
                                        <Select
                                            value={formData.role}
                                            onValueChange={(value) => handleSelectChange("role", value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select a role" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="admin">Admin</SelectItem>
                                                <SelectItem value="manager">Manager</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="status">Status</Label>
                                        <Select
                                            value={formData.status}
                                            onValueChange={(value) => handleSelectChange("status", value)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Active">Active</SelectItem>
                                                <SelectItem value="Inactive">Inactive</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button type="submit" disabled={loading}>
                                        {loading ? (
                                            <>
                                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                                Adding...
                                            </>
                                        ) : (
                                            "Add User"
                                        )}
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Administrative Users</CardTitle>
                    <CardDescription>
                        Users with administrative privileges in the system
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading && adminUsers.length === 0 ? (
                        <div className="flex justify-center items-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Username</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead>Role</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Created At</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {adminUsers.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center py-4">
                                            No administrative users found
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    adminUsers.map((user) => (
                                        <TableRow key={user.id}>
                                            <TableCell>{user.username}</TableCell>
                                            <TableCell>{user.Email}</TableCell>
                                            <TableCell className="capitalize">{user.role}</TableCell>
                                            <TableCell>
                                                <span
                                                    className={`px-2 py-1 rounded-full text-xs ${user.status === "Active"
                                                            ? "bg-green-100 text-green-800"
                                                            : "bg-red-100 text-red-800"
                                                        }`}
                                                >
                                                    {user.status}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                {new Date(user.created_at).toLocaleDateString()}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}