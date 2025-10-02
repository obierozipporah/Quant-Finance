'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/utils/supabase/client';

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  position: { title: string } | null;
}

interface Department {
  id: string;
  name: string;
  description: string | null;
  managers: Employee[];
  members: Employee[];
}

interface Branch {
  id: string;
  name: string;
  description: string | null;
  location: string;
  manager: Employee | null;
  departments: Department[];
}

export default function OrganizationalStructure() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openBranches, setOpenBranches] = useState<string[]>([]);
  const [openDepartments, setOpenDepartments] = useState<string[]>([]);

  // Aesthetic color palette for branches and departments (updated for dark mode)
  const branchColors = [
    'bg-blue-100 dark:bg-blue-900 border-blue-300 dark:border-blue-700 hover:bg-blue-200 dark:hover:bg-blue-800',
    'bg-green-100 dark:bg-green-900 border-green-300 dark:border-green-700 hover:bg-green-200 dark:hover:bg-green-800',
    'bg-purple-100 dark:bg-purple-900 border-purple-300 dark:border-purple-700 hover:bg-purple-200 dark:hover:bg-purple-800',
    'bg-pink-100 dark:bg-pink-900 border-pink-300 dark:border-pink-700 hover:bg-pink-200 dark:hover:bg-pink-800',
    'bg-indigo-100 dark:bg-indigo-900 border-indigo-300 dark:border-indigo-700 hover:bg-indigo-200 dark:hover:bg-indigo-800',
  ];
  const departmentColors = [
    'bg-blue-50 dark:bg-blue-800 border-blue-200 dark:border-blue-600 hover:bg-blue-100 dark:hover:bg-blue-700',
    'bg-green-50 dark:bg-green-800 border-green-200 dark:border-green-600 hover:bg-green-100 dark:hover:bg-green-700',
    'bg-purple-50 dark:bg-purple-800 border-purple-200 dark:border-purple-600 hover:bg-purple-100 dark:hover:bg-purple-700',
    'bg-pink-50 dark:bg-pink-800 border-pink-200 dark:border-pink-600 hover:bg-pink-100 dark:hover:bg-pink-700',
    'bg-indigo-50 dark:bg-indigo-800 border-indigo-200 dark:border-indigo-600 hover:bg-indigo-100 dark:hover:bg-indigo-700',
  ];

  useEffect(() => {
    async function fetchOrganizationalData() {
      try {
        setLoading(true);

        // Fetch branches with their departments and employees
        const { data: branchesData, error: branchesError } = await supabase
          .from('branches')
          .select(`
            id,
            name,
            description,
            location,
            manager_id,
            employees:employees!branches_manager_id_fkey (
              id,
              first_name,
              last_name,
              email,
              positions (title)
            ),
            branch_employees (
              employees (
                id,
                first_name,
                last_name,
                email,
                positions (title),
                department_members (
                  department_id,
                  departments (
                    id,
                    name,
                    description,
                    department_managers (
                      employees (
                        id,
                        first_name,
                        last_name,
                        email,
                        positions (title)
                      )
                    ),
                    department_members (
                      employees (
                        id,
                        first_name,
                        last_name,
                        email,
                        positions (title)
                      )
                    )
                  )
                )
              )
            )
          `)
          .eq('is_active', true);

        if (branchesError) throw branchesError;

        const formattedBranches: Branch[] = branchesData.map((branch: any) => {
          // Group employees by department
          const departmentMap = new Map<string, Department>();
          
          branch.branch_employees.forEach((be: any) => {
            const employee = be.employees;
            const departmentMember = employee.department_members[0];
            if (departmentMember?.departments) {
              const dept = departmentMember.departments;
              const deptId = dept.id;

              if (!departmentMap.has(deptId)) {
                departmentMap.set(deptId, {
                  id: dept.id,
                  name: dept.name,
                  description: dept.description,
                  managers: dept.department_managers.map((dm: any) => ({
                    id: dm.employees.id,
                    first_name: dm.employees.first_name,
                    last_name: dm.employees.last_name,
                    email: dm.employees.email,
                    position: dm.employees.positions ? { title: dm.employees.positions.title } : null,
                  })),
                  members: [],
                });
              }

              // Add employee to department members (exclude managers)
              if (!dept.department_managers.some((dm: any) => dm.employees.id === employee.id)) {
                departmentMap.get(deptId)!.members.push({
                  id: employee.id,
                  first_name: employee.first_name,
                  last_name: employee.last_name,
                  email: employee.email,
                  position: employee.positions ? { title: employee.positions.title } : null,
                });
              }
            }
          });

          return {
            id: branch.id,
            name: branch.name,
            description: branch.description,
            location: branch.location,
            manager: branch.employees
              ? {
                  id: branch.employees.id,
                  first_name: branch.employees.first_name,
                  last_name: branch.employees.last_name,
                  email: branch.employees.email,
                  position: branch.employees.positions ? { title: branch.employees.positions.title } : null,
                }
              : null,
            departments: Array.from(departmentMap.values()),
          };
        });

        setBranches(formattedBranches);
      } catch (err: any) {
        setError(err.message || 'An error occurred while fetching data');
      } finally {
        setLoading(false);
      }
    }

    fetchOrganizationalData();
  }, []);

  const toggleBranch = (branchId: string) => {
    setOpenBranches((prev) =>
      prev.includes(branchId)
        ? prev.filter((id) => id !== branchId)
        : [...prev, branchId]
    );
  };

  const toggleDepartment = (deptId: string) => {
    setOpenDepartments((prev) =>
      prev.includes(deptId)
        ? prev.filter((id) => id !== deptId)
        : [...prev, deptId]
    );
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen">Loading...</div>;
  }

  if (error) {
    return <div className="flex justify-center items-center h-screen text-red-500 dark:text-red-400">{error}</div>;
  }

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8 text-gray-800 dark:text-gray-200">Organizational Structure</h1>
      
      {branches.length === 0 ? (
        <p className="text-gray-500 dark:text-gray-400">No branches found.</p>
      ) : (
        <div className="space-y-6">
          {branches.map((branch, index) => (
            <Card
              key={branch.id}
              className={`border-2 shadow-lg transition-all duration-300 ${branchColors[index % branchColors.length]}`}
            >
              <Collapsible
                open={openBranches.includes(branch.id)}
                onOpenChange={() => toggleBranch(branch.id)}
              >
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-2xl font-semibold text-gray-800 dark:text-gray-200">{branch.name}</CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{branch.location}</p>
                    {branch.description && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{branch.description}</p>
                    )}
                    {branch.manager && (
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">
                        Manager: {branch.manager.first_name} {branch.manager.last_name} ({branch.manager.email})
                      </p>
                    )}
                  </div>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm">
                      {openBranches.includes(branch.id) ? (
                        <ChevronDown className="h-5 w-5" />
                      ) : (
                        <ChevronRight className="h-5 w-5" />
                      )}
                    </Button>
                  </CollapsibleTrigger>
                </CardHeader>
                <CollapsibleContent>
                  <CardContent className="space-y-4">
                    {branch.departments.length === 0 ? (
                      <p className="text-gray-500 dark:text-gray-400">No departments in this branch.</p>
                    ) : (
                      branch.departments.map((department, deptIndex) => (
                        <Card
                          key={department.id}
                          className={`border-2 shadow-md ${departmentColors[deptIndex % departmentColors.length]}`}
                        >
                          <Collapsible
                            open={openDepartments.includes(department.id)}
                            onOpenChange={() => toggleDepartment(department.id)}
                          >
                            <CardHeader>
                              <CollapsibleTrigger asChild>
                                <div className="flex items-center justify-between cursor-pointer">
                                  <CardTitle className="text-lg text-gray-800 dark:text-gray-200">{department.name}</CardTitle>
                                  <Button variant="ghost" size="sm">
                                    {openDepartments.includes(department.id) ? (
                                      <ChevronDown className="h-4 w-4" />
                                    ) : (
                                      <ChevronRight className="h-4 w-4" />
                                    )}
                                  </Button>
                                </div>
                              </CollapsibleTrigger>
                              {department.description && (
                                <p className="text-sm text-gray-500 dark:text-gray-400">{department.description}</p>
                              )}
                            </CardHeader>
                            <CollapsibleContent>
                              <CardContent>
                                {department.managers.length > 0 && (
                                  <div className="mb-4">
                                    <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300">Managers</h3>
                                    <ul className="list-disc pl-5 text-sm text-gray-600 dark:text-gray-300">
                                      {department.managers.map((manager) => (
                                        <li key={manager.id}>
                                          {manager.first_name} {manager.last_name} -{' '}
                                          {manager.position?.title || 'No position'} ({manager.email})
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {department.members.length > 0 && (
                                  <div>
                                    <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300">Team Members</h3>
                                    <ul className="list-disc pl-5 text-sm text-gray-600 dark:text-gray-300">
                                      {department.members.map((member) => (
                                        <li key={member.id}>
                                          {member.first_name} {member.last_name} -{' '}
                                          {member.position?.title || 'No position'} ({member.email})
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </CardContent>
                            </CollapsibleContent>
                          </Collapsible>
                        </Card>
                      ))
                    )}
                  </CardContent>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}