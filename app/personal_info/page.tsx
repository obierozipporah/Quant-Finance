'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { Loader2, Phone, Info, User, Building, Shield, Banknote, LifeBuoy, BadgeInfo } from 'lucide-react';

interface Employee {
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  address: string | null;
  photo_url: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  emergency_contact_relationship: string | null;
  national_id: string | null;
  gender: string | null;
  date_of_birth: string | null;
  kra_pin: string | null;
  nssf_no: string | null;
  shif_no: string | null;
  hire_date: string | null;
  employment_status: string | null;
  salary: number | null;
  status: string | null;
  department: { name: string } | null;
  position: { title: string } | null;
  bank_name: string | null;
  bank_branch: string | null;
  bank_account_number: string | null;
  branch?: { id: string; name: string; category: string } | null;
}

export default function PersonalInfoPage() {
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: true,
        detectSessionInUrl: true,
      },
    }
  );

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ error }) => {
      if (error) console.error("Supabase session error:", error);
    });
    fetchEmployeeData();
  }, []);

  async function fetchEmployeeData() {
    try {
      setLoading(true);

      const { data: { user }, error: authError } = await supabase.auth.getUser();

      if (authError || !user) {
        toast.error('Please log in to view your information.');
        return;
      }

      // Fetch employee with branch info
      const { data, error } = await supabase
        .from('employees')
        .select(`
          first_name, 
          last_name, 
          email, 
          phone, 
          address, 
          photo_url, 
          emergency_contact_name, 
          emergency_contact_phone, 
          emergency_contact_relationship,
          national_id,
          gender,
          date_of_birth,
          kra_pin,
          nssf_no,
          shif_no,
          hire_date,
          employment_status,
          salary,
          status,
          bank_name,
          bank_branch,
          bank_account_number,
          department:departments!employees_department_id_fkey(name),
          position:positions!employees_position_id_fkey(title),
          branch_employees:branch_employees!branch_employees_employee_id_fkey(
            branch_id,
            branches:branches!branch_employees_branch_id_fkey(id, name, category)
          )
        `)
        .eq('user_id', user.id)
        .single();

      if (error) {
        toast.error('Failed to load personal information. Please try again or contact support.');
        return;
      }

// Extract branch info from branch_employees relation
let branch = null;
if (data?.branch_employees && Array.isArray(data.branch_employees) && data.branch_employees.length > 0) {
  const branchObj = data.branch_employees[0]?.branches;
  if (branchObj) {
    // Safe extraction with proper type checking
    const branchData = Array.isArray(branchObj) ? branchObj[0] : branchObj;
    if (branchData) {
      branch = {
        id: branchData.id || null,
        name: branchData.name || "",
        category: branchData.category || "",
      };
    }
  }
}

      setEmployee({
        ...data,
        department: Array.isArray(data.department) ? data.department[0] : data.department,
        position: Array.isArray(data.position) ? data.position[0] : data.position,
        branch,
      });
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      toast.error('Failed to load personal information. Please try again or contact support.');
    } finally {
      setLoading(false);
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not provided';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatSalary = (salary: number | null) => {
    if (!salary) return 'Not provided';
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES'
    }).format(salary);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="container mx-auto p-4 max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
            <CardDescription>No employee profile found</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              It looks like your employee profile is not set up yet. Please contact HR to create your profile.
            </p>
          </CardContent>
          <CardFooter>
            <Button onClick={fetchEmployeeData}>Retry</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-4xl space-y-6">
      {/* Update Information Notice Alert */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-medium">Need to Update Your Information?</p>
            <p className="text-sm text-muted-foreground">
              To update your personal information, please contact the HR department.
              They will assist you with updating your personal details, emergency contacts,
              or other profile information.
            </p>
            <Button variant="outline" size="sm" className="mt-2">
              <Phone className="mr-2 h-4 w-4" />
              Contact HR
            </Button>
          </div>
        </AlertDescription>
      </Alert>

      {/* Personal Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={employee.photo_url || ''} alt={`${employee.first_name} ${employee.last_name}`} />
              <AvatarFallback>{employee.first_name[0]}{employee.last_name[0]}</AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Personal Information
              </CardTitle>
              <CardDescription>View your personal details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Full Name</Label>
              <p className="text-sm text-muted-foreground">{employee.first_name} {employee.last_name}</p>
            </div>
            <div>
              <Label>Email</Label>
              <p className="text-sm text-muted-foreground">{employee.email}</p>
            </div>
            <div>
              <Label>Phone</Label>
              <p className="text-sm text-muted-foreground">{employee.phone || 'Not provided'}</p>
            </div>
            <div>
              <Label>Gender</Label>
              <p className="text-sm text-muted-foreground">{employee.gender || 'Not provided'}</p>
            </div>
            <div>
              <Label>Date of Birth</Label>
              <p className="text-sm text-muted-foreground">{formatDate(employee.date_of_birth)}</p>
            </div>
            <div>
              <Label>National ID</Label>
              <p className="text-sm text-muted-foreground">{employee.national_id || 'Not provided'}</p>
            </div>
            <div className="md:col-span-2">
              <Label>Address</Label>
              <p className="text-sm text-muted-foreground">{employee.address || 'Not provided'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Employment Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Building className="h-6 w-6 text-muted-foreground" />
            <div>
              <CardTitle>Employment Information</CardTitle>
              <CardDescription>View your employment details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Department</Label>
              <p className="text-sm text-muted-foreground">{employee.department?.name || 'Not assigned'}</p>
            </div>
            <div>
              <Label>Position</Label>
              <p className="text-sm text-muted-foreground">{employee.position?.title || 'Not assigned'}</p>
            </div>
            <div>
              <Label>Branch</Label>
              <p className="text-sm text-muted-foreground">
                {employee.branch?.name
                  ? `${employee.branch.name} (${employee.branch.category})`
                  : 'Not assigned'}
              </p>
            </div>
            <div>
              <Label>Employment Status</Label>
              <p className="text-sm text-muted-foreground">{employee.employment_status || 'Not provided'}</p>
            </div>
            <div>
              <Label>Employee Status</Label>
              <p className="text-sm text-muted-foreground">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${employee.status === 'active'
                    ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                    : employee.status === 'on_leave'
                      ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                      : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                  }`}>
                  {employee.status || 'Not provided'}
                </span>
              </p>
            </div>
            <div>
              <Label>Hire Date</Label>
              <p className="text-sm text-muted-foreground">{formatDate(employee.hire_date)}</p>
            </div>
            <div>
              <Label>Salary</Label>
              <p className="text-sm text-muted-foreground">{formatSalary(employee.salary)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tax & Benefits Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Shield className="h-6 w-6 text-muted-foreground" />
            <div>
              <CardTitle>Tax & Benefits Information</CardTitle>
              <CardDescription>View your tax and benefit details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>KRA PIN</Label>
              <p className="text-sm text-muted-foreground">{employee.kra_pin || 'Not provided'}</p>
            </div>
            <div>
              <Label>NSSF Number</Label>
              <p className="text-sm text-muted-foreground">{employee.nssf_no || 'Not provided'}</p>
            </div>
            <div>
              <Label>SHIF Number</Label>
              <p className="text-sm text-muted-foreground">{employee.shif_no || 'Not provided'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bank Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <Banknote className="h-6 w-6 text-muted-foreground" />
            <div>
              <CardTitle>Bank Information</CardTitle>
              <CardDescription>View your bank account details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Bank Name</Label>
              <p className="text-sm text-muted-foreground">{employee.bank_name || 'Not provided'}</p>
            </div>
            <div>
              <Label>Bank Branch</Label>
              <p className="text-sm text-muted-foreground">{employee.bank_branch || 'Not provided'}</p>
            </div>
            <div className="md:col-span-2">
              <Label>Account Number</Label>
              <p className="text-sm text-muted-foreground">{employee.bank_account_number || 'Not provided'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Emergency Contact Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <LifeBuoy className="h-6 w-6 text-muted-foreground" />
            <div>
              <CardTitle>Emergency Contact</CardTitle>
              <CardDescription>View your emergency contact information</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Emergency Contact Name</Label>
              <p className="text-sm text-muted-foreground">{employee.emergency_contact_name || 'Not provided'}</p>
            </div>
            <div>
              <Label>Emergency Contact Phone</Label>
              <p className="text-sm text-muted-foreground">{employee.emergency_contact_phone || 'Not provided'}</p>
            </div>
            <div>
              <Label>Relationship</Label>
              <p className="text-sm text-muted-foreground">{employee.emergency_contact_relationship || 'Not provided'}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Additional Information Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <BadgeInfo className="h-6 w-6 text-muted-foreground" />
            <div>
              <CardTitle>Additional Information</CardTitle>
              <CardDescription>View other relevant details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Last Updated</Label>
              <p className="text-sm text-muted-foreground">{formatDate(new Date().toISOString())}</p>
            </div>
            <div>
              <Label>Profile Completion</Label>
              <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                <div
                  className="bg-blue-600 h-2.5 rounded-full"
                  style={{ width: `${employee.bank_account_number && employee.national_id ? '100%' : '75%'}` }}
                ></div>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {employee.bank_account_number && employee.national_id ? 'Complete' : 'Partial'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}