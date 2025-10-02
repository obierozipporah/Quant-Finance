"use client";
import AdminProtection from '@/prot/prot'
import { useState, useEffect } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { supabase } from "@/utils/supabase/client";
import { DateRange } from "react-day-picker";
import { format, subDays } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  FileText,
  Download,
  Printer,
  TrendingUp,
  Users,
  Clock,
  DollarSign,
  CalendarIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Department, Employee } from "@/utils/ts-types";
import { useTheme } from "next-themes";

type ReportType =
  | "attendance"
  | "payroll"
  | "performance"
  | "leave"
  | "training"
  | "departments"
  | "employees";

export default function Reports() {
  const { theme } = useTheme();
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState<ReportType>("attendance");
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: subDays(new Date(), 30),
    to: new Date(),
  });
  const [departmentId, setDepartmentId] = useState<string>("all");
  const [employeeId, setEmployeeId] = useState<string>("all");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [reportData, setReportData] = useState<any[] | null>(null);
  const [generatedHtml, setGeneratedHtml] = useState<string>("");
  const [customHeading, setCustomHeading] = useState<string>("");

  // Theme-aware chart colors
  const chartColors = {
    dark: {
      primary: "#3b82f6",
      secondary: "#8b5cf6",
      accent: "#10b981",
      muted: "#64748b",
      background: "#1e293b",
      text: "#f8fafc",
      grid: "#334155",
    },
    light: {
      primary: "#3b82f6",
      secondary: "#8b5cf6",
      accent: "#10b981",
      muted: "#94a3b8",
      background: "#ffffff",
      text: "#1e293b",
      grid: "#e2e8f0",
    },
  };

  const currentColors = theme === "dark" ? chartColors.dark : chartColors.light;

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const [deptResponse, empResponse] = await Promise.all([
          supabase.from("departments").select("*").order("name"),
          supabase.from("employees").select(`
            id, first_name, last_name, email, phone, address, 
            hire_date, employment_status, salary, photo_url,
            emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
            status, national_id, gender, date_of_birth, kra_pin, nssf_no, shif_no,
            departments!employees_department_id_fkey(name),
            positions(title)
          `),
        ]);

        if (deptResponse.error) throw deptResponse.error;
        if (empResponse.error) throw empResponse.error;
        if (!deptResponse.data || !empResponse.data) throw new Error("Failed to fetch initial data");

        const employeeData: Employee[] = empResponse.data.map((emp: any) => ({
          id: emp.id,
          user_id: emp.user_id ?? null,
          first_name: emp.first_name,
          last_name: emp.last_name,
          email: emp.email,
          phone: emp.phone ?? null,
          address: emp.address ?? null,
          department_id: emp.department_id ?? null,
          position_id: emp.position_id ?? null,
          hire_date: emp.hire_date,
          employment_status: emp.employment_status ?? null,
          salary: emp.salary ?? null,
          photo_url: emp.photo_url ?? null,
          emergency_contact_name: emp.emergency_contact_name ?? null,
          emergency_contact_phone: emp.emergency_contact_phone ?? null,
          emergency_contact_relationship: emp.emergency_contact_relationship ?? null,
          status: emp.status ?? null,
          created_at: emp.created_at ?? null,
          updated_at: emp.updated_at ?? null,
          national_id: emp.national_id ?? null,
          gender: emp.gender ?? null,
          date_of_birth: emp.date_of_birth ?? null,
          kra_pin: emp.kra_pin ?? null,
          nssf_no: emp.nssf_no ?? null,
          shif_no: emp.shif_no ?? null,
        }));

        setDepartments(deptResponse.data || []);
        setEmployees(employeeData || []);
      } catch (error) {
        console.error("Error fetching initial data:", error);
        toast.error("Failed to fetch initial data");
      }
    };

    fetchInitialData();
  }, []);

  const generateReport = async () => {
    if (!dateRange?.from || !dateRange?.to) {
      toast.error("Please select a date range");
      return;
    }

    setLoading(true);
    toast.info("Generating comprehensive report...");

    try {
      let data;
      switch (reportType) {
        case "attendance":
          data = await fetchAttendanceData();
          break;
        case "payroll":
          data = await fetchPayrollData();
          break;
        case "performance":
          data = await fetchPerformanceData();
          break;
        case "leave":
          data = await fetchLeaveData();
          break;
        case "training":
          data = await fetchTrainingData();
          break;
        case "departments":
          data = await fetchDepartmentsData();
          break;
        case "employees":
          data = await fetchEmployeesData();
          break;
        default:
          throw new Error("Invalid report type");
      }

      setReportData(data);
      const html = generateHtmlReport(data);
      setGeneratedHtml(html);
      toast.success("Report generated successfully");
    } catch (error) {
      console.error("Error generating report:", error);
      toast.error("Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceData = async () => {
    let query = supabase
      .from("attendance")
      .select(
        `*, 
        employees!inner(id, first_name, last_name, departments!employees_department_id_fkey(name))`
      )
      .gte("date", dateRange?.from?.toISOString())
      .lte("date", dateRange?.to?.toISOString());

    if (departmentId !== "all") {
      query = query.eq("employees.department_id", departmentId);
    }

    if (employeeId !== "all") {
      query = query.eq("employee_id", employeeId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  };

  const fetchPayrollData = async () => {
    let query = supabase
      .from("payroll")
      .select(
        `*, 
        employees!inner(id, first_name, last_name, departments!employees_department_id_fkey(name)),
        payroll_deductions(*)`
      )
      .gte("created_at", dateRange?.from?.toISOString())
      .lte("created_at", dateRange?.to?.toISOString());

    if (departmentId !== "all") {
      query = query.eq("employees.department_id", departmentId);
    }

    if (employeeId !== "all") {
      query = query.eq("employee_id", employeeId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  };

  const fetchPerformanceData = async () => {
    let query = supabase
      .from("performance_reviews")
      .select(
        `*, 
        employees!performance_reviews_employee_id_fkey!inner(id, first_name, last_name, departments!employees_department_id_fkey(name)),
        reviewer:employees!performance_reviews_reviewer_id_fkey(first_name, last_name)`
      )
      .gte("created_at", dateRange?.from?.toISOString())
      .lte("created_at", dateRange?.to?.toISOString());

    if (departmentId !== "all") {
      query = query.eq("employees.department_id", departmentId);
    }

    if (employeeId !== "all") {
      query = query.eq("employee_id", employeeId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  };

  const fetchLeaveData = async () => {
    let query = supabase
      .from("leave_requests")
      .select(
        `*, 
        employees!leave_requests_employee_id_fkey(id, first_name, last_name, departments!employees_department_id_fkey(name)),
        leave_types(name, is_paid),
        reviewer:employees!leave_requests_reviewed_by_fkey(first_name, last_name)`
      )
      .gte("created_at", dateRange?.from?.toISOString())
      .lte("created_at", dateRange?.to?.toISOString());

    if (departmentId !== "all") {
      query = query.eq("employees.department_id", departmentId);
    }

    if (employeeId !== "all") {
      query = query.eq("employee_id", employeeId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  };

  const fetchTrainingData = async () => {
    let query = supabase
      .from("training_participants")
      .select(
        `*, 
        employees!inner(id, first_name, last_name, departments!employees_department_id_fkey(name)),
        training_programs(title, description, start_date, end_date, trainer, location, status)`
      )
      .gte("created_at", dateRange?.from?.toISOString())
      .lte("created_at", dateRange?.to?.toISOString());

    if (departmentId !== "all") {
      query = query.eq("employees.department_id", departmentId);
    }

    if (employeeId !== "all") {
      query = query.eq("employee_id", employeeId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  };

  const fetchDepartmentsData = async () => {
    const { data, error } = await supabase.from("departments").select(`
        *, 
        employees!employees_department_id_fkey(id, first_name, last_name, email, salary, hire_date, status, positions(title))
      `);

    if (error) throw error;
    return data;
  };

  const fetchEmployeesData = async () => {
    let query = supabase.from("employees").select(`
      *,
      departments!employees_department_id_fkey(name),
      positions(title)
    `);

    if (departmentId !== "all") {
      query = query.eq("department_id", departmentId);
    }

    if (employeeId !== "all") {
      query = query.eq("id", employeeId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  };

  const generateHtmlReport = (data: any) => {
    const formattedDateRange = `${format(dateRange?.from || new Date(), "PPP")} - ${format(dateRange?.to || new Date(), "PPP")}`;
    const departmentName =
      departmentId === "all"
        ? "All Departments"
        : departments.find((d) => d.id === departmentId)?.name ||
        "Unknown Department";

    let reportContent = "";
    let reportStats = "";

    switch (reportType) {
      case "attendance":
        const attendanceStats = generateAttendanceStats(data);
        reportStats = attendanceStats.summary;
        reportContent = attendanceStats.content;
        break;
      case "payroll":
        const payrollStats = generatePayrollStats(data);
        reportStats = payrollStats.summary;
        reportContent = payrollStats.content;
        break;
      case "performance":
        const performanceStats = generatePerformanceStats(data);
        reportStats = performanceStats.summary;
        reportContent = performanceStats.content;
        break;
      case "leave":
        const leaveStats = generateLeaveStats(data);
        reportStats = leaveStats.summary;
        reportContent = leaveStats.content;
        break;
      case "training":
        const trainingStats = generateTrainingStats(data);
        reportStats = trainingStats.summary;
        reportContent = trainingStats.content;
        break;
      case "departments":
        const departmentStats = generateDepartmentStats(data);
        reportStats = departmentStats.summary;
        reportContent = departmentStats.content;
        break;
      case "employees":
        const employeeStats = generateEmployeeStats(data);
        reportStats = employeeStats.summary;
        reportContent = employeeStats.content;
        break;
      default:
        reportContent = "<p>No report generated</p>";
    }

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</title>
        <style>
          @page {
            size: auto;
            margin: 10mm;
          }
          * { 
            margin: 0; 
            padding: 0; 
            box-sizing: border-box; 
          }
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: #1f2937;
            background: white;
            padding: 20px;
          }
          .report-container { 
            max-width: 100%; 
            margin: 0 auto; 
            background: white;
          }
          .report-header { 
            text-align: center; 
            margin-bottom: 1.5rem; 
            padding: 1rem 0;
            background: linear-gradient(135deg, #3b82f6 0%, #1e40af 100%);
            color: white;
            border-radius: 8px;
          }
          .report-title { 
            font-size: 1.8rem; 
            font-weight: 700; 
            margin-bottom: 0.5rem;
          }
          .report-subtitle { 
            font-size: 1.1rem; 
            opacity: 0.9; 
            margin-bottom: 0.5rem; 
            font-weight: 300;
          }
          .report-date { 
            font-size: 0.9rem; 
            opacity: 0.8; 
            font-weight: 300;
          }
          .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-bottom: 1.5rem;
          }
          .stat-card {
            background: #f8fafc;
            padding: 1rem;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
          }
          .stat-value {
            font-size: 1.5rem;
            font-weight: 700;
            color: #3b82f6;
            margin-bottom: 0.25rem;
          }
          .stat-label {
            font-size: 0.85rem;
            color: #64748b;
            font-weight: 500;
          }
          .section { 
            margin-bottom: 1.5rem; 
            background: white;
            border-radius: 8px;
            overflow: hidden;
            page-break-inside: avoid;
          }
          .section-header {
            background: #f1f5f9;
            padding: 1rem;
            border-bottom: 1px solid #e2e8f0;
          }
          .section-title { 
            font-size: 1.2rem; 
            font-weight: 600; 
            color: #1e293b;
            margin: 0;
          }
          .section-content {
            padding: 1rem;
          }
          .table-responsive {
            width: 100%;
            overflow-x: auto;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.8rem;
          }
          th, td {
            padding: 0.5rem;
            border: 1px solid #e2e8f0;
            text-align: left;
          }
          th {
            background-color: #f1f5f9;
            font-weight: 600;
          }
          .chart-container { 
            width: 100%; 
            height: 300px; 
            margin: 1rem 0;
          }
          .status-badge {
            padding: 0.25rem 0.5rem;
            border-radius: 9999px;
            font-size: 0.7rem;
            font-weight: 600;
            display: inline-block;
          }
          .footer { 
            margin-top: 1.5rem; 
            text-align: center; 
            padding: 1rem;
            background: #f1f5f9;
            border-radius: 8px;
            color: #64748b;
            font-size: 0.8rem;
          }
          .company-logo {
            font-size: 1.2rem;
            font-weight: 700;
            color: #3b82f6;
            margin-bottom: 0.5rem;
          }
          @media print {
            body { 
              background: white; 
              padding: 0;
              font-size: 10pt;
            }
            .report-header {
              padding: 0.5rem 0;
            }
            .report-title {
              font-size: 1.5rem;
            }
            .stat-card {
              padding: 0.5rem;
            }
            .stat-value {
              font-size: 1.2rem;
            }
            table {
              font-size: 8pt;
            }
            th, td {
              padding: 0.3rem;
            }
            .chart-container {
              height: 250px;
            }
            .no-print {
              display: none !important;
            }
          }
        </style>
      </head>
      <body>
        <div class="report-container">
          <div class="report-header">
            <div class="company-logo">StepUp HRMS</div>
            <div class="report-title">${customHeading || reportType.charAt(0).toUpperCase() + reportType.slice(1) + " Report"}</div>
            <div class="report-subtitle">${departmentName}</div>
            <div class="report-date">${formattedDateRange}</div>
          </div>
          ${reportStats}
          ${reportContent}
          <div class="footer">
            <div class="company-logo">StepUp HRMS</div>
            <div>Generated on ${format(new Date(), "PPPpp")}</div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const generateAttendanceStats = (data: any[]) => {
    const stats = {
      total: data.length,
      present: data.filter((a) => a.status === "present").length,
      absent: data.filter((a) => a.status === "absent").length,
      late: data.filter((a) => a.status === "late").length,
      halfDay: data.filter((a) => a.status === "half_day").length,
      onLeave: data.filter((a) => a.status === "on_leave").length,
    };

    const summary = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats.total}</div>
          <div class="stat-label">Total Records</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.present}</div>
          <div class="stat-label">Present (${((stats.present / stats.total) * 100).toFixed(1)}%)</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.absent}</div>
          <div class="stat-label">Absent (${((stats.absent / stats.total) * 100).toFixed(1)}%)</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.late}</div>
          <div class="stat-label">Late (${((stats.late / stats.total) * 100).toFixed(1)}%)</div>
        </div>
      </div>
    `;

    const content = `
      <div class="section">
        <div class="section-header">
          <h2 class="section-title">Detailed Attendance Records</h2>
        </div>
        <div class="section-content">
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                ${data
        .map(
          (record) => `
                <tr>
                  <td><strong>${record.employees?.first_name} ${record.employees?.last_name}</strong></td>
                  <td>${record.employees?.departments?.name || "N/A"}</td>
                  <td>${format(new Date(record.date), "PPP")}</td>
                  <td><span class="status-badge status-${record.status}">${record.status.replace("_", " ")}</span></td>
                  <td>${record.check_in ? format(new Date(record.check_in), "pp") : "N/A"}</td>
                  <td>${record.check_out ? format(new Date(record.check_out), "pp") : "N/A"}</td>
                  <td>${record.reason || "N/A"}</td>
                </tr>
              `
        )
        .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    return { summary, content };
  };

  const generatePayrollStats = (data: any[]) => {
    const stats = {
      total: data.length,
      totalGross: data.reduce(
        (sum, p) => sum + (Number(p.gross_salary) || 0),
        0
      ),
      totalNet: data.reduce((sum, p) => sum + (Number(p.net_salary) || 0), 0),
      totalTax: data.reduce((sum, p) => sum + (Number(p.tax) || 0), 0),
      totalDeductions: data.reduce(
        (sum, p) => sum + (Number(p.deductions) || 0),
        0
      ),
    };

    const summary = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats.total}</div>
          <div class="stat-label">Payroll Records</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">KSH ${stats.totalGross.toLocaleString()}</div>
          <div class="stat-label">Total Gross Salary</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">KSH ${stats.totalNet.toLocaleString()}</div>
          <div class="stat-label">Total Net Salary</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">KSH ${stats.totalTax.toLocaleString()}</div>
          <div class="stat-label">Total Tax Deducted</div>
        </div>
      </div>
    `;

    const content = `
      <div class="section">
        <div class="section-header">
          <h2 class="section-title">Payroll Details</h2>
        </div>
        <div class="section-content">
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Pay Period</th>
                  <th>Basic Salary</th>
                  <th>Allowances</th>
                  <th>Benefits</th>
                  <th>Gross Salary</th>
                  <th>NSSF</th>
                  <th>SHIF</th>
                  <th>Housing Levy</th>
                  <th>PAYEE</th>
                  <th>Deductions</th>
                  <th>Net Salary</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                ${data
        .map(
          (record) => `
                <tr>
                  <td><strong>${record.employees?.first_name} ${record.employees?.last_name}</strong></td>
                  <td>${record.employees?.departments?.name || "N/A"}</td>
                  <td>${format(new Date(record.pay_period_start), "MMM dd")} - ${format(new Date(record.pay_period_end), "MMM dd, yyyy")}</td>
                  <td>KSH ${Number(record.basic_salary || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.allowances || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.benefits || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.gross_salary || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.nssf || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.shif || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.housing_levy || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.tax || 0).toLocaleString()}</td>
                  <td>KSH ${Number(record.deductions || 0).toLocaleString()}</td>
                  <td><strong>KSH ${Number(record.net_salary || 0).toLocaleString()}</strong></td>
                  <td><span class="status-badge status-${record.status}">${record.status}</span></td>
                </tr>
              `
        )
        .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    return { summary, content };
  };

  const generatePerformanceStats = (data: any[]) => {
    const stats = {
      total: data.length,
      avgScore:
        data.length > 0
          ? (
            data.reduce((sum, r) => sum + (Number(r.overall_score) || 0), 0) /
            data.length
          ).toFixed(2)
          : "N/A",
      completed: data.filter((r) => r.status === "completed").length,
      inProgress: data.filter((r) => r.status === "in_progress").length,
    };

    const summary = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats.total}</div>
          <div class="stat-label">Total Reviews</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.avgScore}</div>
          <div class="stat-label">Average Score</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.completed}</div>
          <div class="stat-label">Completed Reviews</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.inProgress}</div>
          <div class="stat-label">In Progress</div>
        </div>
      </div>
    `;

    const content = `
      <div class="section">
        <div class="section-header">
          <h2 class="section-title">Performance Review Details</h2>
        </div>
        <div class="section-content">
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Reviewer</th>
                  <th>Review Period</th>
                  <th>Score</th>
                  <th>Status</th>
                  <th>Completed Date</th>
                </tr>
              </thead>
              <tbody>
                ${data
        .map(
          (record) => `
                <tr>
                  <td><strong>${record.employees?.first_name} ${record.employees?.last_name}</strong></td>
                  <td>${record.employees?.departments?.name || "N/A"}</td>
                  <td>${record.reviewer ? `${record.reviewer.first_name} ${record.reviewer.last_name}` : "N/A"}</td>
                  <td>${record.review_period}</td>
                  <td><strong>${record.overall_score || "N/A"}</strong></td>
                  <td><span class="status-badge status-${record.status}">${record.status.replace("_", " ")}</span></td>
                  <td>${record.completed_at ? format(new Date(record.completed_at), "PPP") : "N/A"}</td>
                </tr>
              `
        )
        .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    return { summary, content };
  };

  const generateLeaveStats = (data: any[]) => {
    const stats = {
      total: data.length,
      approved: data.filter((r) => r.status === "approved").length,
      pending: data.filter((r) => r.status === "pending").length,
      denied: data.filter((r) => r.status === "denied").length,
    };

    const summary = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats.total}</div>
          <div class="stat-label">Total Requests</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.approved}</div>
          <div class="stat-label">Approved (${((stats.approved / stats.total) * 100).toFixed(1)}%)</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.pending}</div>
          <div class="stat-label">Pending Review</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.denied}</div>
          <div class="stat-label">Denied</div>
        </div>
      </div>
    `;

    const content = `
      <div class="section">
        <div class="section-header">
          <h2 class="section-title">Leave Request Details</h2>
        </div>
        <div class="section-content">
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Leave Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Days</th>
                  <th>Status</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                ${data
        .map((record) => {
          const startDate = new Date(record.start_date);
          const endDate = new Date(record.end_date);
          const daysDiff =
            Math.ceil(
              (endDate.getTime() - startDate.getTime()) /
              (1000 * 3600 * 24)
            ) + 1;

          return `
                  <tr>
                    <td><strong>${record.employees?.first_name} ${record.employees?.last_name}</strong></td>
                    <td>${record.employees?.departments?.name || "N/A"}</td>
                    <td>${record.leave_types?.name || "N/A"}</td>
                    <td>${format(startDate, "PPP")}</td>
                    <td>${format(endDate, "PPP")}</td>
                    <td>${daysDiff} day${daysDiff !== 1 ? "s" : ""}</td>
                    <td><span class="status-badge status-${record.status}">${record.status}</span></td>
                    <td>${record.reason}</td>
                  </tr>
                `;
        })
        .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    return { summary, content };
  };

  const generateTrainingStats = (data: any[]) => {
    const stats = {
      total: data.length,
      completed: data.filter((r) => r.progress === 100).length,
      inProgress: data.filter((r) => r.progress > 0 && r.progress < 100).length,
      notStarted: data.filter((r) => r.progress === 0).length,
      avgProgress:
        data.length > 0
          ? (
            data.reduce((sum, r) => sum + (r.progress || 0), 0) / data.length
          ).toFixed(1)
          : "0",
    };

    const summary = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${stats.total}</div>
          <div class="stat-label">Training Enrollments</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.completed}</div>
          <div class="stat-label">Completed</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.inProgress}</div>
          <div class="stat-label">In Progress</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${stats.avgProgress}%</div>
          <div class="stat-label">Average Progress</div>
        </div>
      </div>
    `;

    const content = `
      <div class="section">
        <div class="section-header">
          <h2 class="section-title">Training Program Details</h2>
        </div>
        <div class="section-content">
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Training Program</th>
                  <th>Trainer</th>
                  <th>Progress</th>
                  <th>Completion Date</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                ${data
        .map(
          (record) => `
                <tr>
                  <td><strong>${record.employees?.first_name} ${record.employees?.last_name}</strong></td>
                  <td>${record.employees?.departments?.name || "N/A"}</td>
                  <td>${record.training_programs?.title || "N/A"}</td>
                  <td>${record.training_programs?.trainer || "N/A"}</td>
                  <td>
                    <div style="background: #f1f5f9; border-radius: 4px; padding: 2px;">
                      <div style="background: #3b82f6; height: 8px; border-radius: 4px; width: ${record.progress || 0}%;"></div>
                    </div>
                    <small>${record.progress || 0}%</small>
                  </td>
                  <td>${record.completion_date ? format(new Date(record.completion_date), "PPP") : "In Progress"}</td>
                  <td>${record.training_programs?.location?.replace("_", " ") || "N/A"}</td>
                </tr>
              `
        )
        .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    return { summary, content };
  };

  const generateDepartmentStats = (data: any[]) => {
    const totalEmployees = data.reduce(
      (sum, dept) => sum + (dept.employees?.length || 0),
      0
    );
    const avgEmployeesPerDept =
      data.length > 0 ? (totalEmployees / data.length).toFixed(1) : "0";

    const summary = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${data.length}</div>
          <div class="stat-label">Total Departments</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${totalEmployees}</div>
          <div class="stat-label">Total Employees</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${avgEmployeesPerDept}</div>
          <div class="stat-label">Avg Employees/Dept</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${data.filter((d) => d.is_active).length}</div>
          <div class="stat-label">Active Departments</div>
        </div>
      </div>
    `;

    const content = `
      <div class="section">
        <div class="section-header">
          <h2 class="section-title">Department Details</h2>
        </div>
        <div class="section-content">
          <div class="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Description</th>
                  <th>Employees Count</th>
                  <th>Status</th>
                  <th>Created Date</th>
                </tr>
              </thead>
              <tbody>
                ${data
        .map(
          (dept) => `
                <tr>
                  <td><strong>${dept.name}</strong></td>
                  <td>${dept.description || "N/A"}</td>
                  <td>${dept.employees?.length || 0}</td>
                  <td><span class="status-badge ${dept.is_active ? "status-present" : "status-absent"}">${dept.is_active ? "Active" : "Inactive"}</span></td>
                  <td>${dept.created_at ? format(new Date(dept.created_at), "PPP") : "N/A"}</td>
                </tr>
              `
        )
        .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    return { summary, content };
  };

  const generateEmployeeStats = (data: any[]) => {
    const activeEmployees = data.filter(
      (emp) => emp.status === "active"
    ).length;
    const totalSalary = data.reduce(
      (sum, emp) => sum + (Number(emp.salary) || 0),
      0
    );
    const avgSalary =
      data.length > 0 ? (totalSalary / data.length).toFixed(0) : "0";

    const summary = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-value">${data.length}</div>
          <div class="stat-label">Total Employees</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${activeEmployees}</div>
          <div class="stat-label">Active Employees</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">KSH ${Number(avgSalary).toLocaleString()}</div>
          <div class="stat-label">Average Salary</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">KSH ${totalSalary.toLocaleString()}</div>
          <div class="stat-label">Total Salary Cost</div>
        </div>
      </div>
    `;

    const content = `
  <div class="section">
    <div class="section-header">
      <h2 class="section-title">Employee Details</h2>
    </div>
    <div class="section-content">
      ${data.map(emp => `
        <div style="margin-bottom: 2.5rem; page-break-inside: avoid;">
          <!-- First Table: Up to Salary -->
          <table style="width:100%; border-collapse:collapse; margin-bottom:0;">
            <thead>
              <tr>
                <th>Photo</th>
                <th>First Name</th>
                <th>Last Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Address</th>
                <th>Department</th>
                <th>Position</th>
                <th>Hire Date</th>
                <th>Employment Status</th>
                <th>Salary</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  ${emp.photo_url
        ? `<img src="${emp.photo_url}" alt="${emp.first_name} ${emp.last_name}" style="width:40px;height:40px;border-radius:50%;" />`
        : `<span style="display:inline-block;width:40px;height:40px;border-radius:50%;background:#e2e8f0;text-align:center;line-height:40px;">${emp.first_name?.charAt(0) || ""}${emp.last_name?.charAt(0) || ""}</span>`
      }
                </td>
                <td>${emp.first_name || ""}</td>
                <td>${emp.last_name || ""}</td>
                <td>${emp.email || ""}</td>
                <td>${emp.phone || ""}</td>
                <td>${emp.address || ""}</td>
                <td>${emp.departments?.name || ""}</td>
                <td>${emp.positions?.title || ""}</td>
                <td>${emp.hire_date ? format(new Date(emp.hire_date), "PPP") : ""}</td>
                <td>${emp.employment_status || ""}</td>
                <td>${emp.salary ? `KSH ${Number(emp.salary).toLocaleString()}` : ""}</td>
              </tr>
            </tbody>
          </table>
          <!-- Second Table: From Status onwards -->
          <table style="width:100%; border-collapse:collapse; margin-top:0;">
            <thead>
              <tr>
                <th>Status</th>
                <th>National ID</th>
                <th>Gender</th>
                <th>Date of Birth</th>
                <th>KRA PIN</th>
                <th>NSSF No</th>
                <th>SHIF No</th>
                <th>Bank Name</th>
                <th>Bank Branch</th>
                <th>Bank Account</th>
                <th>Emergency Name</th>
                <th>Emergency Phone</th>
                <th>Emergency Relationship</th>
                <th>Created</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${emp.status || ""}</td>
                <td>${emp.national_id || ""}</td>
                <td>${emp.gender || ""}</td>
                <td>${emp.date_of_birth ? format(new Date(emp.date_of_birth), "PPP") : ""}</td>
                <td>${emp.kra_pin || ""}</td>
                <td>${emp.nssf_no || ""}</td>
                <td>${emp.shif_no || ""}</td>
                <td>${emp.bank_name || ""}</td>
                <td>${emp.bank_branch || ""}</td>
                <td>${emp.bank_account_number || ""}</td>
                <td>${emp.emergency_contact_name || ""}</td>
                <td>${emp.emergency_contact_phone || ""}</td>
                <td>${emp.emergency_contact_relationship || ""}</td>
                <td>${emp.created_at ? format(new Date(emp.created_at), "PPP") : ""}</td>
                <td>${emp.updated_at ? format(new Date(emp.updated_at), "PPP") : ""}</td>
              </tr>
            </tbody>
          </table>
        </div>
      `).join("")}
    </div>
  </div>
`;

    return { summary, content };
  };

  const printReport = () => {
    if (!generatedHtml) {
      toast.error("No report generated to print");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(generatedHtml);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  const downloadReport = () => {
    if (!generatedHtml) {
      toast.error("No report generated to download");
      return;
    }

    const blob = new Blob([generatedHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType}_report_${format(new Date(), "yyyyMMdd_HHmmss")}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Report downloaded successfully");
  };

  const getReportIcon = (type: ReportType) => {
    switch (type) {
      case "attendance":
        return <Clock className="w-5 h-5" />;
      case "payroll":
        return <DollarSign className="w-5 h-5" />;
      case "performance":
        return <TrendingUp className="w-5 h-5" />;
      case "leave":
        return <FileText className="w-5 h-5" />;
      case "training":
        return <Users className="w-5 h-5" />;
      case "departments":
        return <Users className="w-5 h-5" />;
      case "employees":
        return <Users className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  // Chart rendering function with theme support
  function renderAnalyticsCharts() {
    if (!reportData || reportData.length === 0) return null;

    const COLORS = [
      currentColors.primary,
      currentColors.secondary,
      currentColors.accent,
      currentColors.muted,
      "#8b5cf6",
      "#10b981",
    ];

    const chartTheme = {
      background: "transparent",
      text: currentColors.text,
      grid: currentColors.grid,
    };

    switch (reportType) {
      case "attendance":
        const attendanceByStatus = reportData.reduce(
          (acc: any, record: any) => {
            acc[record.status] = (acc[record.status] || 0) + 1;
            return acc;
          },
          {}
        );

        const attendanceChartData = Object.entries(attendanceByStatus).map(
          ([status, count]) => ({
            name: status.charAt(0).toUpperCase() + status.slice(1),
            value: count,
          })
        );

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-background rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-4 text-foreground">
                Attendance Status Distribution
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={attendanceChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {attendanceChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                      borderColor: theme === "dark" ? "#334155" : "#e2e8f0",
                      color: theme === "dark" ? "#f8fafc" : "#1e293b",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-background rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-4 text-foreground">
                Daily Attendance Trend
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={attendanceChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis
                    dataKey="name"
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                      borderColor: theme === "dark" ? "#334155" : "#e2e8f0",
                      color: theme === "dark" ? "#f8fafc" : "#1e293b",
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill={currentColors.primary}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      case "payroll":
        const payrollChartData = reportData.slice(0, 10).map((record: any) => ({
          name: `${record.employees?.first_name} ${record.employees?.last_name}`.slice(
            0,
            15
          ),
          grossSalary: Number(record.gross_salary || 0),
          netSalary: Number(record.net_salary || 0),
          deductions: Number(record.deductions || 0),
        }));

        return (
          <div className="space-y-6">
            <div className="bg-background rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-4 text-foreground">
                Salary Breakdown (Top 10 Employees)
              </h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={payrollChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis
                    dataKey="name"
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                      borderColor: theme === "dark" ? "#334155" : "#e2e8f0",
                      color: theme === "dark" ? "#f8fafc" : "#1e293b",
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="grossSalary"
                    name="Gross Salary"
                    fill={currentColors.primary}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="netSalary"
                    name="Net Salary"
                    fill={currentColors.secondary}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="deductions"
                    name="Deductions"
                    fill="#ef4444"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      case "departments":
        const deptChartData = reportData.map((dept: any) => ({
          name: dept.name,
          employees: dept.employees?.length || 0,
          totalSalary:
            dept.employees?.reduce(
              (sum: number, emp: any) => sum + (Number(emp.salary) || 0),
              0
            ) || 0,
        }));

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-background rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-4 text-foreground">
                Employees per Department
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={deptChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="employees"
                  >
                    {deptChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                      borderColor: theme === "dark" ? "#334155" : "#e2e8f0",
                      color: theme === "dark" ? "#f8fafc" : "#1e293b",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-background rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-4 text-foreground">
                Department Salary Distribution
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={deptChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis
                    dataKey="name"
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                      borderColor: theme === "dark" ? "#334155" : "#e2e8f0",
                      color: theme === "dark" ? "#f8fafc" : "#1e293b",
                    }}
                    formatter={(value) => [
                      `KSH ${Number(value).toLocaleString()}`,
                      "Total Salary",
                    ]}
                  />
                  <Bar
                    dataKey="totalSalary"
                    fill={currentColors.primary}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      case "leave":
        const leaveByStatus = reportData.reduce((acc: any, record: any) => {
          acc[record.status] = (acc[record.status] || 0) + 1;
          return acc;
        }, {});

        const leaveChartData = Object.entries(leaveByStatus).map(
          ([status, count]) => ({
            name: status.charAt(0).toUpperCase() + status.slice(1),
            value: count,
          })
        );

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-background rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-4 text-foreground">
                Leave Request Status
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={leaveChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {leaveChartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                      borderColor: theme === "dark" ? "#334155" : "#e2e8f0",
                      color: theme === "dark" ? "#f8fafc" : "#1e293b",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-background rounded-lg p-4 border">
              <h3 className="text-lg font-semibold mb-4 text-foreground">
                Leave Requests Distribution
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={leaveChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chartTheme.grid} />
                  <XAxis
                    dataKey="name"
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis
                    stroke={chartTheme.text}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                      borderColor: theme === "dark" ? "#334155" : "#e2e8f0",
                      color: theme === "dark" ? "#f8fafc" : "#1e293b",
                    }}
                  />
                  <Bar
                    dataKey="value"
                    fill={currentColors.primary}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        );

      default:
        return (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              Charts available for attendance, payroll, departments, and leave reports.
            </p>
          </div>
        );
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-blue-900/20 dark:to-indigo-900/20 p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 md:mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                HR Reports Center
              </h1>
              <p className="text-slate-600 dark:text-slate-400 mt-1 md:mt-2">
                Generate comprehensive reports for your organization
              </p>
              {/* Add the new button here */}
              <div className="flex justify-start mt-4">
                <Button
                  asChild
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
                >
                  <a href="/csv">Generate CSV Reports</a>
                </Button>
              </div>
            </div>
            <div className="flex gap-2 md:gap-3 flex-wrap">
              <Button
                variant="outline"
                onClick={printReport}
                disabled={!generatedHtml || loading}
                className="flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span className="sr-only md:not-sr-only">Print Report</span>
              </Button>
              <Button
                onClick={downloadReport}
                disabled={!generatedHtml || loading}
                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              >
                <Download className="w-4 h-4" />
                <span className="sr-only md:not-sr-only">Download Report</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Configuration Card */}
        <AdminProtection>
          <Card className="mb-6 md:mb-8 shadow-lg">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2 text-xl">
                <FileText className="w-5 h-5 text-primary" />
                Report Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 md:p-6 space-y-4 md:space-y-6">
              {/* Custom Report Heading */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">
                  Custom Report Heading (Optional)
                </label>
                <Textarea
                  placeholder="Enter custom heading for your report..."
                  value={customHeading}
                  onChange={(e) => setCustomHeading(e.target.value)}
                  className="min-h-[80px] resize-none"
                />
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Report Type
                  </label>
                  <Select
                    value={reportType}
                    onValueChange={(value) => setReportType(value as ReportType)}
                  >
                    <SelectTrigger className="h-12">
                      <div className="flex items-center gap-2">
                        {getReportIcon(reportType)}
                        <SelectValue placeholder="Select report type" />
                      </div>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="attendance">Attendance Report</SelectItem>
                      <SelectItem value="payroll">Payroll Report</SelectItem>
                      <SelectItem value="performance">Performance Report</SelectItem>
                      <SelectItem value="leave">Leave Report</SelectItem>
                      <SelectItem value="training">Training Report</SelectItem>
                      <SelectItem value="departments">Departments Report</SelectItem>
                      <SelectItem value="employees">Employees Report</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Department
                  </label>
                  <Select value={departmentId} onValueChange={setDepartmentId}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Departments</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.id}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Employee
                  </label>
                  <Select value={employeeId} onValueChange={setEmployeeId}>
                    <SelectTrigger className="h-12">
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Employees</SelectItem>
                      {employees.map((emp) => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.first_name} {emp.last_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">
                    Date Range
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "h-12 w-full justify-start text-left font-normal",
                          !dateRange && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange?.from ? (
                          dateRange.to ? (
                            <>
                              {format(dateRange.from, "LLL dd, y")} -{" "}
                              {format(dateRange.to, "LLL dd, y")}
                            </>
                          ) : (
                            format(dateRange.from, "LLL dd, y")
                          )
                        ) : (
                          <span>Pick a date range</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={dateRange?.from}
                        selected={dateRange}
                        onSelect={setDateRange}
                        numberOfMonths={2}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </CardContent>
            <CardFooter className="border-t">
              <Button
                onClick={generateReport}
                disabled={loading}
                className="w-full h-12 font-medium"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    Generating Report...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    {getReportIcon(reportType)}
                    Generate{" "}
                    {reportType.charAt(0).toUpperCase() +
                      reportType.slice(1)}{" "}
                    Report
                  </div>
                )}
              </Button>
            </CardFooter>
          </Card>
        </AdminProtection>
        {/* Report Analytics Charts */}
        {reportData && (
          <Card className="mb-6 md:mb-8 shadow-lg">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Report Analytics & Charts
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 md:p-6">
              {renderAnalyticsCharts()}
            </CardContent>
          </Card>
        )}

        {/* Report Preview */}
        {reportData && (
          <Card className="shadow-lg">
            <CardHeader className="border-b">
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getReportIcon(reportType)}
                  Report Preview & Export
                </div>
                <Badge variant="secondary" className="bg-primary/10 text-primary">
                  {reportData.length} records found
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Tabs defaultValue="preview" className="w-full">
                <div className="border-b">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="preview">Preview Report</TabsTrigger>
                    <TabsTrigger value="html">HTML Source</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="preview" className="mt-0">
                  <div className="p-4 md:p-6">
                    <div
                      className="prose prose-slate dark:prose-invert max-w-none bg-background rounded-lg border"
                      dangerouslySetInnerHTML={{ __html: generatedHtml }}
                    />
                  </div>
                </TabsContent>
                <TabsContent value="html" className="mt-0">
                  <div className="p-4 md:p-6">
                    <pre className="text-xs overflow-auto p-4 bg-muted text-muted-foreground rounded-lg border max-h-96">
                      {generatedHtml}
                    </pre>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
      <div className="flex justify-center mt-6 md:mt-8">
        <Button
          asChild
          className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
        >
          <a href="/gen_reports/t2">
            Branch Related Reports
          </a>
        </Button>
      </div>
    </div>
  );
}