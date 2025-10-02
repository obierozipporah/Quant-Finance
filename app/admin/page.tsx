'use client';

import AdminProtection from '@/prot/prot';
import { useState, useEffect, useCallback } from 'react';


import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Trash2, PlusCircle, Loader2, Building2, Users, MapPin, Edit, UserCheck } from 'lucide-react';
import { supabase } from '@/utils/supabase/client';
import ExitManagement from '@/components/exit/exit';
import SecurityPage from "@/app/security/page";
import AdminUser from "@/components/admin/admin";
import PasswordProtection from "@/components/password/password";

interface Position {
  id: string;
  title: string;
  description?: string;
}

interface User {
  id: string;
  username: string;
  role: string;
  status: string;
  Email?: string;
  employee?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    position?: {
      title: string;
    };
  };
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  position?: {
    title: string;
  };
}

interface Branch {
  id: string;
  name: string;
  description?: string;
  location: string;
  address?: string;
  phone?: string;
  email?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  manager_id?: string;
  manager?: {
    first_name: string;
    last_name: string;
    email: string;
    position?: {
      title: string;
    };
  };
  branch_employees?: {
    employee: Employee;
  }[];
}

interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  created_at: string;
  review_notes?: string;
  reviewed_at?: string;
  reviewed_by?: string;
  employee: {
    first_name: string;
    last_name: string;
    email: string;
    position?: {
      title: string;
    };
  };
  substitute?: {
    first_name: string;
    last_name: string;
    email: string;
    position?: {
      title: string;
    };
  };
  leave_type: {
    name: string;
    is_paid: boolean;
  };
}

interface NewUser {
  username: string;
  role: 'admin' | 'manager' | 'employee';
  email: string;
  firstName: string;
  lastName: string;
  positionId: string;
  status: 'Active' | 'Inactive';
}

interface NewBranch {
  name: string;
  description: string;
  location: string;
  address: string;
  phone: string;
  email: string;
  managerId: string;
  isActive: boolean;
}

interface BranchStats {
  totalBranches: number;
  activeBranches: number;
  totalEmployees: number;
  employeesPerBranch: { [key: string]: number };
}

