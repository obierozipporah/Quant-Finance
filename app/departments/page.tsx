'use client';

import AdminProtection from '@/prot/prot';
import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Trash2,
  Users,
  Pencil,
  ChevronDown,
  ChevronUp,
  Loader2,
  Building2,
  UserPlus,
  Shield,
  Search,
  MoreVertical,
  CheckSquare
} from 'lucide-react';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Checkbox } from '@/components/ui/checkbox';
import { supabase } from '@/utils/supabase/client';

interface User {
  id: string;
  username: string;
  role: string;
  employeeName: string;
  status: 'Active' | 'Inactive';
  email: string;
}

interface Department {
  id: string;
  name: string;
  description: string;
  managerId: string | null;
  managerName?: string;
  members: User[];
  isActive: boolean;
  created_at?: string;
  updated_at?: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  status: string;
  user_id: string | null;
  users?: {
    id: string;
    username: string;
    role: string;
    status: string;
  };
}

export default function DepartmentPage() {
  // State for departments
  const [departments, setDepartments] = useState<Department[]>([]);
  const [newDepartment, setNewDepartment] = useState({
    name: '',
    description: '',
    managerId: '',
  });
  const [isEditingDepartment, setIsEditingDepartment] = useState<string | null>(null);

  // State for users/employees
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [userFilter, setUserFilter] = useState('');

  // Bulk operations state
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [isBulkAssigning, setIsBulkAssigning] = useState<string | null>(null);
  const [bulkTargetDepartment, setBulkTargetDepartment] = useState('');

  // UI state
  const [openDepartmentId, setOpenDepartmentId] = useState<string | null>(null);
  const [isAddingMember, setIsAddingMember] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showDeletePrompt, setShowDeletePrompt] = useState<string | null>(null);

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  // Filter users based on search input
  useEffect(() => {
    const filtered = users.filter(user =>
      (user.username || '').toLowerCase().includes(userFilter.toLowerCase()) ||
      (user.employeeName || '').toLowerCase().includes(userFilter.toLowerCase()) ||
      (user.role || '').toLowerCase().includes(userFilter.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(userFilter.toLowerCase())
    );
    setFilteredUsers(filtered);
  }, [userFilter, users]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([loadDepartments(), loadUsers()]);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const { data: employees, error } = await supabase
        .from('employees')
        .select(`
          id,
          first_name,
          last_name,
          email,
          status,
          user_id,
          users (
            id,
            username,
            role,
            status
          )
        `)
        .eq('status', 'active');

      if (error) throw error;

      const formattedUsers: User[] = (employees || []).map((emp: any) => {
        const userObj = Array.isArray(emp.users) ? emp.users[0] : emp.users;
        return {
          id: emp.id,
          username: userObj?.username || emp.email,
          role: userObj?.role || 'employee',
          employeeName: `${emp.first_name} ${emp.last_name}`,
          status: (userObj?.status === 'Active' || emp.status === 'active') ? 'Active' : 'Inactive',
          email: emp.email
        };
      });

      setUsers(formattedUsers);
      setFilteredUsers(formattedUsers);
    } catch (error) {
      console.error('Error loading users:', error);
      toast.error('Failed to load users');
    }
  };

  const loadDepartments = async () => {
    try {
      // Load departments
      const { data: depts, error: deptsError } = await supabase
        .from('departments')
        .select('*')
        .order('name');

      if (deptsError) throw deptsError;

      // Load department members with employee details
      const { data: members, error: membersError } = await supabase
        .from('department_members')
        .select(`
          department_id,
          employee_id,
          employees (
            id,
            first_name,
            last_name,
            email,
            status,
            user_id,
            users (
              id,
              username,
              role,
              status
            )
          )
        `);

      if (membersError) throw membersError;

      // Load department managers
      const { data: managers, error: managersError } = await supabase
        .from('department_managers')
        .select(`
          department_id, 
          employee_id,
          employees (
            first_name,
            last_name
          )
        `);

      if (managersError) throw managersError;

      // Format departments with members and managers
      const formattedDepartments: Department[] = (depts || []).map(dept => {
        const deptMembers = (members || [])
          .filter(m => m.department_id === dept.id)
          .map(m => {
            const empRaw = Array.isArray(m.employees) ? m.employees[0] : m.employees;
            if (!empRaw) return null;

            const emp: Employee = {
              ...empRaw,
              users: Array.isArray(empRaw.users) ? empRaw.users[0] : empRaw.users
            };

            return {
              id: emp.id,
              username: emp.users?.username || emp.email,
              role: emp.users?.role || 'employee',
              employeeName: `${emp.first_name} ${emp.last_name}`,
              status: (emp.users?.status === 'Active' || emp.status === 'active') ? 'Active' as const : 'Inactive' as const,
              email: emp.email
            };
          })
          .filter(Boolean) as User[];

        const manager = managers?.find(m => m.department_id === dept.id);
        const managerEmployee = Array.isArray(manager?.employees) ? manager.employees[0] : manager?.employees;
        const managerName = managerEmployee ? `${managerEmployee.first_name} ${managerEmployee.last_name}` : undefined;

        return {
          id: dept.id,
          name: dept.name,
          description: dept.description || '',
          managerId: manager?.employee_id || null,
          managerName,
          members: deptMembers,
          isActive: dept.is_active,
          created_at: dept.created_at,
          updated_at: dept.updated_at
        };
      });

      setDepartments(formattedDepartments);
    } catch (error) {
      console.error('Error loading departments:', error);
      toast.error('Failed to load departments');
    }
  };

  // Department CRUD operations
  const handleAddDepartment = async () => {
    if (!newDepartment.name.trim()) {
      toast.error('Department name is required');
      return;
    }

    try {
      setSubmitting(true);

      // Check if department already exists
      const { data: existing } = await supabase
        .from('departments')
        .select('id')
        .ilike('name', newDepartment.name.trim())
        .maybeSingle();

      if (existing) {
        toast.error('Department with this name already exists');
        return;
      }

      // Create department
      const { data: department, error: deptError } = await supabase
        .from('departments')
        .insert({
          name: newDepartment.name.trim(),
          description: newDepartment.description.trim() || null,
          is_active: true
        })
        .select()
        .single();

      if (deptError) throw deptError;

      // Add manager if selected
      if (newDepartment.managerId) {
        // Add manager to department_managers table
        const { error: managerError } = await supabase
          .from('department_managers')
          .insert({
            department_id: department.id,
            employee_id: newDepartment.managerId
          });

        if (managerError) throw managerError;

        // Also add manager as member
        const { error: memberError } = await supabase
          .from('department_members')
          .insert({
            department_id: department.id,
            employee_id: newDepartment.managerId
          });

        if (memberError) throw memberError;
      }

      await loadDepartments();
      setNewDepartment({ name: '', description: '', managerId: '' });
      toast.success('Department created successfully');
    } catch (error) {
      console.error('Error creating department:', error);
      toast.error('Failed to create department');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateDepartment = async () => {
    if (!isEditingDepartment || !newDepartment.name.trim()) {
      toast.error('Department name is required');
      return;
    }

    try {
      setSubmitting(true);

      // Update department
      const { error: updateError } = await supabase
        .from('departments')
        .update({
          name: newDepartment.name.trim(),
          description: newDepartment.description.trim() || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', isEditingDepartment);

      if (updateError) throw updateError;

      // Update manager
      const currentDept = departments.find(d => d.id === isEditingDepartment);

      if (currentDept?.managerId !== newDepartment.managerId) {
        // Remove old manager
        if (currentDept?.managerId) {
          await supabase
            .from('department_managers')
            .delete()
            .eq('department_id', isEditingDepartment)
            .eq('employee_id', currentDept.managerId);
        }

        // Add new manager
        if (newDepartment.managerId) {
          const { error: managerError } = await supabase
            .from('department_managers')
            .insert({
              department_id: isEditingDepartment,
              employee_id: newDepartment.managerId
            });

          if (managerError) throw managerError;

          // Ensure manager is also a member
          const { error: memberError } = await supabase
            .from('department_members')
            .upsert({
              department_id: isEditingDepartment,
              employee_id: newDepartment.managerId
            });

          if (memberError) throw memberError;
        }
      }

      await loadDepartments();
      setNewDepartment({ name: '', description: '', managerId: '' });
      setIsEditingDepartment(null);
      toast.success('Department updated successfully');
    } catch (error) {
      console.error('Error updating department:', error);
      toast.error('Failed to update department');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDepartment = async (id: string) => {
    try {
      setSubmitting(true);

      // Delete department members first
      await supabase
        .from('department_members')
        .delete()
        .eq('department_id', id);

      // Delete department managers
      await supabase
        .from('department_managers')
        .delete()
        .eq('department_id', id);

      // Delete department
      const { error } = await supabase
        .from('departments')
        .delete()
        .eq('id', id);

      if (error) throw error;

      await loadDepartments();
      toast.success('Department deleted successfully');
    } catch (error) {
      console.error('Error deleting department:', error);
      toast.error('Failed to delete department');
    } finally {
      setSubmitting(false);
      setShowDeletePrompt(null);
    }
  };

  const handleToggleDepartmentStatus = async (id: string) => {
    try {
      const department = departments.find(d => d.id === id);
      if (!department) return;

      const { error } = await supabase
        .from('departments')
        .update({
          is_active: !department.isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;

      await loadDepartments();
      toast.success(`Department ${department.isActive ? 'deactivated' : 'activated'}`);
    } catch (error) {
      console.error('Error toggling department status:', error);
      toast.error('Failed to update department status');
    }
  };

  // Member management
  const handleAddMember = async (departmentId: string, userId: string) => {
    try {
      const { error } = await supabase
        .from('department_members')
        .insert({
          department_id: departmentId,
          employee_id: userId
        });

      if (error) throw error;

      await loadDepartments();
      setIsAddingMember(null);
      toast.success('Member added to department');
    } catch (error) {
      console.error('Error adding member:', error);
      toast.error('Failed to add member');
    }
  };

  const handleRemoveMember = async (departmentId: string, userId: string) => {
    try {
      // Remove from members
      const { error: memberError } = await supabase
        .from('department_members')
        .delete()
        .eq('department_id', departmentId)
        .eq('employee_id', userId);

      if (memberError) throw memberError;

      // Remove from managers if they are a manager
      await supabase
        .from('department_managers')
        .delete()
        .eq('department_id', departmentId)
        .eq('employee_id', userId);

      await loadDepartments();
      toast.success('Member removed from department');
    } catch (error) {
      console.error('Error removing member:', error);
      toast.error('Failed to remove member');
    }
  };

  // Bulk operations
  const handleBulkAssign = async () => {
    if (selectedUsers.size === 0) {
      toast.error('Please select employees to assign');
      return;
    }
    if (!bulkTargetDepartment) {
      toast.error('Please select a department');
      return;
    }

    try {
      setSubmitting(true);
      const membersToInsert = Array.from(selectedUsers).map(userId => ({
        department_id: bulkTargetDepartment,
        employee_id: userId
      }));

      const { error } = await supabase
        .from('department_members')
        .upsert(membersToInsert);

      if (error) throw error;

      await loadDepartments();
      setSelectedUsers(new Set());
      setBulkTargetDepartment('');
      setIsBulkAssigning(null);
      toast.success(`${membersToInsert.length} employees assigned to department`);
    } catch (error) {
      console.error('Error bulk assigning:', error);
      toast.error('Failed to assign employees');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleUserSelection = (userId: string) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const selectAllUsers = () => {
    const availableUsers = filteredUsers.filter(user =>
      !isUserInAnyDepartment(user.id) ||
      (isBulkAssigning && !isUserInDepartment(user.id, isBulkAssigning))
    );
    setSelectedUsers(new Set(availableUsers.map(u => u.id)));
  };

  const clearSelection = () => {
    setSelectedUsers(new Set());
  };

  const isUserInDepartment = (userId: string, departmentId: string) => {
    const department = departments.find(d => d.id === departmentId);
    return department?.members.some(m => m.id === userId) || false;
  };

  const isUserInAnyDepartment = (userId: string) => {
    return departments.some(dept => dept.members.some(m => m.id === userId));
  };

  const handleSetManager = async (departmentId: string, userId: string) => {
    try {
      // Remove existing manager
      await supabase
        .from('department_managers')
        .delete()
        .eq('department_id', departmentId);

      // Add new manager
      const { error } = await supabase
        .from('department_managers')
        .insert({
          department_id: departmentId,
          employee_id: userId
        });

      if (error) throw error;

      await loadDepartments();
      toast.success('Manager updated');
    } catch (error) {
      console.error('Error setting manager:', error);
      toast.error('Failed to set manager');
    }
  };

  // Form handling
  const startEditingDepartment = (department: Department) => {
    setNewDepartment({
      name: department.name,
      description: department.description,
      managerId: department.managerId || ''
    });
    setIsEditingDepartment(department.id);
  };

  const cancelEditing = () => {
    setNewDepartment({ name: '', description: '', managerId: '' });
    setIsEditingDepartment(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Loading departments...</p>
        </div>
      </div>
    );
  }

  return (
    <AdminProtection>
      <div className="p-6 space-y-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Building2 className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold">Department Management</h1>
            <p className="text-muted-foreground">Organize your team into departments and assign managers</p>
          </div>
        </div>

        {/* Department Form */}
        <Card className="border-l-4 border-l-primary">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {isEditingDepartment ? (
                <>
                  <Pencil className="h-5 w-5" />
                  Edit Department
                </>
              ) : (
                <>
                  <UserPlus className="h-5 w-5" />
                  Create New Department
                </>
              )}
            </CardTitle>
            <CardDescription>
              {isEditingDepartment ? 'Update department details and management' : 'Add a new department to organize your team'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dept-name">Department Name *</Label>
                <Input
                  id="dept-name"
                  placeholder="e.g., Human Resources, Engineering"
                  value={newDepartment.name}
                  onChange={e => setNewDepartment({ ...newDepartment, name: e.target.value })}
                  disabled={submitting}
                  className="focus:ring-primary"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dept-manager">Department Manager</Label>
                <Select
                  value={newDepartment.managerId || "none"}
                  onValueChange={value => setNewDepartment({ ...newDepartment, managerId: value === "none" ? "" : value })}
                  disabled={submitting}
                >
                  <SelectTrigger id="dept-manager">
                    <SelectValue placeholder="Select a manager (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No manager</SelectItem>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.id}>
                        <div className="flex items-center gap-2">
                          <span>{user.employeeName}</span>
                          <Badge variant="secondary" className="text-xs">
                            {user.role}
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="dept-desc">Description</Label>
              <Input
                id="dept-desc"
                placeholder="Brief description of the department's role and responsibilities"
                value={newDepartment.description}
                onChange={e => setNewDepartment({ ...newDepartment, description: e.target.value })}
                disabled={submitting}
                className="focus:ring-primary"
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              {isEditingDepartment && (
                <Button variant="outline" onClick={cancelEditing} disabled={submitting}>
                  Cancel
                </Button>
              )}
              <Button
                onClick={isEditingDepartment ? handleUpdateDepartment : handleAddDepartment}
                disabled={submitting || !newDepartment.name.trim()}
                className="min-w-32"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {isEditingDepartment ? 'Update Department' : 'Create Department'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Departments List */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  All Departments ({departments.length})
                </CardTitle>
                <CardDescription>Manage departments, members, and organizational structure</CardDescription>
              </div>
              <Badge variant="outline" className="text-sm">
                {departments.filter(d => d.isActive).length} Active
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {departments.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No departments yet</h3>
                <p className="text-muted-foreground mb-4">Create your first department to get started organizing your team</p>
              </div>
            ) : (
              <div className="space-y-3">
                {departments.map(department => (
                  <Collapsible
                    key={department.id}
                    open={openDepartmentId === department.id}
                    onOpenChange={(open: boolean) => setOpenDepartmentId(open ? department.id : null)}
                    className="border rounded-lg overflow-hidden"
                  >
                    <div className="flex items-center justify-between p-4 hover:bg-accent/50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={`flex items-center justify-center w-12 h-12 rounded-lg ${department.isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                          }`}>
                          <Building2 className="w-6 h-6" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-1">
                            <h3 className="font-semibold text-lg">{department.name}</h3>
                            <Badge variant={department.isActive ? 'default' : 'secondary'}>
                              {department.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="w-4 h-4" />
                              {department.members.length} members
                            </span>
                            {department.managerName && (
                              <span className="flex items-center gap-1">
                                <Shield className="w-4 h-4" />
                                Manager: {department.managerName}
                              </span>
                            )}
                            {!department.managerName && (
                              <span className="text-warning">No manager assigned</span>
                            )}
                          </div>
                          {department.description && (
                            <p className="text-sm text-muted-foreground mt-1">{department.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => startEditingDepartment(department)}>
                              <Pencil className="h-4 w-4 mr-2" />
                              Edit Department
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleToggleDepartmentStatus(department.id)}>
                              {department.isActive ? 'Deactivate' : 'Activate'}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setShowDeletePrompt(department.id)}
                              className="text-destructive focus:text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Department
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <CollapsibleTrigger asChild>
                          <Button variant="ghost" size="sm">
                            {openDepartmentId === department.id ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </Button>
                        </CollapsibleTrigger>
                      </div>
                    </div>

                    <CollapsibleContent className="border-t bg-accent/20">
                      <div className="p-4 space-y-4">
                        <div className="flex justify-between items-center">
                          <h4 className="font-medium flex items-center gap-2">
                            <Users className="h-4 w-4" />
                            Department Members ({department.members.length})
                          </h4>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsAddingMember(isAddingMember === department.id ? null : department.id)}
                            className="flex items-center gap-2"
                          >
                            <UserPlus className="h-4 w-4" />
                            {isAddingMember === department.id ? 'Cancel' : 'Add Member'}
                          </Button>
                        </div>

                        {isAddingMember === department.id && (
                          <Card className="border-dashed">
                            <CardContent className="p-4 space-y-4">
                              <div className="flex items-center gap-2 mb-3">
                                <Search className="h-4 w-4 text-muted-foreground" />
                                <Label>Search Available Employees</Label>
                              </div>
                              <Input
                                placeholder="Search by name, username, email or role"
                                value={userFilter}
                                onChange={e => setUserFilter(e.target.value)}
                                className="mb-4"
                              />
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-60 overflow-y-auto">
                                {filteredUsers
                                  .filter(user => !department.members.some(m => m.id === user.id))
                                  .map(user => (
                                    <div key={user.id} className="flex items-center justify-between p-3 border rounded-lg bg-card">
                                      <div className="flex-1 min-w-0">
                                        <p className="font-medium truncate">{user.employeeName}</p>
                                        <div className="flex items-center gap-2 mt-1">
                                          <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                                          <Badge variant="outline" className="text-xs">
                                            {user.role}
                                          </Badge>
                                        </div>
                                      </div>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => handleAddMember(department.id, user.id)}
                                        className="ml-2 shrink-0"
                                      >
                                        Add
                                      </Button>
                                    </div>
                                  ))}
                                {filteredUsers.filter(user => !department.members.some(m => m.id === user.id)).length === 0 && (
                                  <p className="text-muted-foreground col-span-full text-center py-4">
                                    {userFilter ? 'No matching employees found' : 'All employees are already members'}
                                  </p>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        )}

                        {department.members.length > 0 ? (
                          <div className="rounded-md border">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Employee</TableHead>
                                  <TableHead>Role</TableHead>
                                  <TableHead>Status</TableHead>
                                  <TableHead>Actions</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {department.members.map(member => (
                                  <TableRow key={member.id}>
                                    <TableCell>
                                      <div className="flex items-center gap-3">
                                        <div className="font-medium">{member.employeeName}</div>
                                        {department.managerId === member.id && (
                                          <Badge variant="default" className="text-xs">
                                            <Shield className="w-3 h-3 mr-1" />
                                            Manager
                                          </Badge>
                                        )}
                                      </div>
                                      <div className="text-sm text-muted-foreground">{member.email}</div>
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant="outline">
                                        {member.role}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant={member.status === 'Active' ? 'default' : 'secondary'}>
                                        {member.status}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <div className="flex gap-2">
                                        {department.managerId !== member.id && (
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleSetManager(department.id, member.id)}
                                            className="text-xs"
                                          >
                                            <Shield className="w-3 h-3 mr-1" />
                                            Set as Manager
                                          </Button>
                                        )}
                                        <Button
                                          variant="destructive"
                                          size="sm"
                                          onClick={() => handleRemoveMember(department.id, member.id)}
                                          className="text-xs"
                                        >
                                          <Trash2 className="w-3 h-3 mr-1" />
                                          Remove
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <Users className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                            <p className="text-muted-foreground">No members in this department yet</p>
                            <p className="text-sm text-muted-foreground">Add members to get started</p>
                          </div>
                        )}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bulk Employee Assignment */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5" />
              Bulk Employee Assignment
            </CardTitle>
            <CardDescription>
              Select multiple employees and assign them to a department at once
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsBulkAssigning(isBulkAssigning ? null : 'active')}
                >
                  {isBulkAssigning ? 'Cancel' : 'Start Bulk Assignment'}
                </Button>
                {isBulkAssigning && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {selectedUsers.size} selected
                    </span>
                    {selectedUsers.size > 0 && (
                      <Button variant="ghost" size="sm" onClick={clearSelection}>
                        Clear all
                      </Button>
                    )}
                  </div>
                )}
              </div>
              {isBulkAssigning && (
                <div className="flex items-center gap-2">
                  <Select value={bulkTargetDepartment} onValueChange={setBulkTargetDepartment}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.filter(d => d.isActive).map(dept => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={handleBulkAssign}
                    disabled={selectedUsers.size === 0 || !bulkTargetDepartment || submitting}
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Assign Selected
                  </Button>
                </div>
              )}
            </div>

            {isBulkAssigning && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <Label>Search Employees</Label>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllUsers}
                    disabled={filteredUsers.filter(user =>
                      !isUserInAnyDepartment(user.id) ||
                      (bulkTargetDepartment && !isUserInDepartment(user.id, bulkTargetDepartment))
                    ).length === 0}
                  >
                    Select All Available
                  </Button>
                </div>

                <Input
                  placeholder="Search by name, username, email or role"
                  value={userFilter}
                  onChange={e => setUserFilter(e.target.value)}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto">
                  {filteredUsers.map(user => {
                    const isInTargetDept = bulkTargetDepartment && isUserInDepartment(user.id, bulkTargetDepartment);
                    const isInAnyDept = isUserInAnyDepartment(user.id);
                    const isSelected = selectedUsers.has(user.id);
                    const isDisabled = isInTargetDept;

                    return (
                      <div
                        key={user.id}
                        className={`flex items-center gap-3 p-3 border rounded-lg transition-colors ${isSelected ? 'bg-primary/5 border-primary' : 'bg-card'
                          } ${isDisabled ? 'opacity-50' : 'hover:bg-accent/50'}`}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleUserSelection(user.id)}
                          disabled={!!isDisabled}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium truncate">{user.employeeName}</p>
                            {isInAnyDept && (
                              <Badge
                                variant={isInTargetDept ? "destructive" : "secondary"}
                                className="text-xs"
                              >
                                {isInTargetDept ? 'Already assigned' : 'In department'}
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                            <Badge variant="outline" className="text-xs">
                              {user.role}
                            </Badge>
                          </div>
                          {isInAnyDept && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Current: {departments.find(d => d.members.some(m => m.id === user.id))?.name}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredUsers.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No employees found matching your search</p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Delete confirmation modal */}
        {showDeletePrompt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <Card className="max-w-md w-full mx-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <Trash2 className="h-5 w-5" />
                  Delete Department
                </CardTitle>
                <CardDescription>
                  This action cannot be undone. All department members and manager assignments will be removed.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm mb-4">
                  Are you sure you want to delete the department "{departments.find(d => d.id === showDeletePrompt)?.name}"?
                </p>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowDeletePrompt(null)}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => handleDeleteDepartment(showDeletePrompt)}
                    disabled={submitting}
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                    Delete Department
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AdminProtection>
  );
}