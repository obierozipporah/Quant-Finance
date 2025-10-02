"use client";
import AdminProtection from '@/prot/prot'
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Download, Users, TrendingUp, AlertTriangle, Calendar, FileText, Filter } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";

interface BranchMetrics {
  branch_id: string;
  branch_name: string;
  branch_location: string;
  total_employees: number;
  high_risk_employees: number;
  avg_risk_score: number;
  avg_performance: number;
  attendance_rate: number;
  retention_rate: number;
}

interface PerformanceMetrics {
  branch_id: string;
  branch_name: string;
  avg_performance_score: number;
  performance_trend: string;
  top_performer_count: number;
  low_performer_count: number;
  performance_improvement_needed: number;
}

interface AttendanceMetrics {
  branch_id: string;
  branch_name: string;
  total_employees: number;
  avg_attendance_rate: number;
  chronic_absenteeism_count: number;
  perfect_attendance_count: number;
  late_arrival_incidents: number;
  attendance_trend: string;
}

interface EmployeeSatisfaction {
  branch_id: string;
  branch_name: string;
  total_feedback_received: number;
  positive_feedback_percentage: number;
  avg_leave_utilization: number;
  training_participation_rate: number;
  satisfaction_score: number;
}

interface AttritionRisk {
  employee_id: string;
  first_name: string;
  last_name: string;
  department_name: string;
  position_title: string;
  risk_score: number;
  key_factors: string[];
  recommendations: string;
}

interface Branch {
  id: string;
  name: string;
  location: string;
}

interface Department {
  id: string;
  name: string;
}

const COLORS = ['#6B7280', '#3B82F6', '#10B981', '#F59E0B', '#EF4444'];

