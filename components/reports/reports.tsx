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
  const [csvData, setCsvData] = useState<string>("");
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
      const csv = generateCsvReport(data);
      setCsvData(csv);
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

  const generateCsvReport = (data: any) => {

    let csvContent = "";
    let csvStats = "";

    switch (reportType) {
      case "attendance":
        const attendanceStats = generateAttendanceStats(data);
        csvStats = attendanceStats.summary;
        csvContent = attendanceStats.content;
        break;
      case "payroll":
        const payrollStats = generatePayrollStats(data);
        csvStats = payrollStats.summary;
        csvContent = payrollStats.content;
        break;
      case "performance":
        const performanceStats = generatePerformanceStats(data);
        csvStats = performanceStats.summary;
        csvContent = performanceStats.content;
        break;
      case "leave":
        const leaveStats = generateLeaveStats(data);
        csvStats = leaveStats.summary;
        csvContent = leaveStats.content;
        break;
      case "training":
        const trainingStats = generateTrainingStats(data);
        csvStats = trainingStats.summary;
        csvContent = trainingStats.content;
        break;
      case "departments":
        const departmentStats = generateDepartmentStats(data);
        csvStats = departmentStats.summary;
        csvContent = departmentStats.content;
        break;
      case "employees":
        const employeeStats = generateEmployeeStats(data);
        csvStats = employeeStats.summary;
        csvContent = employeeStats.content;
        break;
      default:
        csvContent = "No report generated";
    }

    return `${csvStats}\n\n${csvContent}`;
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

    const summary = `"Attendance Report Summary","","","","","",""
"Generated On","${format(new Date(), "yyyy-MM-dd HH:mm:ss")}","","","","",""
"Date Range","${dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : ""} to ${dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : ""}","","","","",""
"Department","${departmentId === "all" ? "All Departments" : departments.find(d => d.id === departmentId)?.name || "Unknown"}","","","","",""
"Total Records",${stats.total},"","","","",""
"Present",${stats.present},${((stats.present / stats.total) * 100).toFixed(1)}%,"","","",""
"Absent",${stats.absent},${((stats.absent / stats.total) * 100).toFixed(1)}%,"","","",""
"Late",${stats.late},${((stats.late / stats.total) * 100).toFixed(1)}%,"","","",""
"Half Day",${stats.halfDay},${((stats.halfDay / stats.total) * 100).toFixed(1)}%,"","","",""
"On Leave",${stats.onLeave},${((stats.onLeave / stats.total) * 100).toFixed(1)}%,"","","",""`;

    const headers = [
      "Employee Name",
      "Department",
      "Date",
      "Status",
      "Check In",
      "Check Out",
      "Reason"
    ].join(',');

    const rows = data.map(record => {
      const employeeName = `${record.employees?.first_name || ''} ${record.employees?.last_name || ''}`.trim();
      const department = record.employees?.departments?.name || "N/A";
      const date = record.date ? format(new Date(record.date), "yyyy-MM-dd") : "N/A";
      const status = record.status ? record.status.replace("_", " ") : "N/A";
      const checkIn = record.check_in ? format(new Date(record.check_in), "HH:mm:ss") : "N/A";
      const checkOut = record.check_out ? format(new Date(record.check_out), "HH:mm:ss") : "N/A";
      const reason = record.reason ? `"${record.reason.replace(/"/g, '""')}"` : "N/A";

      return [
        `"${employeeName.replace(/"/g, '""')}"`,
        `"${department.replace(/"/g, '""')}"`,
        date,
        status,
        checkIn,
        checkOut,
        reason
      ].join(',');
    });

    const content = `\n\n${headers}\n${rows.join('\n')}`;

    return { summary, content };
  };

  const generatePayrollStats = (data: any[]) => {
    const stats = {
      total: data.length,
      totalGross: data.reduce((sum, p) => sum + (Number(p.gross_salary) || 0), 0),
      totalNet: data.reduce((sum, p) => sum + (Number(p.net_salary) || 0), 0),
      totalTax: data.reduce((sum, p) => sum + (Number(p.tax) || 0), 0),
      totalDeductions: data.reduce((sum, p) => sum + (Number(p.deductions) || 0), 0),
    };

    const summary = `"Payroll Report Summary","","","","","",""
"Generated On","${format(new Date(), "yyyy-MM-dd HH:mm:ss")}","","","","",""
"Date Range","${dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : ""} to ${dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : ""}","","","","",""
"Department","${departmentId === "all" ? "All Departments" : departments.find(d => d.id === departmentId)?.name || "Unknown"}","","","","",""
"Total Records",${stats.total},"","","","",""
"Total Gross Salary",${stats.totalGross.toFixed(2)},"","","","",""
"Total Net Salary",${stats.totalNet.toFixed(2)},"","","","",""
"Total Tax Deducted",${stats.totalTax.toFixed(2)},"","","","",""
"Total Deductions",${stats.totalDeductions.toFixed(2)},"","","","",""`;

    const headers = [
      "Employee Name",
      "Department",
      "Pay Period Start",
      "Pay Period End",
      "Basic Salary",
      "Allowances",
      "Benefits",
      "Gross Salary",
      "NSSF",
      "SHIF",
      "Housing Levy",
      "PAYEE",
      "Deductions",
      "Net Salary",
      "Status"
    ].join(',');

    const rows = data.map(record => {
      const employeeName = `${record.employees?.first_name || ''} ${record.employees?.last_name || ''}`.trim();
      const department = record.employees?.departments?.name || "N/A";
      const payPeriodStart = record.pay_period_start ? format(new Date(record.pay_period_start), "yyyy-MM-dd") : "N/A";
      const payPeriodEnd = record.pay_period_end ? format(new Date(record.pay_period_end), "yyyy-MM-dd") : "N/A";
      const basicSalary = Number(record.basic_salary || 0).toFixed(2);
      const allowances = Number(record.allowances || 0).toFixed(2);
      const benefits = Number(record.benefits || 0).toFixed(2);
      const grossSalary = Number(record.gross_salary || 0).toFixed(2);
      const nssf = Number(record.nssf || 0).toFixed(2);
      const shif = Number(record.shif || 0).toFixed(2);
      const housingLevy = Number(record.housing_levy || 0).toFixed(2);
      const tax = Number(record.tax || 0).toFixed(2);
      const deductions = Number(record.deductions || 0).toFixed(2);
      const netSalary = Number(record.net_salary || 0).toFixed(2);
      const status = record.status || "N/A";

      return [
        `"${employeeName.replace(/"/g, '""')}"`,
        `"${department.replace(/"/g, '""')}"`,
        payPeriodStart,
        payPeriodEnd,
        basicSalary,
        allowances,
        benefits,
        grossSalary,
        nssf,
        shif,
        housingLevy,
        tax,
        deductions,
        netSalary,
        status
      ].join(',');
    });

    const content = `\n\n${headers}\n${rows.join('\n')}`;

    return { summary, content };
  };

  const generatePerformanceStats = (data: any[]) => {
    const stats = {
      total: data.length,
      avgScore: data.length > 0 ? (data.reduce((sum, r) => sum + (Number(r.overall_score) || 0), 0) / data.length).toFixed(2) : "N/A",
      completed: data.filter((r) => r.status === "completed").length,
      inProgress: data.filter((r) => r.status === "in_progress").length,
    };

    const summary = `"Performance Report Summary","","","","","",""
"Generated On","${format(new Date(), "yyyy-MM-dd HH:mm:ss")}","","","","",""
"Date Range","${dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : ""} to ${dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : ""}","","","","",""
"Department","${departmentId === "all" ? "All Departments" : departments.find(d => d.id === departmentId)?.name || "Unknown"}","","","","",""
"Total Reviews",${stats.total},"","","","",""
"Average Score",${stats.avgScore},"","","","",""
"Completed Reviews",${stats.completed},"","","","",""
"In Progress",${stats.inProgress},"","","","",""`;

    const headers = [
      "Employee Name",
      "Department",
      "Reviewer",
      "Review Period",
      "Score",
      "Status",
      "Completed Date"
    ].join(',');

    const rows = data.map(record => {
      const employeeName = `${record.employees?.first_name || ''} ${record.employees?.last_name || ''}`.trim();
      const department = record.employees?.departments?.name || "N/A";
      const reviewer = record.reviewer ? `${record.reviewer.first_name} ${record.reviewer.last_name}` : "N/A";
      const reviewPeriod = record.review_period || "N/A";
      const score = record.overall_score || "N/A";
      const status = record.status ? record.status.replace("_", " ") : "N/A";
      const completedDate = record.completed_at ? format(new Date(record.completed_at), "yyyy-MM-dd") : "N/A";

      return [
        `"${employeeName.replace(/"/g, '""')}"`,
        `"${department.replace(/"/g, '""')}"`,
        `"${reviewer.replace(/"/g, '""')}"`,
        `"${reviewPeriod.replace(/"/g, '""')}"`,
        score,
        status,
        completedDate
      ].join(',');
    });

    const content = `\n\n${headers}\n${rows.join('\n')}`;

    return { summary, content };
  };

  const generateLeaveStats = (data: any[]) => {
    const stats = {
      total: data.length,
      approved: data.filter((r) => r.status === "approved").length,
      pending: data.filter((r) => r.status === "pending").length,
      denied: data.filter((r) => r.status === "denied").length,
    };

    const summary = `"Leave Report Summary","","","","","",""
"Generated On","${format(new Date(), "yyyy-MM-dd HH:mm:ss")}","","","","",""
"Date Range","${dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : ""} to ${dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : ""}","","","","",""
"Department","${departmentId === "all" ? "All Departments" : departments.find(d => d.id === departmentId)?.name || "Unknown"}","","","","",""
"Total Requests",${stats.total},"","","","",""
"Approved",${stats.approved},${((stats.approved / stats.total) * 100).toFixed(1)}%,"","","",""
"Pending",${stats.pending},${((stats.pending / stats.total) * 100).toFixed(1)}%,"","","",""
"Denied",${stats.denied},${((stats.denied / stats.total) * 100).toFixed(1)}%,"","","",""`;

    const headers = [
      "Employee Name",
      "Department",
      "Leave Type",
      "From",
      "To",
      "Days",
      "Status",
      "Reason"
    ].join(',');

    const rows = data.map(record => {
      const startDate = new Date(record.start_date);
      const endDate = new Date(record.end_date);
      const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;

      const employeeName = `${record.employees?.first_name || ''} ${record.employees?.last_name || ''}`.trim();
      const department = record.employees?.departments?.name || "N/A";
      const leaveType = record.leave_types?.name || "N/A";
      const fromDate = format(startDate, "yyyy-MM-dd");
      const toDate = format(endDate, "yyyy-MM-dd");
      const status = record.status || "N/A";
      const reason = record.reason ? `"${record.reason.replace(/"/g, '""')}"` : "N/A";

      return [
        `"${employeeName.replace(/"/g, '""')}"`,
        `"${department.replace(/"/g, '""')}"`,
        `"${leaveType.replace(/"/g, '""')}"`,
        fromDate,
        toDate,
        daysDiff,
        status,
        reason
      ].join(',');
    });

    const content = `\n\n${headers}\n${rows.join('\n')}`;

    return { summary, content };
  };

  const generateTrainingStats = (data: any[]) => {
    const stats = {
      total: data.length,
      completed: data.filter((r) => r.progress === 100).length,
      inProgress: data.filter((r) => r.progress > 0 && r.progress < 100).length,
      notStarted: data.filter((r) => r.progress === 0).length,
      avgProgress: data.length > 0 ? (data.reduce((sum, r) => sum + (r.progress || 0), 0) / data.length).toFixed(1) : "0",
    };

    const summary = `"Training Report Summary","","","","","",""
"Generated On","${format(new Date(), "yyyy-MM-dd HH:mm:ss")}","","","","",""
"Date Range","${dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : ""} to ${dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : ""}","","","","",""
"Department","${departmentId === "all" ? "All Departments" : departments.find(d => d.id === departmentId)?.name || "Unknown"}","","","","",""
"Total Enrollments",${stats.total},"","","","",""
"Completed",${stats.completed},${((stats.completed / stats.total) * 100).toFixed(1)}%,"","","",""
"In Progress",${stats.inProgress},${((stats.inProgress / stats.total) * 100).toFixed(1)}%,"","","",""
"Not Started",${stats.notStarted},${((stats.notStarted / stats.total) * 100).toFixed(1)}%,"","","",""
"Average Progress",${stats.avgProgress}%,"","","","",""`;

    const headers = [
      "Employee Name",
      "Department",
      "Training Program",
      "Trainer",
      "Progress",
      "Completion Date",
      "Location"
    ].join(',');

    const rows = data.map(record => {
      const employeeName = `${record.employees?.first_name || ''} ${record.employees?.last_name || ''}`.trim();
      const department = record.employees?.departments?.name || "N/A";
      const program = record.training_programs?.title || "N/A";
      const trainer = record.training_programs?.trainer || "N/A";
      const progress = record.progress || 0;
      const completionDate = record.completion_date ? format(new Date(record.completion_date), "yyyy-MM-dd") : "In Progress";
      const location = record.training_programs?.location?.replace("_", " ") || "N/A";

      return [
        `"${employeeName.replace(/"/g, '""')}"`,
        `"${department.replace(/"/g, '""')}"`,
        `"${program.replace(/"/g, '""')}"`,
        `"${trainer.replace(/"/g, '""')}"`,
        progress,
        completionDate,
        `"${location.replace(/"/g, '""')}"`
      ].join(',');
    });

    const content = `\n\n${headers}\n${rows.join('\n')}`;

    return { summary, content };
  };

  const generateDepartmentStats = (data: any[]) => {
    const totalEmployees = data.reduce((sum, dept) => sum + (dept.employees?.length || 0), 0);
    const avgEmployeesPerDept = data.length > 0 ? (totalEmployees / data.length).toFixed(1) : "0";

    const summary = `"Department Report Summary","","","","","",""
"Generated On","${format(new Date(), "yyyy-MM-dd HH:mm:ss")}","","","","",""
"Total Departments",${data.length},"","","","",""
"Total Employees",${totalEmployees},"","","","",""
"Avg Employees/Dept",${avgEmployeesPerDept},"","","","",""
"Active Departments",${data.filter((d) => d.is_active).length},"","","","",""`;

    const headers = [
      "Department",
      "Description",
      "Employees Count",
      "Status",
      "Created Date"
    ].join(',');

    const rows = data.map(dept => {
      const status = dept.is_active ? "Active" : "Inactive";
      const createdDate = dept.created_at ? format(new Date(dept.created_at), "yyyy-MM-dd") : "N/A";

      return [
        `"${dept.name.replace(/"/g, '""')}"`,
        `"${(dept.description || "N/A").replace(/"/g, '""')}"`,
        dept.employees?.length || 0,
        status,
        createdDate
      ].join(',');
    });

    const content = `\n\n${headers}\n${rows.join('\n')}`;

    return { summary, content };
  };

  const generateEmployeeStats = (data: any[]) => {
    const activeEmployees = data.filter((emp) => emp.status === "active").length;
    const totalSalary = data.reduce((sum, emp) => sum + (Number(emp.salary) || 0), 0);
    const avgSalary = data.length > 0 ? (totalSalary / data.length).toFixed(0) : "0";

    const summary = `"Employee Report Summary","","","","","",""
"Generated On","${format(new Date(), "yyyy-MM-dd HH:mm:ss")}","","","","",""
"Date Range","${dateRange?.from ? format(dateRange.from, "yyyy-MM-dd") : ""} to ${dateRange?.to ? format(dateRange.to, "yyyy-MM-dd") : ""}","","","","",""
"Department","${departmentId === "all" ? "All Departments" : departments.find(d => d.id === departmentId)?.name || "Unknown"}","","","","",""
"Total Employees",${data.length},"","","","",""
"Active Employees",${activeEmployees},${((activeEmployees / data.length) * 100).toFixed(1)}%,"","","",""
"Average Salary",${avgSalary},"","","","",""
"Total Salary Cost",${totalSalary.toFixed(2)},"","","","",""`;

    const headers = [
      "First Name",
      "Last Name",
      "Email",
      "Phone",
      "Department",
      "Position",
      "Hire Date",
      "Employment Status",
      "Salary",
      "Status",
      "National ID",
      "Gender",
      "Date of Birth",
      "KRA PIN",
      "NSSF No",
      "SHIF No",
      "Bank Name",
      "Bank Branch",
      "Bank Account",
      "Emergency Contact",
      "Emergency Phone",
      "Emergency Relationship"
    ].join(',');

    const rows = data.map(emp => {
      return [
        `"${(emp.first_name || "").replace(/"/g, '""')}"`,
        `"${(emp.last_name || "").replace(/"/g, '""')}"`,
        `"${(emp.email || "").replace(/"/g, '""')}"`,
        `"${(emp.phone || "").replace(/"/g, '""')}"`,
        `"${(emp.departments?.name || "").replace(/"/g, '""')}"`,
        `"${(emp.positions?.title || "").replace(/"/g, '""')}"`,
        emp.hire_date ? format(new Date(emp.hire_date), "yyyy-MM-dd") : "",
        `"${(emp.employment_status || "").replace(/"/g, '""')}"`,
        emp.salary ? Number(emp.salary).toFixed(2) : "",
        `"${(emp.status || "").replace(/"/g, '""')}"`,
        `"${(emp.national_id || "").replace(/"/g, '""')}"`,
        `"${(emp.gender || "").replace(/"/g, '""')}"`,
        emp.date_of_birth ? format(new Date(emp.date_of_birth), "yyyy-MM-dd") : "",
        `"${(emp.kra_pin || "").replace(/"/g, '""')}"`,
        `"${(emp.nssf_no || "").replace(/"/g, '""')}"`,
        `"${(emp.shif_no || "").replace(/"/g, '""')}"`,
        `"${(emp.bank_name || "").replace(/"/g, '""')}"`,
        `"${(emp.bank_branch || "").replace(/"/g, '""')}"`,
        `"${(emp.bank_account_number || "").replace(/"/g, '""')}"`,
        `"${(emp.emergency_contact_name || "").replace(/"/g, '""')}"`,
        `"${(emp.emergency_contact_phone || "").replace(/"/g, '""')}"`,
        `"${(emp.emergency_contact_relationship || "").replace(/"/g, '""')}"`
      ].join(',');
    });

    const content = `\n\n${headers}\n${rows.join('\n')}`;

    return { summary, content };
  };

  const printReport = () => {
    if (!csvData) {
      toast.error("No report generated to print");
      return;
    }

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            pre { white-space: pre-wrap; word-wrap: break-word; }
          </style>
        </head>
        <body>
          <h1>${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Report</h1>
          <pre>${csvData.replace(/\n/g, '<br>').replace(/,/g, ', ')}</pre>
        </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 500);
    }
  };

  const downloadReport = () => {
    if (!csvData) {
      toast.error("No report generated to download");
      return;
    }

    const blob = new Blob([csvData], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType}_report_${format(new Date(), "yyyyMMdd_HHmmss")}.csv`;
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
            </div>
            <div className="flex gap-2 md:gap-3 flex-wrap">
              <Button
                variant="outline"
                onClick={printReport}
                disabled={!csvData || loading}
                className="flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span className="sr-only md:not-sr-only">Raw Data</span>
              </Button>
              <Button
                onClick={downloadReport}
                disabled={!csvData || loading}
                className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              >
                <Download className="w-4 h-4" />
                <span className="sr-only md:not-sr-only">Download CSV</span>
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
                    <TabsTrigger value="csv">CSV Data</TabsTrigger>
                  </TabsList>
                </div>
                <TabsContent value="preview" className="mt-0">
                  <div className="p-4 md:p-6">
                    <div className="prose prose-slate dark:prose-invert max-w-none bg-background rounded-lg border p-4 overflow-auto max-h-96">
                      <pre>{csvData}</pre>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="csv" className="mt-0">
                  <div className="p-4 md:p-6">
                    <pre className="text-xs overflow-auto p-4 bg-muted text-muted-foreground rounded-lg border max-h-96">
                      {csvData}
                    </pre>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
      {/* Center the button horizontally */}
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