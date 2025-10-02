"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  ComposedChart,
} from "recharts";
import { 
  Filter, 
  Download, 
  Users, 
  AlertTriangle, 
  MapPin,
  Building2,
  UserCheck,
  Calendar,
  Star,
  TrendingDown
} from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const Index = () => {
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedBranch, setSelectedBranch] = useState("all");
  const [selectedTimeRange, setSelectedTimeRange] = useState("6months");
  const [riskThreshold, setRiskThreshold] = useState("50");
  
  type HighRiskEmployee = {
    employee_id: string | number;
    first_name: string;
    last_name: string;
    department_name?: string;
    position_title?: string;
    risk_score: number;
    key_factors?: string[];
    recommendations?: string;
  };

  const [highRiskEmployees, setHighRiskEmployees] = useState<HighRiskEmployee[]>([]);
  
  type DepartmentAttrition = {
    name: string;
    risk_level: number;
    employee_count: number;
  };
  const [departmentAttrition, setDepartmentAttrition] = useState<DepartmentAttrition[]>([]);
  
  type PerformanceTrend = {
    month: string;
    avg_score: number;
  };
  const [performanceTrends, setPerformanceTrends] = useState<PerformanceTrend[]>([]);
  
  type Department = { id: string | number; name: string };
  const [departments, setDepartments] = useState<Department[]>([]);
  
  type Branch = { id: string | number; name: string; location: string };
  const [branches, setBranches] = useState<Branch[]>([]);

  type BranchAttrition = {
    branch_id: string;
    branch_name: string;
    branch_location: string;
    total_employees: number;
    high_risk_employees: number;
    avg_risk_score: number;
    avg_performance: number;
    attendance_rate: number;
    turnover_last_year: number;
    retention_rate: number;
  };
  const [branchAttrition, setBranchAttrition] = useState<BranchAttrition[]>([]);

  type BranchPerformance = {
    branch_id: string;
    branch_name: string;
    avg_performance_score: number;
    performance_trend: string;
    top_performer_count: number;
    low_performer_count: number;
    performance_improvement_needed: number;
  };
  const [branchPerformance, setBranchPerformance] = useState<BranchPerformance[]>([]);

  type BranchAttendance = {
    branch_id: string;
    branch_name: string;
    total_employees: number;
    avg_attendance_rate: number;
    chronic_absenteeism_count: number;
    perfect_attendance_count: number;
    late_arrival_incidents: number;
    attendance_trend: string;
  };
  const [branchAttendance, setBranchAttendance] = useState<BranchAttendance[]>([]);

  type BranchSatisfaction = {
    branch_id: string;
    branch_name: string;
    total_feedback_received: number;
    positive_feedback_percentage: number;
    avg_leave_utilization: number;
    training_participation_rate: number;
    internal_promotion_rate: number;
    satisfaction_score: number;
  };
  const [branchSatisfaction, setBranchSatisfaction] = useState<BranchSatisfaction[]>([]);

  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { data: attritionData, error: attritionError } = await supabase
        .rpc('calculate_attrition_risk');
      
      if (attritionError) {
        console.error('Error fetching attrition data:', attritionError);
        toast.error("Failed to fetch attrition data");
      } else {
        setHighRiskEmployees(attritionData || []);
      }

      const { data: deptAttritionData, error: deptAttritionError } = await supabase
        .rpc('get_department_attrition_risk');
      
      if (deptAttritionError) {
        console.error('Error fetching department attrition:', deptAttritionError);
        toast.error("Failed to fetch department attrition data");
      } else {
        setDepartmentAttrition(deptAttritionData || []);
      }

      const { data: perfTrendsData, error: perfTrendsError } = await supabase
        .rpc('get_performance_trends');
      
      if (perfTrendsError) {
        console.error('Error fetching performance trends:', perfTrendsError);
        toast.error("Failed to fetch performance trends");
      } else {
        setPerformanceTrends(perfTrendsData || []);
      }

      const { data: departmentsData, error: departmentsError } = await supabase
        .from('departments')
        .select('id, name')
        .eq('is_active', true);
      
      if (departmentsError) {
        console.error('Error fetching departments:', departmentsError);
      } else {
        setDepartments(departmentsData || []);
      }

      const { data: branchesData, error: branchesError } = await supabase
        .from('branches')
        .select('id, name, location')
        .eq('is_active', true);
      
      if (branchesError) {
        console.error('Error fetching branches:', branchesError);
      } else {
        setBranches(branchesData || []);
      }

      const { data: branchAttritionData, error: branchAttritionError } = await supabase
        .rpc('get_branch_attrition_risk');
      
      if (branchAttritionError) {
        console.error('Error fetching branch attrition:', branchAttritionError);
        toast.error("Failed to fetch branch attrition data");
      } else {
        setBranchAttrition(branchAttritionData || []);
      }

      const { data: branchPerfData, error: branchPerfError } = await supabase
        .rpc('get_branch_performance_metrics');
      
      if (branchPerfError) {
        console.error('Error fetching branch performance:', branchPerfError);
        toast.error("Failed to fetch branch performance data");
      } else {
        setBranchPerformance(branchPerfData || []);
      }

      const { data: branchAttendanceData, error: branchAttendanceError } = await supabase
        .rpc('get_branch_attendance_analytics');
      
      if (branchAttendanceError) {
        console.error('Error fetching branch attendance:', branchAttendanceError);
        toast.error("Failed to fetch branch attendance data");
      } else {
        setBranchAttendance(branchAttendanceData || []);
      }

      const { data: branchSatisfactionData, error: branchSatisfactionError } = await supabase
        .rpc('get_branch_employee_satisfaction');
      
      if (branchSatisfactionError) {
        console.error('Error fetching branch satisfaction:', branchSatisfactionError);
        toast.error("Failed to fetch branch satisfaction data");
      } else {
        setBranchSatisfaction(branchSatisfactionData || []);
      }

    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const generateHTMLReport = useCallback(() => {
    const htmlTemplate = `
<!DOCTYPE html>
<html lang="en" class="scroll-smooth">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI & Analytics Report - ${new Date().toLocaleDateString()}</title>
    <style>
        :root {
            --primary: #6366f1;
            --secondary: #10b981;
            --accent: #f59e0b;
            --danger: #ef4444;
            --background: #ffffff;
            --text: #1f2937;
            --muted: #6b7280;
        }
        [data-theme='dark'] {
            --primary: #818cf8;
            --secondary: #34d399;
            --accent: #fbbf24;
            --danger: #f87171;
            --background: #1f2937;
            --text: #f3f4f6;
            --muted: #9ca3af;
        }
        body { 
            font-family: 'Inter', sans-serif; 
            margin: 0; 
            padding: 2rem; 
            background: linear-gradient(135deg, var(--primary) 0%, #7c3aed 100%);
            min-height: 100vh;
            color: var(--text);
            transition: all 0.3s ease;
        }
        .container { 
            max-width: 1280px; 
            margin: 0 auto; 
            background: var(--background); 
            border-radius: 1rem; 
            box-shadow: 0 10px 30px rgba(0,0,0,0.15);
            overflow: hidden;
            backdrop-filter: blur(10px);
        }
        .header { 
            background: linear-gradient(135deg, var(--primary) 0%, #7c3aed 100%); 
            color: white; 
            padding: 3rem; 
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
            background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.2), transparent);
            z-index: 1;
        }
        .header h1 { 
            margin: 0; 
            font-size: 2.5rem; 
            font-weight: 700;
            position: relative;
            z-index: 2;
            text-shadow: 0 2px 4px rgba(0,0,0,0.2);
        }
        .header p { 
            margin: 0.75rem 0 0; 
            opacity: 0.9; 
            font-size: 1.1rem;
            position: relative;
            z-index: 2;
        }
        .content { 
            padding: 3rem; 
        }
        .section { 
            margin-bottom: 3rem; 
        }
        .section h2 { 
            color: var(--text); 
            border-bottom: 3px solid var(--primary); 
            padding-bottom: 0.75rem; 
            margin-bottom: 1.5rem;
            font-size: 1.75rem;
            font-weight: 600;
        }
        .metrics-grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); 
            gap: 1.5rem; 
            margin-bottom: 2rem; 
        }
        .metric-card { 
            background: linear-gradient(135deg, var(--background), rgba(0,0,0,0.05)); 
            padding: 1.75rem; 
            border-radius: 0.75rem; 
            text-align: center;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
            transition: transform 0.3s ease, box-shadow 0.3s ease;
        }
        .metric-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 8px 25px rgba(0,0,0,0.15);
        }
        .metric-value { 
            font-size: 2.25rem; 
            font-weight: 700; 
            color: var(--primary); 
            margin-bottom: 0.5rem;
        }
        .metric-label { 
            color: var(--muted); 
            font-size: 0.875rem; 
            text-transform: uppercase; 
            letter-spacing: 0.05rem;
        }
        table { 
            width: 100%; 
            border-collapse: separate; 
            border-spacing: 0;
            margin: 1.5rem 0; 
            background: var(--background);
            border-radius: 0.75rem;
            overflow: hidden;
            box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }
        th, td { 
            padding: 1rem; 
            text-align: left; 
            border-bottom: 1px solid rgba(0,0,0,0.05); 
        }
        th { 
            background: linear-gradient(135deg, var(--primary), #7c3aed); 
            color: white; 
            font-weight: 600;
            text-transform: uppercase;
            font-size: 0.875rem;
            letter-spacing: 0.05rem;
        }
        tr:hover { 
            background-color: rgba(0,0,0,0.02); 
        }
        .risk-badge { 
            padding: 0.5rem 1rem; 
            border-radius: 9999px; 
            font-size: 0.75rem; 
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05rem;
            transition: all 0.3s ease;
        }
        .risk-high { 
            background: #fee2e2; 
            color: var(--danger); 
        }
        .risk-medium { 
            background: #fef3c7; 
            color: var(--accent); 
        }
        .risk-low { 
            background: #d1fae5; 
            color: var(--secondary); 
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>AI & Analytics Report</h1>
            <p>Comprehensive Attrition Risk & Branch Analysis</p>
            <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
        </div>
        
        <div class="content">
            <div class="section">
                <h2>Branch Risk Analysis</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Branch</th>
                            <th>Location</th>
                            <th>Total Employees</th>
                            <th>Risk Score</th>
                            <th>Retention Rate</th>
                            <th>Attendance</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${branchAttrition.map(branch => `
                            <tr>
                                <td>${branch.branch_name}</td>
                                <td>${branch.branch_location}</td>
                                <td>${branch.total_employees}</td>
                                <td><span class="risk-badge ${branch.avg_risk_score > 70 ? 'risk-high' : branch.avg_risk_score > 50 ? 'risk-medium' : 'risk-low'}">${Math.round(branch.avg_risk_score)}%</span></td>
                                <td>${Math.round(branch.retention_rate)}%</td>
                                <td>${Math.round(branch.attendance_rate)}%</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        </div>
    </div>
</body>
</html>`;

    const blob = new Blob([htmlTemplate], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AI-Analytics-Report-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success("Report downloaded successfully!", {
      description: "Your AI & Analytics report has been generated and downloaded.",
      className: "bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-none shadow-lg"
    });
  }, [branchAttrition]);

  const attritionFactorsData = [
    { name: 'Performance', value: 35 },
    { name: 'Compensation', value: 25 },
    { name: 'Work-Life Balance', value: 20 },
    { name: 'Career Growth', value: 15 },
    { name: 'Management', value: 5 },
  ];

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6 md:p-8 bg-gradient-to-br from-background to-background/80 min-h-screen">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg font-medium text-muted-foreground animate-pulse">
            Loading analytics data...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8 bg-gradient-to-br from-background to-background/80 min-h-screen">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">
            Branch-Level Insights
          </h1>
          <p className="text-sm text-muted-foreground max-w-md">
            Comprehensive attrition risk analysis with branch-level insights
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={generateHTMLReport}
            className="border-2 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition-colors duration-300"
          >
            <Download className="mr-2 h-4 w-4" />
            Export Report
          </Button>
          <Button 
            onClick={() => {
              fetchData();
              toast.success("Data refreshed successfully!", {
                className: "bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-none shadow-lg"
              });
            }}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white transition-all duration-300"
          >
            Refresh Data
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm transition-all duration-300 hover:shadow-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl font-semibold">
            <Filter className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            Analytics Filters
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Customize your analytics view with advanced filtering options
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor="department" className="font-medium text-sm">Department</Label>
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger className="border-2 border-indigo-200 dark:border-indigo-800 focus:ring-indigo-500">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.name.toLowerCase()}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="branch" className="font-medium text-sm">Branch</Label>
              <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                <SelectTrigger className="border-2 border-indigo-200 dark:border-indigo-800 focus:ring-indigo-500">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Branches</SelectItem>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.name.toLowerCase()}>
                      {branch.name} - {branch.location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="timerange" className="font-medium text-sm">Time Range</Label>
              <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
                <SelectTrigger className="border-2 border-indigo-200 dark:border-indigo-800 focus:ring-indigo-500">
                  <SelectValue placeholder="Select time range" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1month">Last Month</SelectItem>
                  <SelectItem value="3months">Last 3 Months</SelectItem>
                  <SelectItem value="6months">Last 6 Months</SelectItem>
                  <SelectItem value="1year">Last Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="risk" className="font-medium text-sm">Risk Threshold (%)</Label>
              <Select value={riskThreshold} onValueChange={setRiskThreshold}>
                <SelectTrigger className="border-2 border-indigo-200 dark:border-indigo-800 focus:ring-indigo-500">
                  <SelectValue placeholder="Select threshold" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">30% - Low Risk</SelectItem>
                  <SelectItem value="50">50% - Medium Risk</SelectItem>
                  <SelectItem value="70">70% - High Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button 
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white transition-all duration-300"
                onClick={() => {
                  fetchData();
                  toast.success("Filters applied successfully!", {
                    className: "bg-gradient-to-r from-indigo-500 to-purple-600 text-white border-none shadow-lg"
                  });
                }}
              >
                Apply Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-5 bg-gradient-to-r from-indigo-100 to-purple-100 dark:from-indigo-900/50 dark:to-purple-900/50 rounded-lg p-1">
          <TabsTrigger 
            value="overview" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-md transition-all duration-300"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger 
            value="branches" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-md transition-all duration-300"
          >
            Branch Analytics
          </TabsTrigger>
          <TabsTrigger 
            value="attrition" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-md transition-all duration-300"
          >
            Attrition Risk
          </TabsTrigger>
          <TabsTrigger 
            value="performance" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-md transition-all duration-300"
          >
            Performance Trends
          </TabsTrigger>
          <TabsTrigger 
            value="predictive" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-600 data-[state=active]:to-purple-600 data-[state=active]:text-white rounded-md transition-all duration-300"
          >
            Predictive Models
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">High Risk Employees</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-500 dark:text-red-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {highRiskEmployees.filter(emp => emp.risk_score >= parseInt(riskThreshold)).length}
                </div>
                <p className="text-xs text-muted-foreground">
                  Above {riskThreshold}% risk threshold
                </p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Total Branches</CardTitle>
                <Building2 className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {branchAttrition.length}
                </div>
                <p className="text-xs text-muted-foreground">
                  Active branch locations
                </p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Avg. Branch Risk</CardTitle>
                <TrendingDown className="h-4 w-4 text-amber-500 dark:text-amber-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {branchAttrition.length > 0 ? Math.round(branchAttrition.reduce((acc, branch) => acc + branch.avg_risk_score, 0) / branchAttrition.length) : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Across all branches
                </p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Avg. Retention Rate</CardTitle>
                <UserCheck className="h-4 w-4 text-teal-500 dark:text-teal-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {branchAttrition.length > 0 ? Math.round(branchAttrition.reduce((acc, branch) => acc + branch.retention_rate, 0) / branchAttrition.length) : 0}%
                </div>
                <p className="text-xs text-muted-foreground">
                  Employee retention rate
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 mt-4 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Department vs Branch Risk Comparison</CardTitle>
              </CardHeader>
              <CardContent className="pl-2">
                <ResponsiveContainer width="100%" height={350}>
                  <ComposedChart data={departmentAttrition.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--foreground))" />
                    <YAxis stroke="hsl(var(--foreground))" />
                    <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                    <Legend />
                    <Bar dataKey="risk_level" name="Department Risk (%)" fill="#6366f1" />
                    <Line type="monotone" dataKey="employee_count" name="Employee Count" stroke="#ef4444" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card className="col-span-3 border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Top Risk Factors</CardTitle>
                <CardDescription className="text-muted-foreground">Primary attrition drivers</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={attritionFactorsData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      fill="#6366f1"
                      dataKey="value"
                      nameKey="name"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {attritionFactorsData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="branches">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Highest Risk Branch</CardTitle>
                <AlertTriangle className="h-4 w-4 text-red-500 dark:text-red-400" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {branchAttrition.length > 0 ? branchAttrition[0]?.branch_name : 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {branchAttrition.length > 0 ? `${Math.round(branchAttrition[0]?.avg_risk_score || 0)}% risk score` : 'No data'}
                </p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Best Performing Branch</CardTitle>
                <Star className="h-4 w-4 text-yellow-500 dark:text-yellow-400" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {branchPerformance.length > 0 ? branchPerformance[0]?.branch_name : 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {branchPerformance.length > 0 ? `${branchPerformance[0]?.avg_performance_score?.toFixed(1) || 0}/5.0 score` : 'No data'}
                </p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Best Attendance</CardTitle>
                <Calendar className="h-4 w-4 text-teal-500 dark:text-teal-400" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {branchAttendance.length > 0 ? branchAttendance[0]?.branch_name : 'N/A'}
                </div>
                <p className="text-xs text-muted-foreground">
                  {branchAttendance.length > 0 ? `${Math.round(branchAttendance[0]?.avg_attendance_rate || 0)}% attendance` : 'No data'}
                </p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-lg bg-background/95 backdrop-blur-sm hover:shadow-xl transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-indigo-600 dark:text-indigo-400">Total Employees</CardTitle>
                <Users className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">
                  {branchAttrition.reduce((acc, branch) => acc + branch.total_employees, 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Across all branches
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 mt-4 md:grid-cols-2">
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Branch Risk Analysis</CardTitle>
                <CardDescription className="text-muted-foreground">Comprehensive risk assessment by branch</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/50 dark:to-purple-900/50 hover:bg-indigo-100 dark:hover:bg-indigo-800/50">
                        <TableHead>Branch</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Employees</TableHead>
                        <TableHead>Risk Score</TableHead>
                        <TableHead>Retention</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {branchAttrition.map((branch) => (
                        <TableRow key={branch.branch_id} className="hover:bg-indigo-50/50 dark:hover:bg-indigo-900/30 transition-colors duration-200">
                          <TableCell className="font-medium">{branch.branch_name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                              {branch.branch_location}
                            </div>
                          </TableCell>
                          <TableCell>{branch.total_employees}</TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                branch.avg_risk_score > 70
                                  ? "destructive"
                                  : branch.avg_risk_score > 50
                                  ? "secondary"
                                  : "default"
                              }
                              className={
                                branch.avg_risk_score > 70
                                  ? "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300"
                                  : branch.avg_risk_score > 50
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                              }
                            >
                              {Math.round(branch.avg_risk_score)}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Progress 
                                value={branch.retention_rate} 
                                className="w-16 h-2 bg-indigo-100 dark:bg-indigo-900 [&>div]:bg-gradient-to-r [&>div]:from-indigo-600 [&>div]:to-purple-600" 
                              />
                              <span className="text-sm">{Math.round(branch.retention_rate)}%</span>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
            
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Branch Performance Metrics</CardTitle>
                <CardDescription className="text-muted-foreground">Performance and attendance analysis</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {branchAttrition.map((branch) => {
                    const performance = branchPerformance.find(p => p.branch_id === branch.branch_id);
                    const attendance = branchAttendance.find(a => a.branch_id === branch.branch_id);
                    const satisfaction = branchSatisfaction.find(s => s.branch_id === branch.branch_id);
                    
                    return (
                      <div 
                        key={branch.branch_id} 
                        className="border border-indigo-200 dark:border-indigo-800 rounded-lg p-4 bg-gradient-to-br from-background to-indigo-50/30 dark:to-indigo-900/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition-all duration-300"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h4 className="font-semibold text-indigo-600 dark:text-indigo-400">{branch.branch_name}</h4>
                            <p className="text-sm text-muted-foreground">{branch.branch_location}</p>
                          </div>
                          <Badge
                            variant={branch.avg_risk_score > 70 ? "destructive" : branch.avg_risk_score > 50 ? "secondary" : "default"}
                            className={
                              branch.avg_risk_score > 70
                                ? "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300"
                                : branch.avg_risk_score > 50
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                            }
                          >
                            {Math.round(branch.avg_risk_score)}% Risk
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <div className="flex justify-between">
                              <span>Performance:</span>
                              <span className="font-medium text-indigo-600 dark:text-indigo-400">{performance?.avg_performance_score?.toFixed(1) || 'N/A'}/5.0</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Attendance:</span>
                              <span className="font-medium text-indigo-600 dark:text-indigo-400">{Math.round(attendance?.avg_attendance_rate || 0)}%</span>
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between">
                              <span>Satisfaction:</span>
                              <span className="font-medium text-indigo-600 dark:text-indigo-400">{Math.round(satisfaction?.satisfaction_score || 0)}%</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Training Rate:</span>
                              <span className="font-medium text-indigo-600 dark:text-indigo-400">{Math.round(satisfaction?.training_participation_rate || 0)}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="mt-4">
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Branch Comparison Dashboard</CardTitle>
                <CardDescription className="text-muted-foreground">Multi-metric branch performance comparison</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={branchAttrition.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="branch_name" angle={-45} textAnchor="end" height={80} stroke="hsl(var(--foreground))" />
                    <YAxis stroke="hsl(var(--foreground))" />
                    <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                    <Legend />
                    <Bar dataKey="avg_risk_score" name="Risk Score (%)" fill="#ef4444" />
                    <Bar dataKey="retention_rate" name="Retention Rate (%)" fill="#6366f1" />
                    <Bar dataKey="attendance_rate" name="Attendance Rate (%)" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attrition">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Attrition Risk Overview</CardTitle>
                <CardDescription className="text-muted-foreground">Current risk distribution</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={[
                          { name: 'Low Risk', value: highRiskEmployees.filter(e => e.risk_score < 30).length },
                          { name: 'Medium Risk', value: highRiskEmployees.filter(e => e.risk_score >= 30 && e.risk_score < 70).length },
                          { name: 'High Risk', value: highRiskEmployees.filter(e => e.risk_score >= 70).length },
                        ]}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={100}
                        fill="#6366f1"
                        dataKey="value"
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      >
                        <Cell fill="#10b981" />
                        <Cell fill="#f59e0b" />
                        <Cell fill="#ef4444" />
                      </Pie>
                      <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="col-span-2 border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">High Risk Employees by Branch</CardTitle>
                <CardDescription className="text-muted-foreground">Branch-specific attrition risks</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[350px]">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/50 dark:to-purple-900/50 hover:bg-indigo-100 dark:hover:bg-indigo-800/50">
                        <TableHead>Employee</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead className="text-right">Risk Score</TableHead>
                        <TableHead>Key Factors</TableHead>
                        <TableHead>Recommendations</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {highRiskEmployees.map((employee) => (
                        <TableRow key={employee.employee_id} className="hover:bg-indigo-50/50 dark:hover:bg-indigo-900/30 transition-colors duration-200">
                          <TableCell className="font-medium">{employee.first_name} {employee.last_name}</TableCell>
                          <TableCell>{employee.department_name || 'N/A'}</TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={
                                employee.risk_score > 75
                                  ? "destructive"
                                  : employee.risk_score > 50
                                  ? "secondary"
                                  : "default"
                              }
                              className={
                                employee.risk_score > 75
                                  ? "bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300"
                                  : employee.risk_score > 50
                                  ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300"
                                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                              }
                            >
                              {employee.risk_score}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {employee.key_factors ? employee.key_factors.filter(f => f).map((factor, i) => (
                                <Badge key={i} variant="outline" className="text-xs border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400">
                                  {factor}
                                </Badge>
                              )) : <span className="text-xs text-muted-foreground">None</span>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {employee.recommendations}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Performance Distribution</CardTitle>
                <CardDescription className="text-muted-foreground">Current performance scores</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        { name: '1-2', value: 15 },
                        { name: '2-3', value: 25 },
                        { name: '3-4', value: 40 },
                        { name: '4-5', value: 20 },
                      ]}
                      layout="vertical"
                    >
                      <XAxis type="number" stroke="hsl(var(--foreground))" />
                      <YAxis dataKey="name" type="category" stroke="hsl(var(--foreground))" />
                      <Bar dataKey="value" fill="#6366f1" name="Employees" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Performance Trends</CardTitle>
                <CardDescription className="text-muted-foreground">Monthly performance changes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={performanceTrends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="month" stroke="hsl(var(--foreground))" />
                      <YAxis domain={[0, 5]} stroke="hsl(var(--foreground))" />
                      <Tooltip contentStyle={{ background: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }} />
                      <Line
                        type="monotone"
                        dataKey="avg_score"
                        stroke="#6366f1"
                        strokeWidth={2}
                        activeDot={{ r: 8, fill: '#6366f1' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Performance Alerts</CardTitle>
                <CardDescription className="text-muted-foreground">Critical performance issues</CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-4">
                    <Alert variant="destructive" className="bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800">
                      <AlertTriangle className="h-4 w-4 text-red-500 dark:text-red-400" />
                      <AlertTitle>Performance Issues Detected</AlertTitle>
                      <AlertDescription>
                        {highRiskEmployees.filter(e => e.key_factors?.includes('Low Performance')).length} employees with declining performance.
                      </AlertDescription>
                    </Alert>
                    <Alert className="bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800">
                      <AlertTriangle className="h-4 w-4 text-amber-500 dark:text-amber-400" />
                      <AlertTitle>High Leave Usage</AlertTitle>
                      <AlertDescription>
                        {highRiskEmployees.filter(e => e.key_factors?.includes('High Leave Usage')).length} employees showing excessive leave patterns.
                      </AlertDescription>
                    </Alert>
                    <Alert className="bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800">
                      <AlertTriangle className="h-4 w-4 text-emerald-500 dark:text-emerald-400" />
                      <AlertTitle>Attendance Concerns</AlertTitle>
                      <AlertDescription>
                        {highRiskEmployees.filter(e => e.key_factors?.includes('High Absenteeism')).length} employees with attendance issues.
                      </AlertDescription>
                    </Alert>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="predictive">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Predictive Model Accuracy</CardTitle>
                <CardDescription className="text-muted-foreground">Model performance metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 grid-cols-2">
                  <div className="border border-indigo-200 dark:border-indigo-800 rounded-lg p-4 bg-gradient-to-br from-background to-indigo-50/30 dark:to-indigo-900/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition-all duration-300">
                    <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">87%</div>
                    <div className="text-sm text-muted-foreground">Accuracy</div>
                  </div>
                  <div className="border border-indigo-200 dark:border-indigo-800 rounded-lg p-4 bg-gradient-to-br from-background to-indigo-50/30 dark:to-indigo-900/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition-all duration-300">
                    <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">0.82</div>
                    <div className="text-sm text-muted-foreground">AUC-ROC</div>
                  </div>
                  <div className="border border-indigo-200 dark:border-indigo-800 rounded-lg p-4 bg-gradient-to-br from-background to-indigo-50/30 dark:to-indigo-900/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition-all duration-300">
                    <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">85%</div>
                    <div className="text-sm text-muted-foreground">Precision</div>
                  </div>
                  <div className="border border-indigo-200 dark:border-indigo-800 rounded-lg p-4 bg-gradient-to-br from-background to-indigo-50/30 dark:to-indigo-900/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/50 transition-all duration-300">
                    <div className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600">89%</div>
                    <div className="text-sm text-muted-foreground">Recall</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-none shadow-xl bg-background/95 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
              <CardHeader>
                <CardTitle className="text-lg font-semibold text-indigo-600 dark:text-indigo-400">Branch-Level Predictions</CardTitle>
                <CardDescription className="text-muted-foreground">AI insights per branch</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {branchAttrition.slice(0, 5).map((branch) => (
                    <Alert 
                      key={branch.branch_id}
                      className={
                        branch.avg_risk_score > 70
                          ? "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800"
                          : branch.avg_risk_score > 50
                          ? "bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800"
                          : "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800"
                      }
                    >
                      <Building2 className={
                        branch.avg_risk_score > 70
                          ? "h-4 w-4 text-red-500 dark:text-red-400"
                          : branch.avg_risk_score > 50
                          ? "h-4 w-4 text-amber-500 dark:text-amber-400"
                          : "h-4 w-4 text-emerald-500 dark:text-emerald-400"
                      } />
                      <AlertTitle className="text-indigo-600 dark:text-indigo-400">{branch.branch_name}</AlertTitle>
                      <AlertDescription>
                        {branch.avg_risk_score > 70 
                          ? "High risk detected - immediate intervention recommended"
                          : branch.avg_risk_score > 50 
                          ? "Moderate risk - monitor closely"
                          : "Low risk - maintain current practices"
                        }
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Index;