export default function AdminPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchStats, setBranchStats] = useState<BranchStats>({
    totalBranches: 0,
    activeBranches: 0,
    totalEmployees: 0,
    employeesPerBranch: {}
  });
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [newPosition, setNewPosition] = useState('');
  const [filter, setFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [leaveFilter, setLeaveFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [selectedLeaveRequest, setSelectedLeaveRequest] = useState<LeaveRequest | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [branchDialogOpen, setBranchDialogOpen] = useState(false);
  const [employeeAssignDialogOpen, setEmployeeAssignDialogOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [selectedEmployeesForBranch, setSelectedEmployeesForBranch] = useState<string[]>([]);
  const [newUser, setNewUser] = useState<NewUser>({
    username: '',
    role: 'employee',
    email: '',
    firstName: '',
    lastName: '',
    positionId: '',
    status: 'Active',
  });
  const [newBranch, setNewBranch] = useState<NewBranch>({
    name: '',
    description: '',
    location: '',
    address: '',
    phone: '',
    email: '',
    managerId: '',
    isActive: true,
  });
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [isEditingBranch, setIsEditingBranch] = useState<string | null>(null);
  const [showDeletePositionPrompt, setShowDeletePositionPrompt] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadPositions(),
        loadUsers(),
        loadEmployees(),
        loadBranches(),
        loadLeaveRequests()
      ]);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load data on component mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Calculate branch stats when branches data changes
  useEffect(() => {
    calculateBranchStats();
  }, [branches]);

  const calculateBranchStats = () => {
    const totalBranches = branches.length;
    const activeBranches = branches.filter(b => b.is_active).length;
    let totalEmployees = 0;
    const employeesPerBranch: { [key: string]: number } = {};

    branches.forEach(branch => {
      const employeeCount = branch.branch_employees?.length || 0;
      totalEmployees += employeeCount;
      employeesPerBranch[branch.name] = employeeCount;
    });

    setBranchStats({
      totalBranches,
      activeBranches,
      totalEmployees,
      employeesPerBranch
    });
  };

  const loadPositions = async () => {
    const { data, error } = await supabase
      .from('positions')
      .select('*')
      .order('title');

    if (error) {
      console.error('Error loading positions:', error);
      toast.error('Failed to load positions');
      return;
    }

    setPositions(data || []);
  };

  const loadUsers = async () => {
    const { data, error } = await supabase
      .from('users')
      .select(`
        *,
        employee:employees(
          id,
          first_name,
          last_name,
          email,
          position:positions(title)
        )
      `)
      .order('username');

    if (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
      return;
    }

    setUsers(data || []);
  };

  const loadEmployees = async () => {
    const { data, error } = await supabase
      .from('employees')
      .select(`
        id,
        first_name,
        last_name,
        email,
        position:positions(title)
      `)
      .eq('status', 'active')
      .order('first_name');

    if (error) {
      console.error('Error loading employees:', error);
      toast.error('Failed to load employees');
      return;
    }

    setEmployees(
      (data || []).map((emp: any) => ({
        ...emp,
        position: Array.isArray(emp.position) && emp.position.length > 0
          ? emp.position[0]
          : emp.position
      }))
    );
  };

  const loadBranches = async () => {
    const { data, error } = await supabase
      .from('branches')
      .select(`
        *,
        manager:employees!branches_manager_id_fkey(
          first_name,
          last_name,
          email,
          position:positions(title)
        ),
        branch_employees(
          employee:employees(
            id,
            first_name,
            last_name,
            email,
            position:positions(title)
          )
        )
      `)
      .order('name');

    if (error) {
      console.error('Error loading branches:', error);
      toast.error('Failed to load branches');
      return;
    }

    setBranches(data || []);
  };

  const loadLeaveRequests = async () => {
    const { data, error } = await supabase
      .from('leave_requests')
      .select(`
        *,
        employee:employees!leave_requests_employee_id_fkey(
          first_name,
          last_name,
          email,
          position:positions!employees_position_id_fkey(title)
        ),
        substitute:employees!leave_requests_substitute_id_fkey(
          first_name,
          last_name,
          email,
          position:positions!employees_position_id_fkey(title)
        ),
        leave_type:leave_types(
          name,
          is_paid
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading leave requests:', error);
      toast.error('Failed to load leave requests');
      return;
    }

    setLeaveRequests(data as LeaveRequest[] || []);
  };

  const handleAddPosition = async () => {
    if (!newPosition.trim()) {
      toast.error('Position title cannot be empty');
      return;
    }

    if (positions.some(pos => pos.title.toLowerCase() === newPosition.toLowerCase())) {
      toast.error('Position already exists');
      return;
    }

    setSubmitting(true);
    const { data, error } = await supabase
      .from('positions')
      .insert([{ title: newPosition.toUpperCase() }])
      .select()
      .single();

    if (error) {
      console.error('Error adding position:', error);
      toast.error('Failed to add position');
    } else {
      setPositions([...positions, data]);
      setNewPosition('');
      toast.success('Position added successfully');
    }
    setSubmitting(false);
  };

  const handleDeletePosition = async (positionId: string) => {
    const positionInUse = users.some(user =>
      user.employee?.position?.title === positions.find(p => p.id === positionId)?.title
    );

    if (positionInUse) {
      toast.error('Cannot delete position - it is currently assigned to employees');
      return;
    }

    setSubmitting(true);
    const { error } = await supabase
      .from('positions')
      .delete()
      .eq('id', positionId);

    if (error) {
      console.error('Error deleting position:', error);
      toast.error('Failed to delete position');
    } else {
      setPositions(positions.filter(pos => pos.id !== positionId));
      toast.success('Position deleted successfully');
    }
    setSubmitting(false);
    setShowDeletePositionPrompt(null); // Close the prompt after operation
  };

  const handleSaveBranch = async () => {
    if (!newBranch.name.trim() || !newBranch.location.trim()) {
      toast.error('Branch name and location are required');
      return;
    }

    setSubmitting(true);

    try {
      if (isEditingBranch) {
        // Update existing branch
        const { error } = await supabase
          .from('branches')
          .update({
            name: newBranch.name,
            description: newBranch.description || null,
            location: newBranch.location,
            address: newBranch.address || null,
            phone: newBranch.phone || null,
            email: newBranch.email || null,
            manager_id: newBranch.managerId || null,
            is_active: newBranch.isActive,
          })
          .eq('id', isEditingBranch);

        if (error) throw error;
        toast.success('Branch updated successfully');
      } else {
        // Create new branch
        const { error } = await supabase
          .from('branches')
          .insert([{
            name: newBranch.name,
            description: newBranch.description || null,
            location: newBranch.location,
            address: newBranch.address || null,
            phone: newBranch.phone || null,
            email: newBranch.email || null,
            manager_id: newBranch.managerId || null,
            is_active: newBranch.isActive,
          }]);

        if (error) throw error;
        toast.success('Branch created successfully');
      }

      setBranchDialogOpen(false);
      setIsEditingBranch(null);
      setNewBranch({
        name: '',
        description: '',
        location: '',
        address: '',
        phone: '',
        email: '',
        managerId: '',
        isActive: true,
      });
      await loadBranches();
    } catch (error) {
      console.error('Error saving branch:', error);
      toast.error('Failed to save branch');
    }

    setSubmitting(false);
  };

  const handleEditBranch = (branch: Branch) => {
    setNewBranch({
      name: branch.name,
      description: branch.description || '',
      location: branch.location,
      address: branch.address || '',
      phone: branch.phone || '',
      email: branch.email || '',
      managerId: branch.manager_id || '',
      isActive: branch.is_active,
    });
    setIsEditingBranch(branch.id);
    setBranchDialogOpen(true);
  };

  const handleDeleteBranch = async (branchId: string) => {
    if (!confirm('Are you sure you want to delete this branch? This will also remove all employee assignments to this branch.')) {
      return;
    }

    setSubmitting(true);
    const { error } = await supabase
      .from('branches')
      .delete()
      .eq('id', branchId);

    if (error) {
      console.error('Error deleting branch:', error);
      toast.error('Failed to delete branch');
    } else {
      toast.success('Branch deleted successfully');
      await loadBranches();
    }
    setSubmitting(false);
  };

  const handleAssignEmployeesToBranch = async () => {
    if (!selectedBranch || selectedEmployeesForBranch.length === 0) {
      toast.error('Please select employees to assign');
      return;
    }

    setSubmitting(true);

    try {
      // Remove existing assignments for this branch
      await supabase
        .from('branch_employees')
        .delete()
        .eq('branch_id', selectedBranch.id);

      // Add new assignments
      const assignments = selectedEmployeesForBranch.map(employeeId => ({
        branch_id: selectedBranch.id,
        employee_id: employeeId,
      }));

      const { error } = await supabase
        .from('branch_employees')
        .insert(assignments);

      if (error) throw error;

      toast.success('Employees assigned successfully');
      setEmployeeAssignDialogOpen(false);
      setSelectedBranch(null);
      setSelectedEmployeesForBranch([]);
      await loadBranches();
    } catch (error) {
      console.error('Error assigning employees:', error);
      toast.error('Failed to assign employees');
    }

    setSubmitting(false);
  };

  const handleLeaveRequestAction = async (requestId: string, action: 'approved' | 'denied') => {
    if (!reviewNotes.trim() && action === 'denied') {
      toast.error('Please provide review notes for denied requests');
      return;
    }

    setSubmitting(true);

    const { error } = await supabase
      .from('leave_requests')
      .update({
        status: action,
        reviewed_at: new Date().toISOString(),
        review_notes: reviewNotes.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', requestId);

    if (error) {
      console.error('Error updating leave request:', error);
      toast.error(`Failed to ${action === 'approved' ? 'approve' : 'deny'} leave request`);
    } else {
      toast.success(`Leave request ${action === 'approved' ? 'approved' : 'denied'} successfully`);
      setDialogOpen(false);
      setReviewNotes('');
      setSelectedLeaveRequest(null);
      await loadLeaveRequests();
    }
    setSubmitting(false);
  };

  const handleUpdateUser = async () => {
    if (!newUser.username || !newUser.email || !newUser.firstName || !newUser.lastName || !newUser.positionId) {
      toast.error('Please fill all required fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newUser.email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setSubmitting(true);

    try {
      if (!isEditing) {
        toast.error('No user selected for editing');
        return;
      }

      // Update existing user
      const { error: userError } = await supabase
        .from('users')
        .update({
          username: newUser.username,
          role: newUser.role,
          status: newUser.status,
          Email: newUser.email,
        })
        .eq('id', isEditing)
        .select()
        .single();

      if (userError) {
        console.error('User update error:', userError);
        throw new Error(`Failed to update user: ${userError.message}`);
      }

      // Update employee record
      const user = users.find(u => u.id === isEditing);
      if (user?.employee) {
        const { error: employeeError } = await supabase
          .from('employees')
          .update({
            first_name: newUser.firstName,
            last_name: newUser.lastName,
            email: newUser.email,
            position_id: newUser.positionId,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.employee.id)
          .select()
          .single();

        if (employeeError) {
          console.error('Employee update error:', employeeError);
          throw new Error(`Failed to update employee: ${employeeError.message}`);
        }
      }

      toast.success('User updated successfully');
      setIsEditing(null);
      setNewUser({
        username: '',
        role: 'employee',
        email: '',
        firstName: '',
        lastName: '',
        positionId: '',
        status: 'Active',
      });

      // Reload users
      await loadUsers();
    } catch (error) {
      console.error('Error updating user:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Failed to update user: ${errorMessage}`);
    }

    setSubmitting(false);
  };

  const handleEditUser = (user: User) => {
    setNewUser({
      username: user.username,
      role: user.role as 'admin' | 'manager' | 'employee',
      email: user.Email || user.employee?.email || '',
      firstName: user.employee?.first_name || '',
      lastName: user.employee?.last_name || '',
      positionId: positions.find(p => p.title === user.employee?.position?.title)?.id || '',
      status: user.status as 'Active' | 'Inactive',
    });
    setIsEditing(user.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }

    setSubmitting(true);
    const user = users.find(u => u.id === userId);

    try {
      // Delete user first (this will cascade to employee due to foreign key)
      const { error: userError } = await supabase
        .from('users')
        .delete()
        .eq('id', userId);

      if (userError) throw userError;

      // Delete employee if exists
      if (user?.employee) {
        const { error: employeeError } = await supabase
          .from('employees')
          .delete()
          .eq('id', user.employee.id);

        if (employeeError) console.error('Error deleting employee:', employeeError);
      }

      setUsers(users.filter(u => u.id !== userId));
      toast.success('User deleted successfully');
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Failed to delete user');
    }

    setSubmitting(false);
  };

  const handleToggleStatus = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;

    const newStatus = user.status === 'Active' ? 'Inactive' : 'Active';

    setSubmitting(true);
    const { error } = await supabase
      .from('users')
      .update({ status: newStatus })
      .eq('id', userId);

    if (error) {
      console.error('Error updating user status:', error);
      toast.error('Failed to update user status');
    } else {
      setUsers(users.map(u =>
        u.id === userId ? { ...u, status: newStatus } : u
      ));
      toast.success(`User status updated to ${newStatus}`);
    }
    setSubmitting(false);
  };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(filter.toLowerCase()) ||
    user.role.toLowerCase().includes(filter.toLowerCase()) ||
    (user.employee?.first_name + ' ' + user.employee?.last_name).toLowerCase().includes(filter.toLowerCase())
  );

  const filteredBranches = branches.filter(branch =>
    branch.name.toLowerCase().includes(branchFilter.toLowerCase()) ||
    branch.location.toLowerCase().includes(branchFilter.toLowerCase()) ||
    (branch.manager?.first_name + ' ' + branch.manager?.last_name).toLowerCase().includes(branchFilter.toLowerCase())
  );

  const filteredLeaveRequests = leaveRequests.filter(request =>
    leaveFilter === 'all' || request.status === leaveFilter
  );

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'approved':
        return 'default';
      case 'denied':
        return 'destructive';
      case 'pending':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <AdminProtection>
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Administrative Dashboard</h1>
          <p className="text-muted-foreground">Manage positions, users, branches, and leave requests</p>
        </div>

        <Tabs defaultValue="positions" className="space-y-6">
          <TabsList className="flex md:grid w-full md:grid-cols-5 gap-2 overflow-x-auto md:overflow-visible whitespace-nowrap">
            <TabsTrigger value="positions">Position Management</TabsTrigger>
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="branches">Branch Management</TabsTrigger>
            <TabsTrigger value="leaves">Leave Requests</TabsTrigger>
            <TabsTrigger value="exits">Exits</TabsTrigger>
          </TabsList>

          {/* Positions Tab */}
          <TabsContent value="positions">
            <Card>
              <CardHeader>
                <CardTitle>Position Management</CardTitle>
                <CardDescription>Add and manage job positions in the system</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-4">
                  <Input
                    placeholder="Add new position"
                    value={newPosition}
                    onChange={e => setNewPosition(e.target.value)}
                    className="flex-1"
                    disabled={submitting}
                  />
                  <Button onClick={handleAddPosition} disabled={submitting}>
                    {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                    Add Position
                  </Button>
                </div>

                <div className="border rounded-lg p-4">
                  <h3 className="font-medium mb-3">Available Positions ({positions.length})</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                    {positions.map((position) => (
                      <div key={position.id} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                        <span className="text-sm font-medium">{position.title}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowDeletePositionPrompt(position.id)}
                          className="text-destructive hover:text-destructive"
                          disabled={submitting}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        {/* Delete confirmation prompt for position */}
                        {showDeletePositionPrompt === position.id && (
                          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                            <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm w-full">
                              <h2 className="text-lg font-bold mb-2 text-red-600">Harmful Operation</h2>
                              <p className="mb-4 text-gray-700">
                                Do you really want to delete this position? <br />
                                <span className="font-semibold">This action can't be reversed.</span>
                              </p>
                              <div className="flex justify-end gap-2">
                                <Button
                                  style={{ backgroundColor: 'green', color: 'white' }}
                                  variant="outline"
                                  onClick={() => setShowDeletePositionPrompt(null)}
                                  disabled={submitting}
                                >
                                  No
                                </Button>
                                <Button
                                  variant="destructive"
                                  onClick={() => handleDeletePosition(position.id)}
                                  disabled={submitting}
                                >
                                  Yes, Delete
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>Administrative User Management</CardTitle>
                <CardDescription>Edit and manage system users with administrative privileges</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <PasswordProtection>
                  {/* Employee Access Management Button */}
                  <div className="flex justify-end mb-4">
                    {/* ...your button code here if needed... */}
                  </div>
                  {/* Showcase SecurityPage */}
                  <div className="mb-8">
                    <SecurityPage />
                  </div>
                  {/* Showcase AdminUser */}
                  <div className="mb-8">
                    <AdminUser />
                  </div>
                  {/* Filter Users Section */}
                  <div className="space-y-2">
                    <Label>Search Users</Label>
                    <Input
                      placeholder="Search by username, role, or name"
                      value={filter}
                      onChange={e => setFilter(e.target.value)}
                    />
                  </div>

                  {/* Edit User Form (only shown when editing) */}
                  {isEditing && (
                    <div className="border rounded-lg p-6 space-y-4 bg-muted/50">
                      <h3 className="font-medium text-lg">Edit User</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                          <Label>Username *</Label>
                          <Input
                            value={newUser.username}
                            onChange={e => setNewUser({ ...newUser, username: e.target.value })}
                            placeholder="Enter username"
                            disabled={submitting}
                          />
                        </div>
                        <div>
                          <Label>Email *</Label>
                          <Input
                            type="email"
                            value={newUser.email}
                            onChange={e => setNewUser({ ...newUser, email: e.target.value })}
                            placeholder="Enter email"
                            disabled={submitting}
                          />
                        </div>
                        <div>
                          <Label>Role *</Label>
                          <Select
                            value={newUser.role}
                            onValueChange={value => setNewUser({ ...newUser, role: value as 'admin' | 'manager' | 'employee' })}
                            disabled={submitting}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="admin">Admin</SelectItem>
                              <SelectItem value="manager">Manager</SelectItem>
                              <SelectItem value="employee">Employee</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>First Name *</Label>
                          <Input
                            value={newUser.firstName}
                            onChange={e => setNewUser({ ...newUser, firstName: e.target.value })}
                            placeholder="Enter first name"
                            disabled={submitting}
                          />
                        </div>
                        <div>
                          <Label>Last Name *</Label>
                          <Input
                            value={newUser.lastName}
                            onChange={e => setNewUser({ ...newUser, lastName: e.target.value })}
                            placeholder="Enter last name"
                            disabled={submitting}
                          />
                        </div>
                        <div>
                          <Label>Position *</Label>
                          <Select
                            value={newUser.positionId}
                            onValueChange={value => setNewUser({ ...newUser, positionId: value })}
                            disabled={submitting}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select position" />
                            </SelectTrigger>
                            <SelectContent>
                              {positions.map((position) => (
                                <SelectItem key={position.id} value={position.id}>
                                  {position.title}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Status</Label>
                          <Select
                            value={newUser.status}
                            onValueChange={value => setNewUser({ ...newUser, status: value as 'Active' | 'Inactive' })}
                            disabled={submitting}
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
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => {
                          setNewUser({
                            username: '',
                            role: 'employee',
                            email: '',
                            firstName: '',
                            lastName: '',
                            positionId: '',
                            status: 'Active',
                          });
                          setIsEditing(null);
                        }} disabled={submitting}>
                          Cancel
                        </Button>
                        <Button onClick={handleUpdateUser} disabled={submitting}>
                          {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                          Update User
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Users Table */}
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Username</TableHead>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Position</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredUsers.length > 0 ? (
                          filteredUsers.map((user) => (
                            <TableRow key={user.id}>
                              <TableCell className="font-medium">{user.username}</TableCell>
                              <TableCell>
                                {user.employee ? `${user.employee.first_name} ${user.employee.last_name}` : 'N/A'}
                              </TableCell>
                              <TableCell>{user.Email || user.employee?.email || 'N/A'}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className="capitalize">
                                  {user.role}
                                </Badge>
                              </TableCell>
                              <TableCell>{user.employee?.position?.title || 'N/A'}</TableCell>
                              <TableCell>
                                <Badge variant={user.status === 'Active' ? 'default' : 'secondary'}>
                                  {user.status}
                                </Badge>
                              </TableCell>
                              <TableCell className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleToggleStatus(user.id)}
                                  disabled={submitting}
                                >
                                  Toggle Status
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditUser(user)}
                                  disabled={submitting}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteUser(user.id)}
                                  disabled={submitting}
                                >
                                  Delete
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                              {users.length === 0 ? 'No users found' : 'No users match your search'}
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </PasswordProtection>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Branch Management Tab */}
          <TabsContent value="branches">
            <div className="space-y-6">
              {/* Branch Statistics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Branches</CardTitle>
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{branchStats.totalBranches}</div>
                    <p className="text-xs text-muted-foreground">
                      {branchStats.activeBranches} active branches
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{branchStats.totalEmployees}</div>
                    <p className="text-xs text-muted-foreground">
                      Across all branches
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Branches</CardTitle>
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{branchStats.activeBranches}</div>
                    <p className="text-xs text-muted-foreground">
                      {branchStats.totalBranches - branchStats.activeBranches} inactive
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Avg. Employees/Branch</CardTitle>
                    <UserCheck className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {branchStats.totalBranches > 0 ? Math.round(branchStats.totalEmployees / branchStats.totalBranches) : 0}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Average per branch
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Branch Management</CardTitle>
                  <CardDescription>Create, edit, and manage company branches</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Branch Actions */}
                  <div className="flex justify-between items-center">
                    <div className="flex gap-4 flex-1">
                      <Input
                        placeholder="Search branches by name, location, or manager"
                        value={branchFilter}
                        onChange={e => setBranchFilter(e.target.value)}
                        className="max-w-md"
                      />
                    </div>
                    <Dialog open={branchDialogOpen} onOpenChange={setBranchDialogOpen}>
                      <DialogTrigger asChild>
                        <Button onClick={() => {
                          setNewBranch({
                            name: '',
                            description: '',
                            location: '',
                            address: '',
                            phone: '',
                            email: '',
                            managerId: '',
                            isActive: true,
                          });
                          setIsEditingBranch(null);
                        }}>
                          <PlusCircle className="mr-2 h-4 w-4" />
                          Add Branch
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl">
                        <DialogHeader>
                          <DialogTitle>
                            {isEditingBranch ? 'Edit Branch' : 'Create New Branch'}
                          </DialogTitle>
                        </DialogHeader>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Branch Name *</Label>
                            <Input
                              value={newBranch.name}
                              onChange={e => setNewBranch({ ...newBranch, name: e.target.value })}
                              placeholder="Enter branch name"
                              disabled={submitting}
                            />
                          </div>
                          <div>
                            <Label>Location *</Label>
                            <Input
                              value={newBranch.location}
                              onChange={e => setNewBranch({ ...newBranch, location: e.target.value })}
                              placeholder="Enter location"
                              disabled={submitting}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <Label>Description</Label>
                            <Textarea
                              value={newBranch.description}
                              onChange={e => setNewBranch({ ...newBranch, description: e.target.value })}
                              placeholder="Enter branch description"
                              disabled={submitting}
                            />
                          </div>
                          <div className="md:col-span-2">
                            <Label>Address</Label>
                            <Textarea
                              value={newBranch.address}
                              onChange={e => setNewBranch({ ...newBranch, address: e.target.value })}
                              placeholder="Enter full address"
                              disabled={submitting}
                            />
                          </div>
                          <div>
                            <Label>Phone</Label>
                            <Input
                              value={newBranch.phone}
                              onChange={e => setNewBranch({ ...newBranch, phone: e.target.value })}
                              placeholder="Enter phone number"
                              disabled={submitting}
                            />
                          </div>
                          <div>
                            <Label>Email</Label>
                            <Input
                              type="email"
                              value={newBranch.email}
                              onChange={e => setNewBranch({ ...newBranch, email: e.target.value })}
                              placeholder="Enter email address"
                              disabled={submitting}
                            />
                          </div>
                          <div>
                            <Label>Branch Manager</Label>
                            <Select
                              value={newBranch.managerId === "" ? "none" : newBranch.managerId}
                              onValueChange={value => setNewBranch({ ...newBranch, managerId: value === "none" ? "" : value })}
                              disabled={submitting}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select manager" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">No Manager</SelectItem>
                                {employees.map((employee) => (
                                  <SelectItem key={employee.id} value={employee.id}>
                                    {employee.first_name} {employee.last_name} - {employee.position?.title || 'No Position'}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Status</Label>
                            <Select
                              value={newBranch.isActive.toString()}
                              onValueChange={value => setNewBranch({ ...newBranch, isActive: value === 'true' })}
                              disabled={submitting}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="true">Active</SelectItem>
                                <SelectItem value="false">Inactive</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => setBranchDialogOpen(false)} disabled={submitting}>
                            Cancel
                          </Button>
                          <Button onClick={handleSaveBranch} disabled={submitting}>
                            {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                            {isEditingBranch ? 'Update Branch' : 'Create Branch'}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {/* Branches Table */}
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Branch Name</TableHead>
                          <TableHead>Location</TableHead>
                          <TableHead>Manager</TableHead>
                          <TableHead>Employees</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredBranches.length > 0 ? (
                          filteredBranches.map((branch) => (
                            <TableRow key={branch.id}>
                              <TableCell className="font-medium">
                                <div>
                                  <div>{branch.name}</div>
                                  {branch.description && (
                                    <div className="text-sm text-muted-foreground">{branch.description}</div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <div>
                                  <div>{branch.location}</div>
                                  {branch.address && (
                                    <div className="text-sm text-muted-foreground">{branch.address}</div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {branch.manager ? (
                                  <div>
                                    <div>{branch.manager.first_name} {branch.manager.last_name}</div>
                                    <div className="text-sm text-muted-foreground">{branch.manager.position?.title || 'No Position'}</div>
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground">No Manager</span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline">
                                    {branch.branch_employees?.length || 0} employees
                                  </Badge>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      setSelectedBranch(branch);
                                      setSelectedEmployeesForBranch(
                                        branch.branch_employees?.map(be => be.employee.id) || []
                                      );
                                      setEmployeeAssignDialogOpen(true);
                                    }}
                                  >
                                    <Users className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="text-sm">
                                  {branch.phone && <div>{branch.phone}</div>}
                                  {branch.email && <div>{branch.email}</div>}
                                  {!branch.phone && !branch.email && (
                                    <span className="text-muted-foreground">No contact info</span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                <Badge variant={branch.is_active ? 'default' : 'secondary'}>
                                  {branch.is_active ? 'Active' : 'Inactive'}
                                </Badge>
                              </TableCell>
                              <TableCell className="flex justify-end gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditBranch(branch)}
                                  disabled={submitting}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteBranch(branch.id)}
                                  disabled={submitting}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                              {branches.length === 0 ? 'No branches found' : 'No branches match your search'}
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>

              {/* Employee Assignment Dialog */}
              <Dialog open={employeeAssignDialogOpen} onOpenChange={setEmployeeAssignDialogOpen}>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>
                      Assign Employees to {selectedBranch?.name}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {employees.map((employee) => (
                      <div key={employee.id} className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id={employee.id}
                          checked={selectedEmployeesForBranch.includes(employee.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedEmployeesForBranch([...selectedEmployeesForBranch, employee.id]);
                            } else {
                              setSelectedEmployeesForBranch(
                                selectedEmployeesForBranch.filter(id => id !== employee.id)
                              );
                            }
                          }}
                          className="w-4 h-4"
                        />
                        <Label htmlFor={employee.id} className="flex-1 cursor-pointer">
                          <div>
                            <div>{employee.first_name} {employee.last_name}</div>
                            <div className="text-sm text-muted-foreground">
                              {employee.position?.title || 'No Position'} - {employee.email}
                            </div>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setEmployeeAssignDialogOpen(false)} disabled={submitting}>
                      Cancel
                    </Button>
                    <Button onClick={handleAssignEmployeesToBranch} disabled={submitting}>
                      {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Assign Employees ({selectedEmployeesForBranch.length})
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </TabsContent>

          {/* Leave Requests Tab */}
          <TabsContent value="leaves">
            <Card>
              <CardHeader>
                <CardTitle>Leave Request Management</CardTitle>
                <CardDescription>Review and manage employee leave requests</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex gap-4 items-center">
                  <Label>Filter by status:</Label>
                  <Select value={leaveFilter} onValueChange={setLeaveFilter}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Requests</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="denied">Denied</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Position</TableHead>
                        <TableHead>Leave Type</TableHead>
                        <TableHead>Start Date</TableHead>
                        <TableHead>End Date</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredLeaveRequests.length > 0 ? (
                        filteredLeaveRequests.map((request) => (
                          <TableRow key={request.id}>
                            <TableCell className="font-medium">
                              {request.employee.first_name} {request.employee.last_name}
                            </TableCell>
                            <TableCell>{request.employee.position?.title || 'N/A'}</TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {request.leave_type.name}
                                <Badge variant={request.leave_type.is_paid ? 'default' : 'outline'} className="text-xs">
                                  {request.leave_type.is_paid ? 'Paid' : 'Unpaid'}
                                </Badge>
                              </div>
                            </TableCell>
                            <TableCell>{new Date(request.start_date).toLocaleDateString()}</TableCell>
                            <TableCell>{new Date(request.end_date).toLocaleDateString()}</TableCell>
                            <TableCell className="max-w-xs truncate" title={request.reason}>
                              {request.reason}
                            </TableCell>
                            <TableCell>
                              <Badge variant={getStatusBadgeVariant(request.status)}>
                                {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell>{new Date(request.created_at).toLocaleDateString()}</TableCell>
                            <TableCell className="text-right">
                              {request.status === 'pending' && (
                                <Dialog open={dialogOpen && selectedLeaveRequest?.id === request.id} onOpenChange={(open) => {
                                  setDialogOpen(open);
                                  if (!open) {
                                    setSelectedLeaveRequest(null);
                                    setReviewNotes('');
                                  }
                                }}>
                                  <DialogTrigger asChild>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setSelectedLeaveRequest(request)}
                                    >
                                      Review
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-md">
                                    <DialogHeader>
                                      <DialogTitle>Review Leave Request</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                      <div>
                                        <p className="font-medium">
                                          Employee: {request.employee.first_name} {request.employee.last_name}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                          {new Date(request.start_date).toLocaleDateString()} - {new Date(request.end_date).toLocaleDateString()}
                                        </p>
                                        <p className="text-sm mt-2"><strong>Reason:</strong> {request.reason}</p>
                                        {request.substitute && (
                                          <p className="text-sm mt-2">
                                            <strong>Substitute:</strong> {request.substitute.first_name} {request.substitute.last_name}
                                            {request.substitute.position?.title ? ` (${request.substitute.position.title})` : ""}
                                          </p>
                                        )}
                                      </div>
                                      <div>
                                        <Label htmlFor="review-notes">Review Notes (Optional for approval, required for denial)</Label>
                                        <Textarea
                                          id="review-notes"
                                          placeholder="Add your review notes here..."
                                          value={reviewNotes}
                                          onChange={(e) => setReviewNotes(e.target.value)}
                                          className="mt-1"
                                        />
                                      </div>
                                    </div>
                                    <DialogFooter className="gap-2">
                                      <Button
                                        variant="outline"
                                        onClick={() => handleLeaveRequestAction(request.id, 'denied')}
                                        disabled={submitting}
                                      >
                                        {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                        Deny
                                      </Button>
                                      <Button
                                        onClick={() => handleLeaveRequestAction(request.id, 'approved')}
                                        disabled={submitting}
                                      >
                                        {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                        Approve
                                      </Button>
                                    </DialogFooter>
                                  </DialogContent>
                                </Dialog>
                              )}
                              {request.status !== 'pending' && request.review_notes && (
                                <Dialog>
                                  <DialogTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      View Notes
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent className="max-w-md">
                                    <DialogHeader>
                                      <DialogTitle>Review Notes</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-2">
                                      <p className="text-sm font-medium">
                                        Status: <Badge variant={getStatusBadgeVariant(request.status)}>{request.status}</Badge>
                                      </p>
                                      <p className="text-sm">
                                        <strong>Reviewed:</strong> {request.reviewed_at ? new Date(request.reviewed_at).toLocaleString() : 'N/A'}
                                      </p>
                                      <div>
                                        <p className="text-sm font-medium mb-1">Notes:</p>
                                        <p className="text-sm bg-muted p-2 rounded">{request.review_notes}</p>
                                      </div>
                                    </div>
                                  </DialogContent>
                                </Dialog>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                            {leaveRequests.length === 0 ? 'No leave requests found' : 'No leave requests match your filter'}
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Exits Tab */}
          <TabsContent value="exits">
            <ExitManagement />
          </TabsContent>
        </Tabs>
      </div>
    </AdminProtection>
  );
}
