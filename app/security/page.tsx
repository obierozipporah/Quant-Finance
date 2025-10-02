// app/security/page.tsx
"use client";

import { useState, useEffect } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { toast } from "sonner";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, UserCheck, UserX } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

type User = {
  user_id: string;
  user_email: string;
  employee_id: string | null;
  employee_name: string | null;
  is_assigned: boolean;
};

type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  user_id: string | null;
};

export default function SecurityPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [pendingRemoveEmployeeId, setPendingRemoveEmployeeId] = useState<
    string | null
  >(null);
  const supabase = createClientComponentClient();

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    setLoading(true);
    try {
      // Fetch users with their employee assignments using the RPC function
      const { data: usersData, error: usersError } = await supabase.rpc(
        "get_auth_users_with_employees"
      );

      if (usersError) throw usersError;

      // Fetch employees without user assignments
      const { data: employeesData, error: employeesError } = await supabase
        .from("employees")
        .select("id, first_name, last_name, email, user_id")
        .order("first_name");

      if (employeesError) throw employeesError;

      setUsers(usersData || []);
      setEmployees(employeesData || []);
    } catch (error: any) {
      toast.error("Error loading data", {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  }

  async function assignUserToEmployee() {
    if (!selectedUser || !selectedEmployee) {
      toast.error("Please select both a user and an employee");
      return;
    }

    setActionLoading(true);
    try {
      // Call the RPC function to assign user to employee
      const { data, error } = await supabase.rpc("assign_user_to_employee", {
        p_user_id: selectedUser,
        p_employee_id: selectedEmployee,
      });

      if (error) throw error;

      if (data.success) {
        toast.success(data.message);
        fetchData();
        setSelectedUser(null);
        setSelectedEmployee(null);
      } else {
        toast.error(data.message);
      }
    } catch (error: any) {
      toast.error("Error assigning user", {
        description: error.message,
      });
    } finally {
      setActionLoading(false);
    }
  }

  async function removeUserFromEmployee(employeeId: string) {
    setActionLoading(true);
    try {
      // Call the RPC function to remove user from employee
      const { data, error } = await supabase.rpc("remove_user_from_employee", {
        p_employee_id: employeeId,
      });

      if (error) throw error;

      if (data.success) {
        toast.success(data.message);
        fetchData();
      } else {
        toast.error(data.message);
      }
    } catch (error: any) {
      toast.error("Error removing user assignment", {
        description: error.message,
      });
    } finally {
      setActionLoading(false);
    }
  }

  function handleRemoveClick(employeeId: string) {
    setPendingRemoveEmployeeId(employeeId);
    setConfirmDialogOpen(true);
  }

  async function handleConfirmRemove() {
    if (pendingRemoveEmployeeId) {
      await removeUserFromEmployee(pendingRemoveEmployeeId);
      setConfirmDialogOpen(false);
      setPendingRemoveEmployeeId(null);
    }
  }

  function handleCancelRemove() {
    setConfirmDialogOpen(false);
    setPendingRemoveEmployeeId(null);
  }

  // Filter out employees that already have users assigned
  const availableEmployees = employees.filter(
    (employee) => employee.user_id === null
  );

  return (
    <div className="container mx-auto py-10 space-y-8">
      <h1 className="text-3xl font-bold">User Security Management</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Assign User to Employee */}
        <Card>
          <CardHeader>
            <CardTitle>Assign User to Employee</CardTitle>
            <CardDescription>
              Link an auth user account to an employee record
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select User</label>
              <Select
                value={selectedUser || ""}
                onValueChange={setSelectedUser}
                disabled={loading || actionLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a user" />
                </SelectTrigger>
                <SelectContent>
                  {users
                    .filter((user) => !user.is_assigned)
                    .map((user) => (
                      <SelectItem key={user.user_id} value={user.user_id}>
                        {user.user_email}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Select Employee</label>
              <Select
                value={selectedEmployee || ""}
                onValueChange={setSelectedEmployee}
                disabled={loading || actionLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an employee" />
                </SelectTrigger>
                <SelectContent>
                  {availableEmployees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.first_name} {employee.last_name} (
                      {employee.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              onClick={assignUserToEmployee}
              disabled={
                loading || actionLoading || !selectedUser || !selectedEmployee
              }
              className="w-full"
            >
              {actionLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Assigning...
                </>
              ) : (
                <>
                  <UserCheck className="mr-2 h-4 w-4" />
                  Assign User to Employee
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Information Card */}
        <Card>
          <CardHeader>
            <CardTitle>Security Information</CardTitle>
            <CardDescription>
              About user and employee relationships
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertTitle>Important Security Note</AlertTitle>
              <AlertDescription>
                Assigning a user to an employee links their auth.users account
                to the employee record. This allows the user to access
                employee-specific features and data based on Row Level Security
                policies.
              </AlertDescription>
            </Alert>

            <div className="text-sm space-y-2">
              <p>
                <strong>Users without assignments:</strong>{" "}
                {users.filter((user) => !user.is_assigned).length}
              </p>
              <p>
                <strong>Employees without users:</strong>{" "}
                {
                  employees.filter((employee) => employee.user_id === null)
                    .length
                }
              </p>
              <p>
                <strong>Total active assignments:</strong>{" "}
                {users.filter((user) => user.is_assigned).length}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User Assignments Table */}
      <Card>
        <CardHeader>
          <CardTitle>User Assignments</CardTitle>
          <CardDescription>
            Current user to employee assignments
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User Email</TableHead>
                  <TableHead>Employee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users
                  .filter((user) => user.is_assigned)
                  .map((user) => (
                    <TableRow key={user.user_id}>
                      <TableCell>{user.user_email}</TableCell>
                      <TableCell>{user.employee_name}</TableCell>
                      <TableCell>
                        <Badge variant="default">Assigned</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveClick(user.employee_id!)}
                          disabled={actionLoading}
                        >
                          <UserX className="h-4 w-4 mr-1" />
                          Remove
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                {users.filter((user) => user.is_assigned).length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center py-6 text-muted-foreground"
                    >
                      No user assignments found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600">
              Dangerous Operation
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            Are you sure you want to remove this user's access to the system?
          </div>
          <DialogFooter className="flex justify-end gap-2">
            <Button variant="outline" onClick={handleCancelRemove}>
              No
            </Button>
            <Button variant="destructive" onClick={handleConfirmRemove}>
              Yes, Remove Access
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