export default function Reports() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>("all");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [dateRange] = useState<{ from: Date; to: Date }>({
    from: new Date(new Date().getFullYear(), new Date().getMonth() - 3, 1),
    to: new Date(),
  });
  
  const [branchMetrics, setBranchMetrics] = useState<BranchMetrics[]>([]);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics[]>([]);
  const [attendanceMetrics, setAttendanceMetrics] = useState<AttendanceMetrics[]>([]);
  const [satisfactionMetrics, setSatisfactionMetrics] = useState<EmployeeSatisfaction[]>([]);
  const [attritionRisk, setAttritionRisk] = useState<AttritionRisk[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (branches.length > 0) {
      loadReportData();
    }
  }, [selectedBranch, selectedDepartment, dateRange, branches]);

  const loadInitialData = async () => {
    try {
      const [branchesRes, departmentsRes] = await Promise.all([
        supabase.from("branches").select("id, name, location").eq("is_active", true),
        supabase.from("departments").select("id, name").eq("is_active", true),
      ]);

      if (branchesRes.data) setBranches(branchesRes.data);
      if (departmentsRes.data) setDepartments(departmentsRes.data);
    } catch (error) {
      toast.error("Failed to load initial data");
      console.error(error);
    }
  };

  const loadReportData = async () => {
    setLoading(true);
    try {
      const [
        branchMetricsRes,
        performanceRes,
        attendanceRes,
        satisfactionRes,
        attritionRes,
      ] = await Promise.all([
        supabase.rpc("get_branch_attrition_risk"),
        supabase.rpc("get_branch_performance_metrics"),
        supabase.rpc("get_branch_attendance_analytics"),
        supabase.rpc("get_branch_employee_satisfaction"),
        supabase.rpc("calculate_attrition_risk"),
      ]);

      if (branchMetricsRes.data) setBranchMetrics(branchMetricsRes.data);
      if (performanceRes.data) setPerformanceMetrics(performanceRes.data);
      if (attendanceRes.data) setAttendanceMetrics(attendanceRes.data);
      if (satisfactionRes.data) setSatisfactionMetrics(satisfactionRes.data);
      if (attritionRes.data) setAttritionRisk(attritionRes.data);
    } catch (error) {
      toast.error("Failed to load report data");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const exportToCSV = (data: any[], filename: string) => {
    if (!data.length) {
      toast.error("No data to export");
      return;
    }

    const headers = Object.keys(data[0]).join(",");
    const rows = data.map(row => Object.values(row).join(","));
    const csv = [headers, ...rows].join("\n");
    
    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    toast.success("Report exported successfully");
  };

  const exportToHTML = async (reportType: string) => {
    const selectedBranchName = selectedBranch === "all" ? "All Branches" : 
      branches.find(b => b.id === selectedBranch)?.name || "Unknown Branch";
    
    const currentDate = new Date().toLocaleDateString();
    const reportTitle = `${reportType} Report - ${selectedBranchName}`;
    
    let htmlContent = '';
    let data: any[] = [];

    switch (reportType) {
      case 'attendance':
        data = filteredAttendanceMetrics;
        htmlContent = generateAttendanceHTML(data, reportTitle, currentDate);
        break;
      case 'payroll':
        data = await fetchPayrollData();
        htmlContent = generatePayrollHTML(data, reportTitle, currentDate);
        break;
      case 'employee':
        data = await fetchEmployeeData();
        htmlContent = generateEmployeeHTML(data, reportTitle, currentDate);
        break;
      case 'departments':
        data = await fetchDepartmentData();
        htmlContent = generateDepartmentHTML(data, reportTitle, currentDate);
        break;
      case 'leave':
        data = await fetchLeaveData();
        htmlContent = generateLeaveHTML(data, reportTitle, currentDate);
        break;
      case 'performance':
        data = filteredPerformanceMetrics;
        htmlContent = generatePerformanceHTML(data, reportTitle, currentDate);
        break;
      case 'training':
        data = await fetchTrainingData();
        htmlContent = generateTrainingHTML(data, reportTitle, currentDate);
        break;
      default:
        toast.error("Invalid report type");
        return;
    }

    if (!data.length) {
      toast.error("No data available for export");
      return;
    }

    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType}_report_${selectedBranchName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.html`;
    a.click();
    window.URL.revokeObjectURL(url);
    
    toast.success(`${reportType} report exported as HTML successfully`);
  };

  const fetchPayrollData = async () => {
    try {
      let query = supabase
        .from("payroll")
        .select(`
          *,
          employees!inner(first_name, last_name, email, 
            branch_employees!inner(
              branches!inner(id, name, location)
            )
          )
        `);

      if (selectedBranch !== "all") {
        query = query.eq("employees.branch_employees.branches.id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) {
        console.error("Error fetching payroll data:", JSON.stringify(error, null, 2));
        toast.error("Failed to fetch payroll data");
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error("Error fetching payroll data:", JSON.stringify(error, null, 2));
      toast.error("Failed to fetch payroll data");
      return [];
    }
  };

  const fetchEmployeeData = async () => {
    try {
      let query = supabase
        .from("employees")
        .select(`
          *,
          departments!employees_department_id_fkey(name),
          positions(title),
          branch_employees!inner(
            branches!inner(id, name, location)
          )
        `);

      if (selectedBranch !== "all") {
        query = query.eq("branch_employees.branches.id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) {
        console.error("Error fetching employee data:", JSON.stringify(error, null, 2));
        toast.error("Failed to fetch employee data");
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error("Error fetching employee data:", JSON.stringify(error, null, 2));
      toast.error("Failed to fetch employee data");
      return [];
    }
  };

  const fetchDepartmentData = async () => {
    try {
      const { data, error } = await supabase
        .from("departments")
        .select(`
          *,
          department_members(
            employees(
              first_name, last_name,
              branch_employees!inner(
                branches!inner(id, name, location)
              )
            )
          )
        `);

      if (error) {
        console.error("Error fetching department data:", JSON.stringify(error, null, 2));
        toast.error("Failed to fetch department data");
        throw error;
      }
      
      if (selectedBranch !== "all") {
        return data?.map(dept => ({
          ...dept,
          department_members: dept.department_members.filter((member: any) => 
            member.employees?.branch_employees?.[0]?.branches?.id === selectedBranch
          )
        })) || [];
      }
      
      return data || [];
    } catch (error) {
      console.error("Error fetching department data:", JSON.stringify(error, null, 2));
      toast.error("Failed to fetch department data");
      return [];
    }
  };

  const fetchLeaveData = async () => {
    try {
      let query = supabase
        .from("leave_requests")
        .select(`
          *,
          employees!leave_requests_employee_id_fkey(first_name, last_name,
            branch_employees!inner(
              branches!inner(id, name, location)
            )
          ),
          leave_types(name)
        `);

      if (selectedBranch !== "all") {
        query = query.eq("employees.branch_employees.branches.id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) {
        console.error("Error fetching leave data:", JSON.stringify(error, null, 2));
        toast.error("Failed to fetch leave data");
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error("Error fetching leave data:", JSON.stringify(error, null, 2));
      toast.error("Failed to fetch leave data");
      return [];
    }
  };

  const fetchTrainingData = async () => {
    try {
      let query = supabase
        .from("training_programs")
        .select(`
          *,
          training_participants!inner(
            employees!inner(first_name, last_name,
              branch_employees!inner(
                branches!inner(id, name, location)
              )
            )
          )
        `);

      const { data, error } = await query;
      if (error) {
        console.error("Error fetching training data:", JSON.stringify(error, null, 2));
        toast.error("Failed to fetch training data");
        throw error;
      }
      
      if (selectedBranch !== "all") {
        return data?.map(training => ({
          ...training,
          training_participants: training.training_participants.filter((participant: any) => 
            participant.employees?.branch_employees?.[0]?.branches?.id === selectedBranch
          )
        })) || [];
      }
      
      return data || [];
    } catch (error) {
      console.error("Error fetching training data:", JSON.stringify(error, null, 2));
      toast.error("Failed to fetch training data");
      return [];
    }
  };

  const generateHTMLTemplate = (title: string, date: string, content: string) => `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
            :root {
                --primary: #3B82F6;
                --secondary: #6B7280;
                --accent: #10B981;
                --warning: #F59E0B;
                --destructive: #EF4444;
            }
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { 
                font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
                line-height: 1.6;
                color: #1F2937;
                background: linear-gradient(135deg, #F3F4F6 0%, #E5E7EB 100%);
                min-height: 100vh;
                padding: 20px;
            }
            .container {
                max-width: 1280px;
                margin: 0 auto;
                background: white;
                border-radius: 12px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.1);
                overflow: hidden;
            }
            .header {
                background: linear-gradient(135deg, var(--primary) 0%, #2563EB 100%);
                color: white;
                padding: 40px;
                text-align: center;
                position: relative;
                overflow: hidden;
            }
            .header::before {
                content: '';
                position: absolute;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="pattern" width="50" height="50" patternUnits="userSpaceOnUse"><circle cx="25" cy="25" r="2" fill="rgba(255,255,255,0.1)"/></pattern></defs><rect width="100" height="100" fill="url(%23pattern)"/></svg>');
                opacity: 0.2;
            }
            .header h1 {
                font-size: 2.5rem;
                font-weight: 800;
                margin-bottom: 10px;
                position: relative;
                z-index: 1;
                text-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .header p {
                font-size: 1.1rem;
                opacity: 0.9;
                position: relative;
                z-index: 1;
            }
            .content {
                padding: 40px;
            }
            table {
                width: 100%;
                border-collapse: separate;
                border-spacing: 0;
                margin-bottom: 30px;
                background: white;
                border-radius: 12px;
                overflow: hidden;
                box-shadow: 0 4px 20px rgba(0,0,0,0.05);
            }
            th {
                background: linear-gradient(135deg, var(--primary) 0%, #2563EB 100%);
                color: white;
                padding: 16px;
                font-weight: 600;
                text-align: left;
                font-size: 0.9rem;
                text-transform: uppercase;
                letter-spacing: 0.05em;
            }
            td {
                padding: 16px;
                border-bottom: 1px solid #F3F4F6;
                transition: background-color 0.3s ease;
            }
            tr:hover td {
                background-color: #F9FAFB;
            }
            tr:last-child td {
                border-bottom: none;
            }
            .metric-card {
                background: linear-gradient(135deg, #F9FAFB 0%, #F3F4F6 100%);
                border-radius: 12px;
                padding: 24px;
                margin-bottom: 24px;
                border-left: 4px solid var(--primary);
                box-shadow: 0 4px 12px rgba(0,0,0,0.05);
                transition: transform 0.3s ease, box-shadow 0.3s ease;
            }
            .metric-card:hover {
                transform: translateY(-4px);
                box-shadow: 0 6px 20px rgba(0,0,0,0.1);
            }
            .metric-value {
                font-size: 2.25rem;
                font-weight: 800;
                color: var(--primary);
                margin-bottom: 8px;
            }
            .metric-label {
                color: #4B5563;
                font-size: 0.9rem;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                font-weight: 500;
            }
            .status-badge {
                padding: 6px 14px;
                border-radius: 999px;
                font-size: 0.85rem;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                transition: transform 0.2s ease;
            }
            .status-badge:hover {
                transform: translateY(-2px);
            }
            .status-approved { background: #DCFCE7; color: #15803D; }
            .status-pending { background: #FEF9C3; color: #713F12; }
            .status-rejected { background: #FEE2E2; color: #991B1B; }
            .status-active { background: #DBEAFE; color: #1E40AF; }
            .footer {
                background: #F9FAFB;
                padding: 24px 40px;
                text-align: center;
                color: #6B7280;
                border-top: 1px solid #E5E7EB;
                font-size: 0.9rem;
            }
            @media print {
                body { background: white; padding: 0; }
                .container { box-shadow: none; border-radius: 0; }
                .header { background: var(--primary) !important; }
                .metric-card { border-left-color: var(--primary); }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>${title}</h1>
                <p>Generated on ${date}</p>
            </div>
            <div class="content">
                ${content}
            </div>
            <div class="footer">
                <p>© ${new Date().getFullYear()} HR Management System. All rights reserved.</p>
            </div>
        </div>
    </body>
    </html>
  `;

  const generateAttendanceHTML = (data: any[], title: string, date: string) => {
    const totalEmployees = data.reduce((sum, branch) => sum + branch.total_employees, 0);
    const avgAttendance = data.reduce((sum, branch) => sum + branch.avg_attendance_rate, 0) / data.length;
    
    const content = `
      <div class="metric-card">
        <div class="metric-value">${totalEmployees}</div>
        <div class="metric-label">Total Employees Tracked</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${avgAttendance.toFixed(1)}%</div>
        <div class="metric-label">Average Attendance Rate</div>
      </div>
      
      <h2 style="margin: 32px 0 24px 0; color: #1F2937; font-size: 1.75rem; font-weight: 700;">Attendance by Branch</h2>
      <table>
        <thead>
          <tr>
            <th>Branch Name</th>
            <th>Total Employees</th>
            <th>Attendance Rate</th>
            <th>Perfect Attendance</th>
            <th>Chronic Absenteeism</th>
            <th>Late Arrivals</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(branch => `
            <tr>
              <td><strong>${branch.branch_name}</strong></td>
              <td>${branch.total_employees}</td>
              <td><span class="status-badge ${branch.avg_attendance_rate >= 95 ? 'status-approved' : branch.avg_attendance_rate >= 85 ? 'status-pending' : 'status-rejected'}">${branch.avg_attendance_rate.toFixed(1)}%</span></td>
              <td>${branch.perfect_attendance_count}</td>
              <td>${branch.chronic_absenteeism_count}</td>
              <td>${branch.late_arrival_incidents}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    return generateHTMLTemplate(title, date, content);
  };

  const generatePerformanceHTML = (data: any[], title: string, date: string) => {
    const avgScore = data.reduce((sum, branch) => sum + branch.avg_performance_score, 0) / data.length;
    const totalTopPerformers = data.reduce((sum, branch) => sum + branch.top_performer_count, 0);
    
    const content = `
      <div class="metric-card">
        <div class="metric-value">${avgScore.toFixed(1)}/5.0</div>
        <div class="metric-label">Average Performance Score</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${totalTopPerformers}</div>
        <div class="metric-label">Top Performers</div>
      </div>
      
      <h2 style="margin: 32px 0 24px 0; color: #1F2937; font-size: 1.75rem; font-weight: 700;">Performance by Branch</h2>
      <table>
        <thead>
          <tr>
            <th>Branch Name</th>
            <th>Average Score</th>
            <th>Performance Trend</th>
            <th>Top Performers</th>
            <th>Low Performers</th>
            <th>Need Improvement</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(branch => `
            <tr>
              <td><strong>${branch.branch_name}</strong></td>
              <td>${branch.avg_performance_score.toFixed(1)}/5.0</td>
              <td><span class="status-badge ${
                branch.performance_trend === 'Excellent' ? 'status-approved' :
                branch.performance_trend === 'Good' ? 'status-active' :
                branch.performance_trend === 'Average' ? 'status-pending' : 'status-rejected'
              }">${branch.performance_trend}</span></td>
              <td>${branch.top_performer_count}</td>
              <td>${branch.low_performer_count}</td>
              <td>${branch.performance_improvement_needed}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    return generateHTMLTemplate(title, date, content);
  };

  const generatePayrollHTML = (data: any[], title: string, date: string) => {
    const totalGross = data.reduce((sum, payroll) => sum + (payroll.gross_salary || 0), 0);
    const totalNet = data.reduce((sum, payroll) => sum + (payroll.net_salary || 0), 0);
    
    const content = `
      <div class="metric-card">
        <div class="metric-value">Ksh ${totalGross.toLocaleString()}</div>
        <div class="metric-label">Total Gross Salary</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">Ksh ${totalNet.toLocaleString()}</div>
        <div class="metric-label">Total Net Salary</div>
      </div>
      
      <h2 style="margin: 32px 0 24px 0; color: #1F2937; font-size: 1.75rem; font-weight: 700;">Payroll Details</h2>
      <table>
        <thead>
          <tr>
            <th>Employee</th>
            <th>Period</th>
            <th>Basic Salary</th>
            <th>Allowances</th>
            <th>Deductions</th>
            <th>Net Salary</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(payroll => `
            <tr>
              <td><strong>${payroll.employees?.first_name} ${payroll.employees?.last_name}</strong></td>
              <td>${new Date(payroll.pay_period_start).toLocaleDateString()} - ${new Date(payroll.pay_period_end).toLocaleDateString()}</td>
              <td>Ksh ${(payroll.basic_salary || 0).toLocaleString()}</td>
              <td>Ksh ${(payroll.allowances || 0).toLocaleString()}</td>
              <td>Ksh ${(payroll.deductions || 0).toLocaleString()}</td>
              <td><strong>Ksh ${(payroll.net_salary || 0).toLocaleString()}</strong></td>
              <td><span class="status-badge ${
                payroll.status === 'processed' ? 'status-approved' :
                payroll.status === 'draft' ? 'status-pending' : 'status-rejected'
              }">${payroll.status}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    return generateHTMLTemplate(title, date, content);
  };

  const generateEmployeeHTML = (data: any[], title: string, date: string) => {
    const totalEmployees = data.length;
    const activeEmployees = data.filter(emp => emp.status === 'active').length;
    
    const content = `
      <div class="metric-card">
        <div class="metric-value">${totalEmployees}</div>
        <div class="metric-label">Total Employees</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${activeEmployees}</div>
        <div class="metric-label">Active Employees</div>
      </div>
      
      <h2 style="margin: 32px 0 24px 0; color: #1F2937; font-size: 1.75rem; font-weight: 700;">Employee Directory</h2>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Department</th>
            <th>Position</th>
            <th>Hire Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(employee => `
            <tr>
              <td><strong>${employee.first_name} ${employee.last_name}</strong></td>
              <td>${employee.email}</td>
              <td>${employee.departments?.name || 'N/A'}</td>
              <td>${employee.positions?.title || 'N/A'}</td>
              <td>${new Date(employee.hire_date).toLocaleDateString()}</td>
              <td><span class="status-badge ${employee.status === 'active' ? 'status-active' : 'status-rejected'}">${employee.status}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    return generateHTMLTemplate(title, date, content);
  };

  const generateDepartmentHTML = (data: any[], title: string, date: string) => {
    const totalDepartments = data.length;
    const activeDepartments = data.filter(dept => dept.is_active).length;
    
    const content = `
      <div class="metric-card">
        <div class="metric-value">${totalDepartments}</div>
        <div class="metric-label">Total Departments</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${activeDepartments}</div>
        <div class="metric-label">Active Departments</div>
      </div>
      
      <h2 style="margin: 32px 0 24px 0; color: #1F2937; font-size: 1.75rem; font-weight: 700;">Department Overview</h2>
      <table>
        <thead>
          <tr>
            <th>Department Name</th>
            <th>Description</th>
            <th>Employee Count</th>
            <th>Status</th>
            <th>Created Date</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(dept => `
            <tr>
              <td><strong>${dept.name}</strong></td>
              <td>${dept.description || 'N/A'}</td>
              <td>${dept.department_members?.length || 0}</td>
              <td><span class="status-badge ${dept.is_active ? 'status-active' : 'status-rejected'}">${dept.is_active ? 'Active' : 'Inactive'}</span></td>
              <td>${new Date(dept.created_at).toLocaleDateString()}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    return generateHTMLTemplate(title, date, content);
  };

  const generateLeaveHTML = (data: any[], title: string, date: string) => {
    const totalRequests = data.length;
    const approvedRequests = data.filter(leave => leave.status === 'approved').length;
    
    const content = `
      <div class="metric-card">
        <div class="metric-value">${totalRequests}</div>
        <div class="metric-label">Total Leave Requests</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${approvedRequests}</div>
        <div class="metric-label">Approved Requests</div>
      </div>
      
      <h2 style="margin: 32px 0 24px 0; color: #1F2937; font-size: 1.75rem; font-weight: 700;">Leave Requests</h2>
      <table>
        <thead>
          <tr>
            <th>Employee</th>
            <th>Leave Type</th>
            <th>Start Date</th>
            <th>End Date</th>
            <th>Duration</th>
            <th>Status</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(leave => {
            const startDate = new Date(leave.start_date);
            const endDate = new Date(leave.end_date);
            const duration = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 3600 * 24)) + 1;
            
            return `
              <tr>
                <td><strong>${leave.employees?.first_name} ${leave.employees?.last_name}</strong></td>
                <td>${leave.leave_types?.name || 'N/A'}</td>
                <td>${startDate.toLocaleDateString()}</td>
                <td>${endDate.toLocaleDateString()}</td>
                <td>${duration} day${duration > 1 ? 's' : ''}</td>
                <td><span class="status-badge ${
                  leave.status === 'approved' ? 'status-approved' :
                  leave.status === 'pending' ? 'status-pending' : 'status-rejected'
                }">${leave.status}</span></td>
                <td>${leave.reason}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
    
    return generateHTMLTemplate(title, date, content);
  };

  const generateTrainingHTML = (data: any[], title: string, date: string) => {
    const totalPrograms = data.length;
    const activePrograms = data.filter(training => training.status === 'ongoing').length;
    
    const content = `
      <div class="metric-card">
        <div class="metric-value">${totalPrograms}</div>
        <div class="metric-label">Total Training Programs</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${activePrograms}</div>
        <div class="metric-label">Active Programs</div>
      </div>
      
      <h2 style="margin: 32px 0 24px 0; color: #1F2937; font-size: 1.75rem; font-weight: 700;">Training Programs</h2>
      <table>
        <thead>
          <tr>
            <th>Program Title</th>
            <th>Trainer</th>
            <th>Start Date</th>
            <th>End Date</th>
            <th>Participants</th>
            <th>Location</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${data.map(training => `
            <tr>
              <td><strong>${training.title}</strong></td>
              <td>${training.trainer || 'N/A'}</td>
              <td>${new Date(training.start_date).toLocaleDateString()}</td>
              <td>${new Date(training.end_date).toLocaleDateString()}</td>
              <td>${training.training_participants?.length || 0}</td>
              <td>${training.location || 'N/A'}</td>
              <td><span class="status-badge ${
                training.status === 'completed' ? 'status-approved' :
                training.status === 'ongoing' ? 'status-active' :
                training.status === 'upcoming' ? 'status-pending' : 'status-rejected'
              }">${training.status}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    
    return generateHTMLTemplate(title, date, content);
  };

  const getRiskLevel = (score: number) => {
    if (score >= 70) return { level: "High", color: "destructive" };
    if (score >= 50) return { level: "Medium", color: "warning" };
    return { level: "Low", color: "default" };
  };

  const filteredBranchMetrics = selectedBranch === "all" 
    ? branchMetrics 
    : branchMetrics.filter(m => m.branch_id === selectedBranch);

  const filteredPerformanceMetrics = selectedBranch === "all" 
    ? performanceMetrics 
    : performanceMetrics.filter(m => m.branch_id === selectedBranch);

  const filteredAttendanceMetrics = selectedBranch === "all" 
    ? attendanceMetrics 
    : attendanceMetrics.filter(m => m.branch_id === selectedBranch);

  const filteredSatisfactionMetrics = selectedBranch === "all" 
    ? satisfactionMetrics 
    : satisfactionMetrics.filter(m => m.branch_id === selectedBranch);

  return (
    <div className="container mx-auto p-6 space-y-8 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 min-h-screen">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent tracking-tight">
            Branch Report Insights
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg">Actionable insights for workforce optimization</p>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={() => window.print()} 
            variant="outline" 
            className="group bg-white dark:bg-gray-800 border-2 border-blue-100 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-gray-700 transition-all duration-300 transform hover:scale-105"
          >
            <FileText className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300" />
            Print Dashboard
          </Button>
        </div>
      </div>

      <AdminProtection>

      <Card className="border-2 border-blue-100 dark:border-gray-700 shadow-xl hover:shadow-2xl transition-all duration-300 bg-white dark:bg-gray-800">
        <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700">
          <CardTitle className="flex items-center gap-2 text-blue-700 dark:text-blue-300 text-xl font-semibold">
            <Filter className="h-5 w-5" />
            Data Filters & Export
          </CardTitle>
          <CardDescription className="text-gray-600 dark:text-gray-300">
            Customize your analytics view and export reports
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 p-6">
          <div className="flex gap-4 flex-wrap">
            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
              <SelectTrigger className="w-64 bg-white dark:bg-gray-800 border-blue-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-gray-700 transition-all duration-300 transform hover:scale-105">
                <SelectValue placeholder="Select Branch" />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-gray-800 border-blue-200 dark:border-gray-700">
                <SelectItem value="all">All Branches</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.name} - {branch.location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger className="w-64 bg-white dark:bg-gray-800 border-blue-200 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-gray-700 transition-all duration-300 transform hover:scale-105">
                <SelectValue placeholder="Select Department" />
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-gray-800 border-blue-200 dark:border-gray-700">
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept) => (
                  <SelectItem key={dept.id} value={dept.id}>
                    {dept.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button 
              onClick={loadReportData} 
              disabled={loading} 
              className="bg-blue-600 hover:bg-blue-700 text-white transition-all duration-300 transform hover:scale-105"
            >
              {loading ? "Loading..." : "Refresh Data"}
            </Button>
          </div>

          <div className="border-t border-blue-100 dark:border-gray-700 pt-6">
            <h3 className="text-sm font-semibold mb-4 text-blue-700 dark:text-blue-300">Export Reports as HTML</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
              {['attendance', 'payroll', 'employee', 'departments', 'leave', 'performance', 'training'].map((reportType) => (
                <Button
                  key={reportType}
                  onClick={() => exportToHTML(reportType)}
                  variant="outline"
                  size="sm"
                  className="group bg-white dark:bg-gray-800 border-2 border-blue-100 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-gray-700 text-xs font-medium transition-all duration-300 transform hover:scale-105"
                  disabled={loading}
                >
                  <Download className="h-3 w-3 mr-1 text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300" />
                  {reportType.charAt(0).toUpperCase() + reportType.slice(1)}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
      </AdminProtection>

      <Tabs defaultValue="overview" className="space-y-8">
        <TabsList className="grid w-full grid-cols-6 h-auto p-2 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700 rounded-xl">
          <TabsTrigger 
            value="overview" 
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white hover:bg-blue-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium transition-all duration-300 transform hover:scale-105 rounded-lg"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger 
            value="performance" 
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white hover:bg-blue-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium transition-all duration-300 transform hover:scale-105 rounded-lg"
          >
            Performance
          </TabsTrigger>
          <TabsTrigger 
            value="attendance" 
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white hover:bg-blue-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium transition-all duration-300 transform hover:scale-105 rounded-lg"
          >
            Attendance
          </TabsTrigger>
          <TabsTrigger 
            value="attrition" 
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white hover:bg-blue-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium transition-all duration-300 transform hover:scale-105 rounded-lg"
          >
            Attrition Risk
          </TabsTrigger>
          <TabsTrigger 
            value="satisfaction" 
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white hover:bg-blue-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium transition-all duration-300 transform hover:scale-105 rounded-lg"
          >
            Satisfaction
          </TabsTrigger>
          <TabsTrigger 
            value="analytics" 
            className="data-[state=active]:bg-blue-600 data-[state=active]:text-white hover:bg-blue-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium transition-all duration-300 transform hover:scale-105 rounded-lg"
          >
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-blue-700 dark:text-blue-300">Total Employees</CardTitle>
                <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-blue-800 dark:text-blue-200">
                  {filteredBranchMetrics.reduce((sum, m) => sum + m.total_employees, 0)}
                </div>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                  Across {filteredBranchMetrics.length} branches
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-green-700 dark:text-green-300">Avg Performance</CardTitle>
                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-green-800 dark:text-green-200">
                  {(filteredPerformanceMetrics.reduce((sum, m) => sum + m.avg_performance_score, 0) / 
                    Math.max(filteredPerformanceMetrics.length, 1)).toFixed(1)}
                </div>
                <p className="text-xs text-green-600 dark:text-green-400 mt-1">
                  Out of 5.0 rating scale
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-purple-700 dark:text-purple-300">Attendance Rate</CardTitle>
                <Calendar className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-purple-800 dark:text-purple-200">
                  {(filteredAttendanceMetrics.reduce((sum, m) => sum + m.avg_attendance_rate, 0) / 
                    Math.max(filteredAttendanceMetrics.length, 1)).toFixed(1)}%
                </div>
                <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                  Last 30 days average
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-950 dark:to-red-900 border-red-200 dark:border-red-800 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-semibold text-red-700 dark:text-red-300">High Risk Employees</CardTitle>
                <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold text-red-800 dark:text-red-200">
                  {filteredBranchMetrics.reduce((sum, m) => sum + m.high_risk_employees, 0)}
                </div>
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                  Require immediate attention
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700">
                <CardTitle className="text-blue-700 dark:text-blue-300">Branch Performance Overview</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">Performance scores across all branches</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={filteredPerformanceMetrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="branch_name" tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }} 
                    />
                    <Bar dataKey="avg_performance_score" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <CardHeader className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700">
                <CardTitle className="text-blue-700 dark:text-blue-300">Retention Rate by Branch</CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">Employee retention across branches</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <ResponsiveContainer width="100%" height={320}>
                  <PieChart>
                    <Pie
                      data={filteredBranchMetrics}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ branch_name, retention_rate }) => `${branch_name}: ${retention_rate.toFixed(1)}%`}
                      outerRadius={90}
                      fill="#3B82F6"
                      dataKey="retention_rate"
                    >
                      {filteredBranchMetrics.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-8 animate-in fade-in duration-500">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-extrabold text-blue-700 dark:text-blue-300">Performance Analytics</h2>
              <p className="text-gray-600 dark:text-gray-300">Detailed performance metrics and trends</p>
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={() => exportToCSV(filteredPerformanceMetrics, "performance_report")} 
                variant="outline" 
                className="group bg-white dark:bg-gray-800 border-2 border-blue-100 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-gray-700 transition-all duration-300 transform hover:scale-105"
              >
                <Download className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300" />
                Export CSV
              </Button>
              <Button 
                onClick={() => exportToHTML("performance")} 
                className="group bg-blue-600 hover:bg-blue-700 text-white transition-all duration-300 transform hover:scale-105"
              >
                <Download className="h-4 w-4 mr-2" />
                Export HTML
              </Button>
            </div>
          </div>

          <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
            <CardHeader>
              <CardTitle className="text-blue-700 dark:text-blue-300">Performance Metrics by Branch</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-50 dark:bg-gray-800">
                    <TableHead className="text-blue-700 dark:text-blue-300">Branch</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Avg Score</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Trend</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Top Performers</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Low Performers</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Need Improvement</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPerformanceMetrics.map((metric) => (
                    <TableRow key={metric.branch_id} className="hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors">
                      <TableCell className="font-medium">{metric.branch_name}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <span>{metric.avg_performance_score.toFixed(1)}</span>
                          <Progress value={metric.avg_performance_score * 20} className="w-16 h-2 bg-blue-100" />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={
                          metric.performance_trend === "Excellent" ? "default" :
                          metric.performance_trend === "Good" ? "secondary" :
                          metric.performance_trend === "Average" ? "outline" : "destructive"
                        } className="transition-all duration-300 transform hover:scale-105">
                          {metric.performance_trend}
                        </Badge>
                      </TableCell>
                      <TableCell>{metric.top_performer_count}</TableCell>
                      <TableCell>{metric.low_performer_count}</TableCell>
                      <TableCell>{metric.performance_improvement_needed}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-8 animate-in fade-in duration-500">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-extrabold text-blue-700 dark:text-blue-300">Attendance Analytics</h2>
              <p className="text-gray-600 dark:text-gray-300">Comprehensive attendance tracking and insights</p>
            </div>
            <div className="flex gap-3">
              <Button 
                onClick={() => exportToCSV(filteredAttendanceMetrics, "attendance_report")} 
                variant="outline" 
                className="group bg-white dark:bg-gray-800 border-2 border-blue-100 dark:border-gray-700 hover:bg-blue-50 dark:hover:bg-gray-700 transition-all duration-300 transform hover:scale-105"
              >
                <Download className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400 group-hover:text-blue-700 dark:group-hover:text-blue-300" />
                Export CSV
              </Button>
              <Button 
                onClick={() => exportToHTML("attendance")} 
                className="group bg-blue-600 hover:bg-blue-700 text-white transition-all duration-300 transform hover:scale-105"
              >
                <Download className="h-4 w-4 mr-2" />
                Export HTML
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <CardHeader>
                <CardTitle className="text-blue-700 dark:text-blue-300">Attendance Rates by Branch</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={filteredAttendanceMetrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="branch_name" tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }} 
                    />
                    <Bar dataKey="avg_attendance_rate" fill="#10B981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <CardHeader>
                <CardTitle className="text-blue-700 dark:text-blue-300">Attendance Issues</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {filteredAttendanceMetrics.map((metric) => (
                    <div key={metric.branch_id} className="border border-blue-100 dark:border-gray-700 rounded-lg p-4 bg-blue-50 dark:bg-gray-700">
                      <h4 className="font-medium text-blue-700 dark:text-blue-300">{metric.branch_name}</h4>
                      <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                        <div>
                          <span className="text-red-600 font-medium">{metric.chronic_absenteeism_count}</span>
                          <p className="text-gray-600 dark:text-gray-300">Chronic Absent</p>
                        </div>
                        <div>
                          <span className="text-green-600 font-medium">{metric.perfect_attendance_count}</span>
                          <p className="text-gray-600 dark:text-gray-300">Perfect Attendance</p>
                        </div>
                        <div>
                          <span className="text-yellow-600 font-medium">{metric.late_arrival_incidents}</span>
                          <p className="text-gray-600 dark:text-gray-300">Late Arrivals</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attrition" className="space-y-8 animate-in fade-in duration-500">
          <div className="flex justify-between items-center">
            <h2 className="text-3xl font-extrabold text-blue-700 dark:text-blue-300">Attrition Risk Analysis</h2>
            <Button 
              onClick={() => exportToCSV(attritionRisk, "attrition_risk_report")} 
              className="group bg-blue-600 hover:bg-blue-700 text-white transition-all duration-300 transform hover:scale-105"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
            <CardHeader>
              <CardTitle className="text-blue-700 dark:text-blue-300">High-Risk Employees</CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-300">Employees with elevated attrition risk requiring immediate attention</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-50 dark:bg-gray-800">
                    <TableHead className="text-blue-700 dark:text-blue-300">Employee</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Department</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Position</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Risk Score</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Key Factors</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Recommendations</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {attritionRisk
                    .filter(emp => emp.risk_score >= 50)
                    .slice(0, 10)
                    .map((employee) => {
                      const risk = getRiskLevel(employee.risk_score);
                      return (
                        <TableRow key={employee.employee_id} className="hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors">
                          <TableCell className="font-medium">{employee.first_name} {employee.last_name}</TableCell>
                          <TableCell>{employee.department_name}</TableCell>
                          <TableCell>{employee.position_title}</TableCell>
                          <TableCell>
                            <Badge variant={risk.color as any} className="transition-all duration-300 transform hover:scale-105">
                              {employee.risk_score}% {risk.level}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {employee.key_factors.filter(Boolean).map((factor, idx) => (
                                <Badge key={idx} variant="outline" className="text-xs border-blue-200 dark:border-gray-700 transition-all duration-300 transform hover:scale-105">
                                  {factor}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-xs truncate">{employee.recommendations}</TableCell>
                        </TableRow>
                      );
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="satisfaction" className="space-y-8 animate-in fade-in duration-500">
          <div className="flex justify-between items-center">
            <h2 className="text-3xl font-extrabold text-blue-700 dark:text-blue-300">Employee Satisfaction</h2>
            <Button 
              onClick={() => exportToCSV(filteredSatisfactionMetrics, "satisfaction_report")} 
              className="group bg-blue-600 hover:bg-blue-700 text-white transition-all duration-300 transform hover:scale-105"
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSatisfactionMetrics.map((metric) => (
              <Card key={metric.branch_id} className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
                <CardHeader>
                  <CardTitle className="text-lg text-blue-700 dark:text-blue-300">{metric.branch_name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-300">Satisfaction Score</span>
                      <span className="font-medium">{metric.satisfaction_score.toFixed(1)}%</span>
                    </div>
                    <Progress value={metric.satisfaction_score} className="mt-1 h-2 bg-blue-100" />
                  </div>
                  
                  <div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-300">Training Participation</span>
                      <span className="font-medium">{metric.training_participation_rate.toFixed(1)}%</span>
                    </div>
                    <Progress value={metric.training_participation_rate} className="mt-1 h-2 bg-blue-100" />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Feedback Received</span>
                      <p className="font-medium">{metric.total_feedback_received}</p>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Positive %</span>
                      <p className="font-medium">{metric.positive_feedback_percentage.toFixed(1)}%</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-8 animate-in fade-in duration-500">
          <div className="flex justify-between items-center">
            <h2 className="text-3xl font-extrabold text-blue-700 dark:text-blue-300">Advanced Analytics</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <CardHeader>
                <CardTitle className="text-blue-700 dark:text-blue-300">Risk Score Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={filteredBranchMetrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="branch_name" tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#4B5563' }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }} 
                    />
                    <Bar dataKey="avg_risk_score" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
              <CardHeader>
                <CardTitle className="text-blue-700 dark:text-blue-300">Employee Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={filteredBranchMetrics}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ branch_name, total_employees }) => `${branch_name}: ${total_employees}`}
                      outerRadius={80}
                      fill="#3B82F6"
                      dataKey="total_employees"
                    >
                      {filteredBranchMetrics.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                      }} 
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card className="shadow-lg hover:shadow-xl transition-all duration-300 border-blue-100 dark:border-gray-700 bg-white dark:bg-gray-800">
            <CardHeader>
              <CardTitle className="text-blue-700 dark:text-blue-300">Comprehensive Branch Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow className="bg-blue-50 dark:bg-gray-800">
                    <TableHead className="text-blue-700 dark:text-blue-300">Branch</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Employees</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Performance</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Attendance</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Risk Score</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Retention</TableHead>
                    <TableHead className="text-blue-700 dark:text-blue-300">Overall Health</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBranchMetrics.map((metric) => {
                    const healthScore = (
                      (metric.avg_performance * 20) + 
                      metric.attendance_rate + 
                      (100 - metric.avg_risk_score) + 
                      metric.retention_rate
                    ) / 4;
                    
                    return (
                      <TableRow key={metric.branch_id} className="hover:bg-blue-50 dark:hover:bg-gray-700 transition-colors">
                        <TableCell className="font-medium">
                          {metric.branch_name}
                          <br />
                          <span className="text-sm text-gray-600 dark:text-gray-300">{metric.branch_location}</span>
                        </TableCell>
                        <TableCell>{metric.total_employees}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <span>{metric.avg_performance.toFixed(1)}</span>
                            <Progress value={metric.avg_performance * 20} className="w-16 h-2 bg-blue-100" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <span>{metric.attendance_rate.toFixed(1)}%</span>
                            <Progress value={metric.attendance_rate} className="w-16 h-2 bg-blue-100" />
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getRiskLevel(metric.avg_risk_score).color as any} className="transition-all duration-300 transform hover:scale-105">
                            {metric.avg_risk_score.toFixed(1)}%
                          </Badge>
                        </TableCell>
                        <TableCell>{metric.retention_rate.toFixed(1)}%</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <span>{healthScore.toFixed(1)}%</span>
                            <Progress value={healthScore} className="w-16 h-2 bg-blue-100" />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}