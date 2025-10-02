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
import { Checkbox } from "@/components/ui/checkbox";
import {
  FileText,
  Download,
  Users,
  Filter,
  BookOpen,
  ListChecks,
  BarChart2,
} from "lucide-react";
import { format } from "date-fns";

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
  created_at: string;
  updated_at: string;
  date_of_birth?: string;
  id_number?: string;
  nationality?: string;
};

type FilterOptions = {
  department: string;
  employment_status: string;
  search: string;
  hire_date_from: string;
  hire_date_to: string;
};

export default function EmployeeReports() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [departments, setDepartments] = useState<string[]>([]);
  const [filters, setFilters] = useState<FilterOptions>({
    department: "",
    employment_status: "",
    search: "",
    hire_date_from: "",
    hire_date_to: "",
  });

  // Fetch employees data
  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .schema("recruitment")
        .from("employees")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setEmployees(data || []);
      setFilteredEmployees(data || []);

      // Extract unique departments
      const uniqueDepartments = [
        ...new Set(data?.map((emp) => emp.department) || []),
      ];
      setDepartments(uniqueDepartments);
    } catch (error) {
      console.error("Error fetching employees:", error);
      toast.error("Failed to load employee data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Apply filters
  useEffect(() => {
    let filtered = employees.filter((employee) => {
      const matchesDepartment =
        !filters.department ||
        filters.department === "all" ||
        employee.department === filters.department;
      const matchesStatus =
        !filters.employment_status ||
        employee.employment_status === filters.employment_status;
      const matchesSearch =
        !filters.search ||
        employee.full_name
          .toLowerCase()
          .includes(filters.search.toLowerCase()) ||
        employee.email.toLowerCase().includes(filters.search.toLowerCase()) ||
        employee.employee_id
          .toLowerCase()
          .includes(filters.search.toLowerCase());

      const matchesHireDateFrom =
        !filters.hire_date_from ||
        new Date(employee.hire_date) >= new Date(filters.hire_date_from);
      const matchesHireDateTo =
        !filters.hire_date_to ||
        new Date(employee.hire_date) <= new Date(filters.hire_date_to);

      return (
        matchesDepartment &&
        matchesStatus &&
        matchesSearch &&
        matchesHireDateFrom &&
        matchesHireDateTo
      );
    });

    setFilteredEmployees(filtered);
  }, [employees, filters]);

  // Handle employee selection
  const toggleEmployeeSelection = (employeeId: string) => {
    setSelectedEmployees((prev) =>
      prev.includes(employeeId)
        ? prev.filter((id) => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  const selectAllFiltered = () => {
    const allFilteredIds = filteredEmployees.map((emp) => emp.id);
    setSelectedEmployees(allFilteredIds);
  };

  const clearSelection = () => {
    setSelectedEmployees([]);
  };

  // Generate HTML report
  const generateHTMLReport = () => {
    const selectedEmployeeData = employees.filter((emp) =>
      selectedEmployees.includes(emp.id)
    );

    if (selectedEmployeeData.length === 0) {
      toast.error("Please select at least one employee");
      return;
    }

    const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Staff Induction Records and New Hire Integration Summary</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f8fafc;
            padding: 20px;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
            border-radius: 12px;
            overflow: hidden;
        }
        
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }
        
        .header h1 {
            font-size: 2.5rem;
            margin-bottom: 10px;
            font-weight: 700;
        }
        
        .header p {
            font-size: 1.1rem;
            opacity: 0.9;
            max-width: 800px;
            margin: 0 auto;
        }
        
        .report-meta {
            background: #f1f5f9;
            padding: 20px 40px;
            border-bottom: 1px solid #e2e8f0;
        }
        
        .meta-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
        }
        
        .meta-item {
            text-align: center;
        }
        
        .meta-label {
            font-size: 0.875rem;
            color: #64748b;
            margin-bottom: 5px;
        }
        
        .meta-value {
            font-size: 1.25rem;
            font-weight: 600;
            color: #1e293b;
        }
        
        .employees-section {
            padding: 40px;
        }
        
        .employee-card {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 30px;
            margin-bottom: 30px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
            transition: transform 0.2s ease;
        }
        
        .employee-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 25px;
            padding-bottom: 15px;
            border-bottom: 2px solid #f1f5f9;
        }
        
        .employee-name {
            font-size: 1.5rem;
            font-weight: 700;
            color: #1e293b;
        }
        
        .employee-id {
            font-size: 0.875rem;
            color: #64748b;
            background: #f1f5f9;
            padding: 4px 12px;
            border-radius: 20px;
        }
        
        .status-badge {
            padding: 6px 16px;
            border-radius: 20px;
            font-size: 0.875rem;
            font-weight: 600;
            text-transform: capitalize;
        }
        
        .status-active { background: #dcfce7; color: #166534; }
        .status-inactive { background: #fef3c7; color: #92400e; }
        .status-terminated { background: #fee2e2; color: #991b1b; }
        .status-on_leave { background: #dbeafe; color: #1e40af; }
        
        .employee-details {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
        }
        
        .detail-section {
            background: #f8fafc;
            padding: 20px;
            border-radius: 8px;
        }
        
        .section-title {
            font-size: 1.125rem;
            font-weight: 600;
            color: #374151;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .detail-row {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 10px;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        
        .detail-row:last-child {
            border-bottom: none;
            margin-bottom: 0;
        }
        
        .detail-label {
            font-weight: 500;
            color: #6b7280;
            min-width: 120px;
        }
        
        .detail-value {
            color: #111827;
            text-align: right;
            word-break: break-word;
        }
        
        .footer {
            background: #f1f5f9;
            padding: 30px 40px;
            text-align: center;
            color: #64748b;
            border-top: 1px solid #e2e8f0;
        }
        
        @media print {
            body { background: white; padding: 0; }
            .container { box-shadow: none; }
            .employee-card { break-inside: avoid; }
        }
        
        @media (max-width: 768px) {
            .header { padding: 20px; }
            .header h1 { font-size: 2rem; }
            .employees-section { padding: 20px; }
            .employee-card { padding: 20px; }
            .employee-header { flex-direction: column; align-items: flex-start; gap: 10px; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Staff Induction Records</h1>
            <p>New Hire Integration Summary - Comprehensive documentation of employee onboarding journey and workplace integration</p>
        </div>
        
        <div class="report-meta">
            <div class="meta-grid">
                <div class="meta-item">
                    <div class="meta-label">Report Generated</div>
                    <div class="meta-value">${format(new Date(), "PPP")}</div>
                </div>
                <div class="meta-item">
                    <div class="meta-label">Total Employees</div>
                    <div class="meta-value">${selectedEmployeeData.length}</div>
                </div>
                <div class="meta-item">
                    <div class="meta-label">Departments</div>
                    <div class="meta-value">${[...new Set(selectedEmployeeData.map((emp) => emp.department))].length}</div>
                </div>
                <div class="meta-item">
                    <div class="meta-label">Report Time</div>
                    <div class="meta-value">${format(new Date(), "p")}</div>
                </div>
            </div>
        </div>
        
        <div class="employees-section">
            ${selectedEmployeeData
              .map(
                (employee) => `
                <div class="employee-card">
                    <div class="employee-header">
                        <div>
                            <div class="employee-name">${employee.full_name}</div>
                            <div class="employee-id">ID: ${employee.employee_id}</div>
                        </div>
                        <div class="status-badge status-${employee.employment_status}">${employee.employment_status.replace("_", " ")}</div>
                    </div>
                    
                    <div class="employee-details">
                        <div class="detail-section">
                            <div class="section-title">👤 Personal Information</div>
                            <div class="detail-row">
                                <span class="detail-label">Full Name:</span>
                                <span class="detail-value">${employee.full_name}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Email:</span>
                                <span class="detail-value">${employee.email}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Phone:</span>
                                <span class="detail-value">${employee.phone || "Not provided"}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Date of Birth:</span>
                                <span class="detail-value">${employee.date_of_birth ? format(new Date(employee.date_of_birth), "PPP") : "Not provided"}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">ID Number:</span>
                                <span class="detail-value">${employee.id_number || "Not provided"}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Nationality:</span>
                                <span class="detail-value">${employee.nationality || "Not provided"}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Address:</span>
                                <span class="detail-value">${employee.address || "Not provided"}</span>
                            </div>
                        </div>
                        
                        <div class="detail-section">
                            <div class="section-title">💼 Employment Details</div>
                            <div class="detail-row">
                                <span class="detail-label">Job Title:</span>
                                <span class="detail-value">${employee.job_title}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Department:</span>
                                <span class="detail-value">${employee.department}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Hire Date:</span>
                                <span class="detail-value">${format(new Date(employee.hire_date), "PPP")}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Employment Status:</span>
                                <span class="detail-value">${employee.employment_status.replace("_", " ")}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Salary:</span>
                                <span class="detail-value">${employee.salary ? `Ksh ${employee.salary.toLocaleString()}` : "Not disclosed"}</span>
                            </div>
                        </div>
                        
                        <div class="detail-section">
                            <div class="section-title">🚨 Emergency Contact</div>
                            <div class="detail-row">
                                <span class="detail-label">Contact Name:</span>
                                <span class="detail-value">${employee.emergency_contact_name || "Not provided"}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Contact Phone:</span>
                                <span class="detail-value">${employee.emergency_contact_phone || "Not provided"}</span>
                            </div>
                        </div>
                        
                        <div class="detail-section">
                            <div class="section-title">📅 Record Information</div>
                            <div class="detail-row">
                                <span class="detail-label">Record Created:</span>
                                <span class="detail-value">${format(new Date(employee.created_at), "PPp")}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Last Updated:</span>
                                <span class="detail-value">${format(new Date(employee.updated_at), "PPp")}</span>
                            </div>
                            <div class="detail-row">
                                <span class="detail-label">Onboarding ID:</span>
                                <span class="detail-value">${employee.onboarding_id}</span>
                            </div>
                        </div>
                    </div>
                </div>
            `
              )
              .join("")}
        </div>
        
        <div class="footer">
            <p><strong>Staff Induction Records and New Hire Integration Summary</strong></p>
            <p>This document serves as comprehensive documentation of employee onboarding journey and workplace integration. Generated on ${format(new Date(), "PPP")} at ${format(new Date(), "p")}.</p>
            <br>
            <p style="font-size: 0.875rem; opacity: 0.8;">
                The Staff Induction Records ensure standardized information delivery about organizational values, mission, policies, and procedures. 
                The New Hire Integration Summary provides insights into employee adjustment and early-stage performance within their initial period.
                Together, these tools promote smooth transitions, track progress, ensure compliance, and foster belonging among new hires.
            </p>
        </div>
    </div>
</body>
</html>`;

    // Create and download the HTML file
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `staff-induction-report-${format(new Date(), "yyyy-MM-dd")}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success("Report generated and downloaded successfully!");
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "active":
        return "default";
      case "inactive":
        return "secondary";
      case "terminated":
        return "destructive";
      case "on_leave":
        return "outline";
      default:
        return "outline";
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="h-4 bg-muted rounded w-2/3"></div>
          <div className="h-64 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Employee Reports</h1>
        <p className="text-muted-foreground">
          Generate comprehensive staff induction records and integration
          summaries
        </p>
      </div>

      <AdminProtection>
        {/* Report Summary Card */}

        <Card className="bg-gradient-to-br from-primary to-primary/90 text-primary-foreground rounded-xl shadow-lg overflow-hidden">
          <CardHeader className="pb-0">
            <CardTitle className="flex items-center gap-3 text-2xl font-bold text-amber-400">
              <FileText className="h-6 w-6" />
              Staff Induction Records and New Hire Integration Summary
            </CardTitle>
          </CardHeader>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6">
            {/* Section 1: Purpose */}
            <div className="bg-white/10 p-5 rounded-lg backdrop-blur-sm border border-white/20">
              <h3 className="text-lg font-semibold mb-3 text-amber-300 flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Purpose
              </h3>
              <p className="text-primary-foreground/90">
                The Staff Induction Records and New Hire Integration Summary
                serves as a comprehensive documentation tool that captures and
                monitors the onboarding journey of every new employee within an
                organization.
              </p>
            </div>

            {/* Section 2: Components */}
            <div className="bg-white/10 p-5 rounded-lg backdrop-blur-sm border border-white/20">
              <h3 className="text-lg font-semibold mb-3 text-amber-300 flex items-center gap-2">
                <ListChecks className="h-5 w-5" />
                Key Components
              </h3>
              <ul className="text-primary-foreground/90 space-y-2 list-disc pl-5">
                <li>Standardized information about values and policies</li>
                <li>Induction session attendance</li>
                <li>Induction logs and mentor assignments</li>
                <li>Early-stage evaluation milestones</li>
                <li>Record keeping and background checks</li>
              </ul>
            </div>

            {/* Section 3: Benefits */}
            <div className="bg-white/10 p-5 rounded-lg backdrop-blur-sm border border-white/20">
              <h3 className="text-lg font-semibold mb-3 text-amber-300 flex items-center gap-2">
                <BarChart2 className="h-5 w-5" />
                Organizational Benefits
              </h3>
              <p className="text-primary-foreground/90">
                Promotes smooth transitions, ensures compliance, fosters
                belonging, and builds foundations for engagement and retention.
                Transforms onboarding from a checklist to a strategic,
                people-centered process.
              </p>
            </div>
          </div>

          <CardFooter className="text-sm text-primary-foreground/80 italic pt-0">
            Step Up your onboarding game with our Staff Induction Records and
            New Hire Integration Summary.: Last updated:{" "}
            {new Date().toLocaleDateString()}
          </CardFooter>
        </Card>
      </AdminProtection>

      {/* Filters Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filter Employees
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="space-y-2">
              <Label>Search</Label>
              <Input
                placeholder="Name, email, or ID..."
                value={filters.search}
                onChange={(e) =>
                  setFilters({ ...filters, search: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Select
                value={filters.department}
                onValueChange={(value) =>
                  setFilters({ ...filters, department: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept} value={dept}>
                      {dept}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Employment Status</Label>
              <Select
                value={filters.employment_status}
                onValueChange={(value) =>
                  setFilters({ ...filters, employment_status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                  <SelectItem value="terminated">Terminated</SelectItem>
                  <SelectItem value="on_leave">On Leave</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Hire Date From</Label>
              <Input
                type="date"
                value={filters.hire_date_from}
                onChange={(e) =>
                  setFilters({ ...filters, hire_date_from: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label>Hire Date To</Label>
              <Input
                type="date"
                value={filters.hire_date_to}
                onChange={(e) =>
                  setFilters({ ...filters, hire_date_to: e.target.value })
                }
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selection Actions */}
      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              <span className="text-sm text-muted-foreground">
                {selectedEmployees.length} of {filteredEmployees.length}{" "}
                employees selected
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={selectAllFiltered}>
                Select All Filtered
              </Button>
              <Button variant="outline" size="sm" onClick={clearSelection}>
                Clear Selection
              </Button>
            </div>
          </div>
          <Button
            onClick={generateHTMLReport}
            disabled={selectedEmployees.length === 0}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Generate Report
          </Button>
        </CardContent>
      </Card>

      {/* Employees Table */}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={
                    filteredEmployees.length > 0 &&
                    selectedEmployees.length === filteredEmployees.length
                  }
                  onCheckedChange={(checked) => {
                    if (checked) {
                      selectAllFiltered();
                    } else {
                      clearSelection();
                    }
                  }}
                />
              </TableHead>
              <TableHead>Employee</TableHead>
              <TableHead>Job Title</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Hire Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Salary</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredEmployees.map((employee) => (
              <TableRow key={employee.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedEmployees.includes(employee.id)}
                    onCheckedChange={() => toggleEmployeeSelection(employee.id)}
                  />
                </TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{employee.full_name}</div>
                    <div className="text-sm text-muted-foreground">
                      {employee.email}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      ID: {employee.employee_id}
                    </div>
                  </div>
                </TableCell>
                <TableCell>{employee.job_title}</TableCell>
                <TableCell>{employee.department}</TableCell>
                <TableCell>
                  {format(new Date(employee.hire_date), "MMM dd, yyyy")}
                </TableCell>
                <TableCell>
                  <Badge variant={getStatusVariant(employee.employment_status)}>
                    {employee.employment_status.replace("_", " ")}
                  </Badge>
                </TableCell>
                <TableCell>
                  {employee.salary
                    ? `Ksh ${employee.salary.toLocaleString()}`
                    : "Not disclosed"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredEmployees.length === 0 && (
          <div className="text-center py-8">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-lg font-medium mb-2">No employees found</p>
            <p className="text-muted-foreground">
              Try adjusting your filters or search terms
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}
