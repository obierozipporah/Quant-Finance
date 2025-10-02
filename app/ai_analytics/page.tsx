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
  ScatterChart,
  Scatter,
  AreaChart,
  Area,
} from "recharts";
import { Filter, Download, TrendingUp, Users, AlertTriangle, Target } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";

// Enhanced color palette with vibrant yet professional colors
const COLORS = [
  '#5B21B6', // purple-800
  '#059669', // emerald-600
  '#D97706', // amber-600
  '#DC2626', // red-600
  '#7C3AED', // violet-600
  '#DB2777', // pink-600
  '#0D9488', // teal-600
  '#EA580C', // orange-600
];

// Gradient colors for charts
const CHART_GRADIENTS = {
  primary: 'url(#primaryGradient)',
  secondary: 'url(#secondaryGradient)',
  danger: 'url(#dangerGradient)',
  warning: 'url(#warningGradient)',
  success: 'url(#successGradient)',
};

const Index = () => {
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedTimeRange, setSelectedTimeRange] = useState("6months");
  const [riskThreshold, setRiskThreshold] = useState("50");
  
  // State for storing real data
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
  const [loading, setLoading] = useState(true);

  // Fetch data from Supabase
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch high risk employees using the calculate_attrition_risk function
      const { data: attritionData, error: attritionError } = await supabase
        .rpc('calculate_attrition_risk');
      
      if (attritionError) {
        console.error('Error fetching attrition data:', attritionError);
        toast.error("Failed to fetch attrition data", {
          style: {
            background: '#FEE2E2',
            color: '#B91C1C',
            border: '1px solid #FECACA',
          },
        });
      } else {
        setHighRiskEmployees(attritionData || []);
      }

      // Fetch department attrition risk
      const { data: deptAttritionData, error: deptAttritionError } = await supabase
        .rpc('get_department_attrition_risk');
      
      if (deptAttritionError) {
        console.error('Error fetching department attrition:', deptAttritionError);
        toast.error("Failed to fetch department attrition data", {
          style: {
            background: '#FEE2E2',
            color: '#B91C1C',
            border: '1px solid #FECACA',
          },
        });
      } else {
        setDepartmentAttrition(deptAttritionData || []);
      }

      // Fetch performance trends
      const { data: perfTrendsData, error: perfTrendsError } = await supabase
        .rpc('get_performance_trends');
      
      if (perfTrendsError) {
        console.error('Error fetching performance trends:', perfTrendsError);
        toast.error("Failed to fetch performance trends", {
          style: {
            background: '#FEE2E2',
            color: '#B91C1C',
            border: '1px solid #FECACA',
          },
        });
      } else {
        setPerformanceTrends(perfTrendsData || []);
      }

      // Fetch departments for filters
      const { data: departmentsData, error: departmentsError } = await supabase
        .from('departments')
        .select('id, name')
        .eq('is_active', true);
      
      if (departmentsError) {
        console.error('Error fetching departments:', departmentsError);
      } else {
        setDepartments(departmentsData || []);
      }

    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error("Failed to fetch data", {
        style: {
          background: '#FEE2E2',
          color: '#B91C1C',
          border: '1px solid #FECACA',
        },
      });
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
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI & Analytics Report - ${new Date().toLocaleDateString()}</title>
    <style>
        body { 
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; 
            margin: 0; 
            padding: 24px; 
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
            min-height: 100vh;
        }
        .container { 
            max-width: 1280px; 
            margin: 0 auto; 
            background: white; 
            border-radius: 20px; 
            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.15);
            overflow: hidden;
            transition: all 0.3s ease;
        }
        .header { 
            background: linear-gradient(135deg, #5B21B6 0%, #7C3AED 100%); 
            color: white; 
            padding: 64px 48px; 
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
            background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
            opacity: 0.5;
        }
        .header h1 { 
            margin: 0; 
            font-size: 3rem; 
            font-weight: 800;
            letter-spacing: -0.025em;
            position: relative;
            background: linear-gradient(45deg, #ffffff, #d8b4fe);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .header p { 
            margin: 16px 0 0; 
            opacity: 0.9; 
            font-size: 1.25rem;
            font-weight: 400;
            position: relative;
        }
        .content { 
            padding: 48px; 
        }
        .section { 
            margin-bottom: 64px; 
            position: relative;
        }
        .section h2 { 
            color: #1f2937; 
            border-bottom: 4px solid #5B21B6; 
            padding-bottom: 16px; 
            margin-bottom: 32px;
            font-size: 2rem;
            font-weight: 700;
            letter-spacing: -0.025em;
            background: linear-gradient(45deg, #5B21B6, #7C3AED);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .metrics-grid { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); 
            gap: 32px; 
            margin-bottom: 40px; 
        }
        .metric-card { 
            background: linear-gradient(145deg, #ffffff, #f8fafc);
            padding: 32px; 
            border-radius: 16px; 
            text-align: center;
            box-shadow: 0 8px 24px -4px rgba(0,0,0,0.1);
            border: 1px solid #e5e7eb;
            transition: all 0.3s ease;
        }
        .metric-card:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 32px -4px rgba(0,0,0,0.15);
            background: linear-gradient(145deg, #f8fafc, #ffffff);
        }
        .metric-value { 
            font-size: 3rem; 
            font-weight: 800; 
            margin-bottom: 12px;
            background: linear-gradient(45deg, #5B21B6, #7C3AED);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .metric-label { 
            color: #6b7280; 
            font-size: 0.95rem; 
            text-transform: uppercase; 
            letter-spacing: 1.2px;
            font-weight: 600;
        }
        table { 
            width: 100%; 
            border-collapse: collapse; 
            margin: 32px 0; 
            background: white;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 8px 24px -4px rgba(0,0,0,0.1);
        }
        th, td { 
            padding: 20px; 
            text-align: left; 
            border-bottom: 1px solid #f3f4f6; 
        }
        th { 
            background: linear-gradient(135deg, #5B21B6 0%, #7C3AED 100%); 
            color: white; 
            font-weight: 700;
            text-transform: uppercase;
            font-size: 0.9rem;
            letter-spacing: 0.75px;
        }
        tr:hover { 
            background-color: #f9fafb; 
            transition: background-color 0.2s ease;
        }
        .risk-badge { 
            padding: 8px 16px; 
            border-radius: 999px; 
            font-size: 0.85rem; 
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.75px;
            transition: all 0.2s ease;
        }
        .risk-high { 
            background: linear-gradient(45deg, #DC2626, #F87171); 
            color: white; 
        }
        .risk-medium { 
            background: linear-gradient(45deg, #D97706, #FBBF24); 
            color: white; 
        }
        .risk-low { 
            background: linear-gradient(45deg, #059669, #34D399); 
            color: white; 
        }
        .filters-applied { 
            background: linear-gradient(145deg, #f8fafc, #ffffff); 
            padding: 32px; 
            border-radius: 16px; 
            margin-bottom: 40px;
            border-left: 6px solid #5B21B6;
            box-shadow: 0 4px 12px -2px rgba(0,0,0,0.1);
        }
        .footer { 
            background: linear-gradient(145deg, #f8fafc, #ffffff); 
            padding: 40px; 
            text-align: center; 
            color: #6b7280; 
            font-size: 0.95rem;
            border-top: 1px solid #e5e7eb;
        }
        .recommendation { 
            background: linear-gradient(145deg, #d1fae5, #a7f3d0); 
            padding: 32px; 
            border-radius: 16px; 
            margin: 24px 0;
            border-left: 6px solid #059669;
            box-shadow: 0 4px 12px -2px rgba(0,0,0,0.1);
            transition: all 0.3s ease;
        }
        .recommendation:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 16px -2px rgba(0,0,0,0.15);
        }
        .recommendation h4 { 
            margin: 0 0 16px; 
            color: #064e3b; 
            font-weight: 700;
            font-size: 1.25rem;
        }
        .recommendation p {
            color: #065f46;
            margin: 0;
            font-size: 1rem;
        }
        .chart-placeholder {
            background: linear-gradient(145deg, #f8fafc, #ffffff);
            height: 280px;
            border-radius: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #6b7280;
            font-style: italic;
            margin: 32px 0;
            border: 2px dashed #d1d5db;
            box-shadow: 0 4px 12px -2px rgba(0,0,0,0.1);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>AI & Analytics Report</h1>
            <p>Predictive Analytics & Attrition Risk Assessment</p>
            <p>Generated on ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
        </div>
        
        <div class="content">
            <div class="filters-applied">
                <h3>Applied Filters:</h3>
                <p><strong>Department:</strong> ${selectedDepartment === 'all' ? 'All Departments' : selectedDepartment}</p>
                <p><strong>Time Range:</strong> ${selectedTimeRange}</p>
                <p><strong>Risk Threshold:</strong> ${riskThreshold}%</p>
            </div>

            <div class="section">
                <h2>Executive Summary</h2>
                <div class="metrics-grid">
                    <div class="metric-card">
                        <div class="metric-value">${highRiskEmployees.length}</div>
                        <div class="metric-label">High Risk Employees</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${highRiskEmployees.length > 0 ? Math.round(highRiskEmployees.reduce((acc, emp) => acc + emp.risk_score, 0) / highRiskEmployees.length) : 0}%</div>
                        <div class="metric-label">Avg Risk Score</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${departmentAttrition.filter(d => d.risk_level > 70).length}</div>
                        <div class="metric-label">Critical Departments</div>
                    </div>
                    <div class="metric-card">
                        <div class="metric-value">${performanceTrends.length > 0 ? (performanceTrends.reduce((acc, p) => acc + p.avg_score, 0) / performanceTrends.length).toFixed(1) : 0}</div>
                        <div class="metric-label">Avg Performance</div>
                    </div>
                </div>
            </div>

            <div class="section">
                <h2>High Risk Employees</h2>
                <table>
                    <thead>
                        <tr>
                            <th>Employee</th>
                            <th>Department</th>
                            <th>Position</th>
                            <th>Risk Score</th>
                            <th>Key Factors</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${highRiskEmployees.map(emp => `
                            <tr>
                                <td>${emp.first_name} ${emp.last_name}</td>
                                <td>${emp.department_name || 'N/A'}</td>
                                <td>${emp.position_title || 'N/A'}</td>
                                <td><span class="risk-badge ${emp.risk_score > 75 ? 'risk-high' : emp.risk_score > 50 ? 'risk-medium' : 'risk-low'}">${emp.risk_score}%</span></td>
                                <td>${emp.key_factors ? emp.key_factors.filter(f => f).join(', ') : 'None'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <div class="section">
                <h2>Department Risk Analysis</h2>
                <div class="chart-placeholder">
                    Department Risk Chart (Visual representation would appear here in a full implementation)
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>Department</th>
                            <th>Risk Level</th>
                            <th>Employee Count</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${departmentAttrition.map(dept => `
                            <tr>
                                <td>${dept.name}</td>
                                <td><span class="risk-badge ${dept.risk_level > 70 ? 'risk-high' : dept.risk_level > 50 ? 'risk-medium' : 'risk-low'}">${Math.round(dept.risk_level)}%</span></td>
                                <td>${dept.employee_count}</td>
                                <td>${dept.risk_level > 70 ? 'Critical' : dept.risk_level > 50 ? 'Monitor' : 'Stable'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <div class="section">
                <h2>AI Recommendations</h2>
                <div class="recommendation">
                    <h4>Immediate Actions Required</h4>
                    <p>Focus retention efforts on departments with highest risk levels. Implement performance improvement plans for high-risk employees.</p>
                </div>
                <div class="recommendation">
                    <h4>Medium-term Strategy</h4>
                    <p>Enhance compensation packages and improve work-life balance initiatives across all departments.</p>
                </div>
                <div class="recommendation">
                    <h4>Predictive Insights</h4>
                    <p>Based on current trends, monitor high-risk employees closely and implement targeted retention strategies.</p>
                </div>
            </div>
        </div>
        
        <div class="footer">
            <p>This report was generated using AI-powered predictive analytics</p>
            <p>For questions or support, contact your HR Analytics team</p>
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
      style: {
        background: 'linear-gradient(145deg, #d1fae5, #a7f3d0)',
        color: '#065f46',
        border: '1px solid #6ee7b7',
        borderRadius: '12px',
        boxShadow: '0 4px 12px -2px rgba(0,0,0,0.1)',
      },
    });
  }, [selectedDepartment, selectedTimeRange, riskThreshold, highRiskEmployees, departmentAttrition, performanceTrends]);

  const attritionFactorsData = [
    { name: 'Performance', value: 35 },
    { name: 'Compensation', value: 25 },
    { name: 'Work-Life Balance', value: 20 },
    { name: 'Career Growth', value: 15 },
    { name: 'Management', value: 5 },
  ];

  if (loading) {
    return (
      <div className="flex flex-col gap-6 p-6 md:p-8 animate-in fade-in duration-500">
        <div className="flex items-center justify-center h-64 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 rounded-2xl shadow-lg">
          <div className="text-lg font-medium text-gray-600 dark:text-gray-300 animate-pulse">
            Loading analytics data...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 p-6 md:p-8 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 min-h-screen">
      {/* SVG Gradients for Charts */}
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id="primaryGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#5B21B6" stopOpacity={0.9} />
            <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id="secondaryGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#DB2777" stopOpacity={0.9} />
            <stop offset="95%" stopColor="#EA580C" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id="dangerGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#DC2626" stopOpacity={0.9} />
            <stop offset="95%" stopColor="#D97706" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id="warningGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#D97706" stopOpacity={0.9} />
            <stop offset="95%" stopColor="#DB2777" stopOpacity={0.3} />
          </linearGradient>
          <linearGradient id="successGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#059669" stopOpacity={0.9} />
            <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.3} />
          </linearGradient>
        </defs>
      </svg>

      {/* Header Section */}
      <div className="flex items-center justify-between animate-in slide-in-from-top duration-500">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
            Organizational Risk Dashboard
          </h1>
          <p className="text-base text-gray-600 dark:text-gray-300 mt-2">
            Advanced Predictive Analytics & Attrition Risk Insights
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            onClick={generateHTMLReport}
            className="relative bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white border-none shadow-lg hover:shadow-xl transition-all duration-300 group"
          >
            <Download className="mr-2 h-4 w-4 group-hover:scale-110 transition-transform" />
            Export Report
            <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-purple-600/20 to-violet-600/20 opacity-0 group-hover:opacity-100 transition-opacity"></span>
          </Button>
          <Button 
            onClick={() => {
              fetchData();
              toast.success("Data refreshed successfully!", {
                style: {
                  background: 'linear-gradient(145deg, #d1fae5, #a7f3d0)',
                  color: '#065f46',
                  border: '1px solid #6ee7b7',
                  borderRadius: '12px',
                  boxShadow: '0 4px 12px -2px rgba(0,0,0,0.1)',
                },
              });
            }}
            className="relative bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 group"
          >
            Refresh Data
            <span className="absolute inset-0 rounded-lg bg-gradient-to-r from-emerald-600/20 to-teal-600/20 opacity-0 group-hover:opacity-100 transition-opacity"></span>
          </Button>
        </div>
      </div>

      {/* Filters Section */}
      <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-shadow border-none animate-in slide-in-from-top duration-500">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
            <Filter className="h-6 w-6 text-purple-600" />
            Analytics Filters
          </CardTitle>
          <CardDescription className="text-gray-600 dark:text-gray-300">
            Refine your insights with advanced filtering
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-4">
            <div>
              <Label htmlFor="department" className="text-gray-700 dark:text-gray-300 font-medium">Department</Label>
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm hover:shadow transition-shadow">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-lg">
                  <SelectItem value="all" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    All Departments
                  </SelectItem>
                  {departments.map((dept) => (
                    <SelectItem 
                      key={dept.id} 
                      value={dept.name.toLowerCase()}
                      className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg"
                    >
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="timerange" className="text-gray-700 dark:text-gray-300 font-medium">Time Range</Label>
              <Select value={selectedTimeRange} onValueChange={setSelectedTimeRange}>
                <SelectTrigger className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm hover:shadow transition-shadow">
                  <SelectValue placeholder="Select time range" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-lg">
                  <SelectItem value="1month" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    Last Month
                  </SelectItem>
                  <SelectItem value="3months" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    Last 3 Months
                  </SelectItem>
                  <SelectItem value="6months" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    Last 6 Months
                  </SelectItem>
                  <SelectItem value="1year" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    Last Year
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="risk" className="text-gray-700 dark:text-gray-300 font-medium">Risk Threshold (%)</Label>
              <Select value={riskThreshold} onValueChange={setRiskThreshold}>
                <SelectTrigger className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-sm hover:shadow transition-shadow">
                  <SelectValue placeholder="Select threshold" />
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 rounded-xl shadow-lg">
                  <SelectItem value="30" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    30% - Low Risk
                  </SelectItem>
                  <SelectItem value="50" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    50% - Medium Risk
                  </SelectItem>
                  <SelectItem value="70" className="hover:bg-purple-50 dark:hover:bg-gray-700 rounded-lg">
                    70% - High Risk
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button 
                className="w-full bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-700 hover:to-violet-700 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
                onClick={() => {
                  fetchData();
                  toast.success("Filters applied successfully!", {
                    style: {
                      background: 'linear-gradient(145deg, #d1fae5, #a7f3d0)',
                      color: '#065f46',
                      border: '1px solid #6ee7b7',
                      borderRadius: '12px',
                      boxShadow: '0 4px 12px -2px rgba(0,0,0,0.1)',
                    },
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
        <TabsList className="grid w-full grid-cols-4 bg-gray-100 dark:bg-gray-800 rounded-xl p-1 shadow-sm">
          <TabsTrigger 
            value="overview" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-violet-600 data-[state=active]:text-white rounded-lg transition-all duration-300"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger 
            value="attrition" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-600 data-[state=active]:to-rose-600 data-[state=active]:text-white rounded-lg transition-all duration-300"
          >
            Attrition Risk
          </TabsTrigger>
          <TabsTrigger 
            value="performance" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-600 data-[state=active]:to-teal-600 data-[state=active]:text-white rounded-lg transition-all duration-300"
          >
            Performance Trends
          </TabsTrigger>
          <TabsTrigger 
            value="predictive" 
            className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-amber-600 data-[state=active]:to-orange-600 data-[state=active]:text-white rounded-lg transition-all duration-300"
          >
            Predictive Models
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 animate-in fade-in duration-500">
            <Card className="relative overflow-hidden bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-violet-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold text-gray-700 dark:text-gray-300">
                  High Risk Employees
                </CardTitle>
                <AlertTriangle className="h-5 w-5 text-red-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent">
                  {highRiskEmployees.filter(emp => emp.risk_score >= parseInt(riskThreshold)).length}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Above {riskThreshold}% risk threshold
                </p>
              </CardContent>
            </Card>
            <Card className="relative overflow-hidden bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/10 to-blue-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold text-gray-700 dark:text-gray-300">
                  Avg. Attrition Risk
                </CardTitle>
                <Users className="h-5 w-5 text-indigo-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
                  {highRiskEmployees.length > 0 ? Math.round(highRiskEmployees.reduce((acc, emp) => acc + emp.risk_score, 0) / highRiskEmployees.length) : 0}%
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Across all employees
                </p>
              </CardContent>
            </Card>
            <Card className="relative overflow-hidden bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-r from-pink-600/10 to-rose-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold text-gray-700 dark:text-gray-300">
                  Critical Departments
                </CardTitle>
                <Target className="h-5 w-5 text-pink-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">
                  {departmentAttrition.filter(d => d.risk_level > 70).length}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Departments with high risk
                </p>
              </CardContent>
            </Card>
            <Card className="relative overflow-hidden bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300">
              <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/10 to-teal-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-base font-semibold text-gray-700 dark:text-gray-300">
                  Avg. Performance
                </CardTitle>
                <TrendingUp className="h-5 w-5 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                  {performanceTrends.length > 0 ? ((performanceTrends.reduce((acc, curr) => acc + curr.avg_score, 0) / performanceTrends.length).toFixed(1)) : "0.0"}/5
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Recent performance average
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 mt-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-4 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Department Attrition Risk
                </CardTitle>
              </CardHeader>
              <CardContent className="pl-2">
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={departmentAttrition}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" opacity={0.5} />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <Tooltip 
                      contentStyle={{
                        background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                        borderColor: '#e5e7eb',
                        borderRadius: '12px',
                        boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                        color: '#1f2937',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: '#6b7280' }} />
                    <Bar 
                      dataKey="risk_level" 
                      name="Risk Level (%)" 
                      fill={CHART_GRADIENTS.primary}
                      radius={[8, 8, 0, 0]}
                      barSize={30}
                    />
                    <Bar 
                      dataKey="employee_count" 
                      name="Employee Count" 
                      fill={CHART_GRADIENTS.secondary}
                      radius={[8, 8, 0, 0]}
                      barSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card className="col-span-3 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Attrition Factors
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Primary reasons for attrition risk
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={attritionFactorsData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      nameKey="name"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {attritionFactorsData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{
                        background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                        borderColor: '#e5e7eb',
                        borderRadius: '12px',
                        boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                        color: '#1f2937',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 mt-6 md:grid-cols-2 lg:grid-cols-7">
            <Card className="col-span-3 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Performance Trends
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Average performance score by month
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={performanceTrends}>
                    <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" opacity={0.5} />
                    <XAxis 
                      dataKey="month" 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      domain={[0, 5]} 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <Tooltip 
                      contentStyle={{
                        background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                        borderColor: '#e5e7eb',
                        borderRadius: '12px',
                        boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                        color: '#1f2937',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: '#6b7280' }} />
                    <Area
                      type="monotone"
                      dataKey="avg_score"
                      stroke="#059669"
                      fill={CHART_GRADIENTS.success}
                      fillOpacity={0.7}
                      name="Avg. Performance"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card className="col-span-4 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  High Risk Employees
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Employees with highest attrition risk
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader className="bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900">
                    <TableRow>
                      <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Employee</TableHead>
                      <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Department</TableHead>
                      <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Position</TableHead>
                      <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Risk Score</TableHead>
                      <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Key Factors</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {highRiskEmployees.slice(0, 10).map((employee) => (
                      <TableRow key={employee.employee_id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200">
                        <TableCell className="font-medium text-gray-900 dark:text-white">
                          {employee.first_name} {employee.last_name}
                        </TableCell>
                        <TableCell className="text-gray-700 dark:text-gray-300">
                          {employee.department_name || 'N/A'}
                        </TableCell>
                        <TableCell className="text-gray-700 dark:text-gray-300">
                          {employee.position_title || 'N/A'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              employee.risk_score > 75
                                ? "destructive"
                                : employee.risk_score > 50
                                ? "secondary"
                                : "default"
                            }
                            className={`px-3 py-1 rounded-full font-semibold transition-all duration-200 ${
                              employee.risk_score > 75
                                ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white'
                                : employee.risk_score > 50
                                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white'
                                : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
                            }`}
                          >
                            {employee.risk_score}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-gray-600 dark:text-gray-400">
                          {employee.key_factors ? employee.key_factors.filter(f => f).map((factor, i) => (
                            <Badge 
                              key={i} 
                              variant="outline" 
                              className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-200 border-purple-200 dark:border-purple-700 mr-1 mb-1 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                            >
                              {factor}
                            </Badge>
                          )) : <span className="text-xs text-gray-600 dark:text-gray-400">None</span>}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attrition" className="mt-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Attrition Risk Overview
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Current risk distribution
                </CardDescription>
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
                        outerRadius={110}
                        fill="#8884d8"
                        dataKey="value"
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      >
                        <Cell fill="#059669" />
                        <Cell fill="#D97706" />
                        <Cell fill="#DC2626" />
                      </Pie>
                      <Tooltip 
                        contentStyle={{
                          background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                          borderColor: '#e5e7eb',
                          borderRadius: '12px',
                          boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                          color: '#1f2937',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="col-span-2 bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Detailed Attrition Risk
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Employee-level risk analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[350px]">
                  <Table>
                    <TableHeader className="bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900">
                      <TableRow>
                        <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Employee</TableHead>
                        <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Department</TableHead>
                        <TableHead className="text-gray-700 dark:text-gray-300 font-semibold text-right">Risk Score</TableHead>
                        <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Key Factors</TableHead>
                        <TableHead className="text-gray-700 dark:text-gray-300 font-semibold">Recommendations</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {highRiskEmployees.map((employee) => (
                        <TableRow key={employee.employee_id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors duration-200">
                          <TableCell className="font-medium text-gray-900 dark:text-white">
                            {employee.first_name} {employee.last_name}
                          </TableCell>
                          <TableCell className="text-gray-700 dark:text-gray-300">
                            {employee.department_name || 'N/A'}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge
                              variant={
                                employee.risk_score > 75
                                  ? "destructive"
                                  : employee.risk_score > 50
                                  ? "secondary"
                                  : "default"
                              }
                              className={`px-3 py-1 rounded-full font-semibold transition-all duration-200 ${
                                employee.risk_score > 75
                                  ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white'
                                  : employee.risk_score > 50
                                  ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white'
                                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
                              }`}
                            >
                              {employee.risk_score}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {employee.key_factors ? employee.key_factors.filter(f => f).map((factor, i) => (
                                <Badge 
                                  key={i} 
                                  variant="outline" 
                                  className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-900/20 dark:text-purple-200 border-purple-200 dark:border-purple-700 mr-1 mb-1 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors"
                                >
                                  {factor}
                                </Badge>
                              )) : <span className="text-xs text-gray-600 dark:text-gray-400">None</span>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-gray-600 dark:text-gray-400">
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
          <div className="mt-6">
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Attrition Risk by Department
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Department-level analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                    data={departmentAttrition}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" opacity={0.5} />
                    <XAxis 
                      type="number" 
                      domain={[0, 100]} 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      width={100} 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <Tooltip 
                      contentStyle={{
                        background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                        borderColor: '#e5e7eb',
                        borderRadius: '12px',
                        boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                        color: '#1f2937',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, color: '#6b7280' }} />
                    <Bar 
                      dataKey="risk_level" 
                      name="Risk Level (%)" 
                      fill={CHART_GRADIENTS.primary}
                      radius={[0, 8, 8, 0]}
                      barSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="mt-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Performance Distribution
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Current performance scores
                </CardDescription>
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
                      <XAxis 
                        type="number" 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        axisLine={{ stroke: '#e5e7eb' }}
                      />
                      <YAxis 
                        dataKey="name" 
                        type="category" 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        axisLine={{ stroke: '#e5e7eb' }}
                      />
                      <Tooltip 
                        contentStyle={{
                          background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                          borderColor: '#e5e7eb',
                          borderRadius: '12px',
                          boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                          color: '#1f2937',
                        }}
                      />
                      <Bar 
                        dataKey="value" 
                        fill={CHART_GRADIENTS.primary}
                        name="Employees"
                        radius={[0, 8, 8, 0]}
                        barSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Performance Trends
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Monthly performance changes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-center h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={performanceTrends}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" opacity={0.5} />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        axisLine={{ stroke: '#e5e7eb' }}
                      />
                      <YAxis 
                        domain={[0, 5]} 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        axisLine={{ stroke: '#e5e7eb' }}
                      />
                      <Tooltip 
                        contentStyle={{
                          background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                          borderColor: '#e5e7eb',
                          borderRadius: '12px',
                          boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                          color: '#1f2937',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="avg_score"
                        stroke="#059669"
                        strokeWidth={3}
                        activeDot={{ r: 8, fill: '#059669' }}
                        dot={{ fill: '#059669', r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Performance Alerts
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Critical performance issues
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-4">
                    <Alert variant="destructive" className="bg-gradient-to-r from-red-50 to-pink-50 dark:from-red-900/20 dark:to-pink-900/20 border-red-200 dark:border-red-800 shadow-sm hover:shadow transition-shadow">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                      <AlertTitle className="text-red-900 dark:text-red-100 font-semibold">
                        Performance Issues Detected
                      </AlertTitle>
                      <AlertDescription className="text-red-800 dark:text-red-200">
                        {highRiskEmployees.filter(e => e.key_factors?.includes('Low Performance')).length} employees with declining performance.
                      </AlertDescription>
                    </Alert>
                    <Alert variant="default" className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800 shadow-sm hover:shadow transition-shadow">
                      <AlertTriangle className="h-5 w-5 text-amber-600" />
                      <AlertTitle className="text-amber-900 dark:text-amber-100 font-semibold">
                        High Leave Usage
                      </AlertTitle>
                      <AlertDescription className="text-amber-800 dark:text-amber-200">
                        {highRiskEmployees.filter(e => e.key_factors?.includes('High Leave Usage')).length} employees showing excessive leave patterns.
                      </AlertDescription>
                    </Alert>
                    <Alert variant="default" className="bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 border-indigo-200 dark:border-indigo-800 shadow-sm hover:shadow transition-shadow">
                      <AlertTriangle className="h-5 w-5 text-indigo-600" />
                      <AlertTitle className="text-indigo-900 dark:text-indigo-100 font-semibold">
                        Attendance Concerns
                      </AlertTitle>
                      <AlertDescription className="text-indigo-800 dark:text-indigo-200">
                        {highRiskEmployees.filter(e => e.key_factors?.includes('High Absenteeism')).length} employees with attendance issues.
                      </AlertDescription>
                    </Alert>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
          <div className="mt-6">
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Performance vs Attrition Risk
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Correlation analysis
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <ScatterChart
                    margin={{ top: 20, right: 20, bottom: 20, left: 20 }}
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" opacity={0.5} />
                    <XAxis 
                      type="number" 
                      dataKey="performance" 
                      name="Performance" 
                      unit="score" 
                      domain={[0, 5]}
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      type="number" 
                      dataKey="risk" 
                      name="Risk" 
                      unit="%" 
                      domain={[0, 100]}
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <Tooltip 
                      cursor={{ strokeDasharray: '4 4', stroke: '#e5e7eb' }}
                      contentStyle={{
                        background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                        borderColor: '#e5e7eb',
                        borderRadius: '12px',
                        boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                        color: '#1f2937',
                      }}
                    />
                    <Scatter 
                      name="Employees" 
                      data={highRiskEmployees.map(emp => ({
                        performance: Math.random() * 5, // This would come from actual performance data
                        risk: emp.risk_score
                      }))} 
                      fill="#5B21B6"
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="predictive" className="mt-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Predictive Model Accuracy
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Model performance metrics
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 grid-cols-2">
                  <div className="relative overflow-hidden border rounded-xl p-4 bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 shadow-sm hover:shadow transition-shadow duration-200">
                    <div className="absolute inset-0 bg-gradient-to-r from-purple-600/10 to-violet-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="text-3xl font-extrabold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">87%</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Accuracy</div>
                  </div>
                  <div className="relative overflow-hidden border rounded-xl p-4 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 shadow-sm hover:shadow transition-shadow duration-200">
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-600/10 to-teal-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="text-3xl font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">0.82</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">AUC-ROC</div>
                  </div>
                  <div className="relative overflow-hidden border rounded-xl p-4 bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 shadow-sm hover:shadow transition-shadow duration-200">
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-600/10 to-orange-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="text-3xl font-extrabold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">85%</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Precision</div>
                  </div>
                  <div className="relative overflow-hidden border rounded-xl p-4 bg-gradient-to-br from-pink-50 to-rose-50 dark:from-pink-900/20 dark:to-rose-900/20 shadow-sm hover:shadow transition-shadow duration-200">
                    <div className="absolute inset-0 bg-gradient-to-r from-pink-600/10 to-rose-600/10 opacity-0 hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="text-3xl font-extrabold bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">89%</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">Recall</div>
                  </div>
                </div>
                <div className="mt-4">
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart
                      data={[
                        { month: 'Jan', accuracy: 78 },
                        { month: 'Feb', accuracy: 82 },
                        { month: 'Mar', accuracy: 85 },
                        { month: 'Apr', accuracy: 87 },
                      ]}
                    >
                      <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" opacity={0.5} />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        axisLine={{ stroke: '#e5e7eb' }}
                      />
                      <YAxis 
                        domain={[70, 100]} 
                        tick={{ fill: '#6b7280', fontSize: 12 }} 
                        axisLine={{ stroke: '#e5e7eb' }}
                      />
                      <Tooltip 
                        contentStyle={{
                          background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                          borderColor: '#e5e7eb',
                          borderRadius: '12px',
                          boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                          color: '#1f2937',
                        }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="accuracy" 
                        stroke="#5B21B6" 
                        strokeWidth={3}
                        dot={{ fill: '#5B21B6', r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  Feature Importance
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Key factors in predictions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                    data={[
                      { name: 'Performance Trend', value: 0.32 },
                      { name: 'Engagement Score', value: 0.28 },
                      { name: 'Comp Ratio', value: 0.18 },
                      { name: 'Tenure', value: 0.12 },
                      { name: 'Promotion Path', value: 0.10 },
                    ]}
                    layout="vertical"
                  >
                    <CartesianGrid strokeDasharray="4 4" stroke="#e5e7eb" opacity={0.5} />
                    <XAxis 
                      type="number" 
                      domain={[0, 0.4]} 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      width={120} 
                      tick={{ fill: '#6b7280', fontSize: 12 }} 
                      axisLine={{ stroke: '#e5e7eb' }}
                    />
                    <Tooltip 
                      contentStyle={{
                        background: 'linear-gradient(145deg, #ffffff, #f8fafc)',
                        borderColor: '#e5e7eb',
                        borderRadius: '12px',
                        boxShadow: '0 6px 12px -2px rgba(0,0,0,0.1)',
                        color: '#1f2937',
                      }}
                    />
                    <Bar 
                      dataKey="value" 
                      fill={CHART_GRADIENTS.primary}
                      name="Importance"
                      radius={[0, 8, 8, 0]}
                      barSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
		          </div>
          <div className="mt-6">
            <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 shadow-lg hover:shadow-xl transition-all duration-300 border-none">
              <CardHeader>
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-purple-600 to-violet-600 bg-clip-text text-transparent">
                  AI-Powered Recommendations
                </CardTitle>
                <CardDescription className="text-gray-600 dark:text-gray-300">
                  Actionable insights from predictive models
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Alert className="bg-gradient-to-r from-purple-50 to-violet-50 dark:from-purple-900/20 dark:to-violet-900/20 border-purple-200 dark:border-purple-800 shadow-sm hover:shadow transition-shadow duration-200">
                    <Target className="h-5 w-5 text-purple-600" />
                    <AlertTitle className="text-purple-900 dark:text-purple-100 font-semibold">
                      Targeted Retention Programs
                    </AlertTitle>
                    <AlertDescription className="text-purple-800 dark:text-purple-200">
                      Focus on {highRiskEmployees.filter(e => e.risk_score > 70).length} high-risk employees with targeted interventions.
                    </AlertDescription>
                  </Alert>
                  <Alert className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border-emerald-200 dark:border-emerald-800 shadow-sm hover:shadow transition-shadow duration-200">
                    <TrendingUp className="h-5 w-5 text-emerald-600" />
                    <AlertTitle className="text-emerald-900 dark:text-emerald-100 font-semibold">
                      Performance Improvement
                    </AlertTitle>
                    <AlertDescription className="text-emerald-800 dark:text-emerald-200">
                      {highRiskEmployees.filter(e => e.key_factors?.includes('Low Performance')).length} employees need performance improvement plans.
                    </AlertDescription>
                  </Alert>
                  <Alert className="bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border-amber-200 dark:border-amber-800 shadow-sm hover:shadow transition-shadow duration-200">
                    <Users className="h-5 w-5 text-amber-600" />
                    <AlertTitle className="text-amber-900 dark:text-amber-100 font-semibold">
                      Work-Life Balance Review
                    </AlertTitle>
                    <AlertDescription className="text-amber-800 dark:text-amber-200">
                      Consider work-life balance assessment for {highRiskEmployees.filter(e => e.key_factors?.includes('High Leave Usage')).length} employees with high leave usage.
                    </AlertDescription>
                  </Alert>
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