"use client"
import AdminProtection from "@/prot/prot"
import * as React from "react"
import { useState, useEffect, useMemo, useCallback } from "react"
import { supabase } from "@/utils/supabase/client"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell } from "recharts"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  ArrowDown,
  ArrowUp,
  RefreshCw,
  User,
  Users,
  UserCheck,
  Cake,
  Activity,
  TrendingUp,
  Target,
  Award,
  Wifi,
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar"
import { SiteHeader } from "@/components/site-header"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { toast } from "sonner"
import { DashboardStatCard } from "@/components/dashboard-stat-card"
import { NotificationDrawer } from "@/components/notification-drawer"

// Proper interface definitions
interface DepartmentData {
  name: string
  id?: string
}

interface Employee {
  id: string
  first_name: string
  last_name: string
  email: string
  employment_status: string
  status: string
  department_id: string
  position_id: string
  hire_date: string
  photo_url?: string
  salary?: number
  gender?: string
  date_of_birth?: string
  user_id?: string
  departments?: DepartmentData | null
  positions?: { title: string } | null
}

interface Goal {
  id: string
  employee_id: string
  title: string
  description?: string
  due_date: string
  progress: number
  status: string
  employees: {
    first_name: string
    last_name: string
    photo_url?: string
    departments: DepartmentData | null
    positions: { title: string } | null
  }
}

interface SkillData {
  id: string
  employee_id: string
  level: number
  target_level: number
  skills: {
    name: string
    category: string
  }
}

interface FeedbackGiver {
  first_name: string
  last_name: string
}

interface FeedbackReceiver {
  first_name: string
  last_name: string
}

interface FeedbackData {
  id: string
  giver_id: string
  receiver_id: string
  content: string
  is_anonymous: boolean
  created_at: string
  employees_feedback_giver_id_fkey: FeedbackGiver
  employees_feedback_receiver_id_fkey: FeedbackReceiver
}

interface UserRole {
  id: string
  role: 'admin' | 'manager' | 'employee'
  employee_id?: string
}

interface AttendanceData {
  date: string
  present: number
  absent: number
  late: number
}

interface LeaveRequest {
  id: string
  employee_id: string
  start_date: string
  end_date: string
  status: string
  reason: string
  created_at: string
  employees: {
    first_name: string
    last_name: string
    photo_url?: string
    positions: { title: string } | null
    departments: DepartmentData | null
  }
  leave_types: { name: string }
}

interface Notification {
  id: string
  type: string
  message: string
  created_at: string
  read: boolean
}

interface Training {
  id: string
  title: string
  start_date: string
  end_date: string
  trainer: string
  location: string
  status: string
  training_participants: { id: string }[]
}

interface PerformanceReview {
  id: string
  overall_score: number
  employee_id: string
  review_period: string
  employees: {
    first_name: string
    last_name: string
    photo_url?: string
    departments: DepartmentData | null
    positions: { title: string } | null
  }
}

interface DepartmentStats {
  name: string
  employee_count: number
  fill: string
}

interface PayrollSummary {
  date: string
  basic_salary: number
  net_salary: number
}

interface LeaveBalance {
  leave_type: string
  balance_days: number
  used_days: number
}

interface BirthdayNotification {
  id: string
  first_name: string
  last_name: string
  date_of_birth: string
  photo_url?: string
  departments?: { name: string }
  daysUntil: number
}

interface OnlineUser {
  id: string
  first_name: string
  last_name: string
  photo_url?: string
  last_seen: string
  is_online: boolean
}

// Custom aesthetic color palette
const COLORS = [
  '#4F46E5', // Primary indigo
  '#10B981', // Emerald green
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#14B8A6', // Teal
  '#F97316', // Orange
];

const chartConfig = {
  present: { label: "Present", color: "#10B981" }, // Emerald green
  absent: { label: "Absent", color: "#EF4444" }, // Red
  late: { label: "Late", color: "#F59E0B" }, // Amber
  basic_salary: { label: "Basic Salary", color: "#4F46E5" }, // Indigo
  net_salary: { label: "Net Salary", color: "#8B5CF6" }, // Violet
  balance_days: { label: "Available", color: "#10B981" }, // Emerald green
  used_days: { label: "Used", color: "#EF4444" }, // Red
  employee_count: { label: "Employees", color: "#4F46E5" }, // Indigo
  male: { label: "Male", color: "#3B82F6" }, // Blue
  female: { label: "Female", color: "#EC4899" }, // Pink
} satisfies ChartConfig

const getDepartmentName = (departments: any) => {
  if (Array.isArray(departments) && departments.length > 0) {
    return departments[0]?.name || "Unknown";
  }
  return departments?.name || "Unknown";
};

export default function Index() {
  const [, setEmployees] = useState<Employee[]>([])
  const [attendanceData, setAttendanceData] = useState<AttendanceData[]>([])
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [birthdayNotifications, setBirthdayNotifications] = useState<BirthdayNotification[]>([])
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([])
  const [trainings, setTrainings] = useState<Training[]>([])
  const [performanceData, setPerformanceData] = useState<PerformanceReview[]>([])
  const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([])
  const [payrollSummary, setPayrollSummary] = useState<PayrollSummary[]>([])
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [, setSkillsData] = useState<SkillData[]>([])
  const [feedbackData, setFeedbackData] = useState<FeedbackData[]>([])
  const [, setUserRole] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')
  const [activeAttendanceChart, setActiveAttendanceChart] = useState<keyof typeof chartConfig>('present')
  const [cardColors, setCardColors] = useState<string[]>([])

  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    maleEmployees: 0,
    femaleEmployees: 0,
    genderRatio: 0,
    averageAge: 0,
    onlineCount: 0,
    onLeaveToday: 0,
    avgPerformance: 0,
    totalDepartments: 0,
    payrollThisMonth: 0,
    trainingSessions: 0,
    unreadNotifications: 0,
    activeGoals: 0,
    completedGoals: 0,
    avgGoalProgress: 0,
    pendingFeedback: 0,
    upcomingBirthdays: 0,
    recentHires: 0,
    retentionRate: 95.2
  })

  // Generate random colors for cards on component mount
  useEffect(() => {
    const colors = [
      "bg-gradient-to-br from-blue-500/10 to-blue-600/20 border-blue-200 dark:border-blue-800",
      "bg-gradient-to-br from-green-500/10 to-green-600/20 border-green-200 dark:border-green-800",
      "bg-gradient-to-br from-purple-500/10 to-purple-600/20 border-purple-200 dark:border-purple-800",
      "bg-gradient-to-br from-orange-500/10 to-orange-600/20 border-orange-200 dark:border-orange-800",
      "bg-gradient-to-br from-pink-500/10 to-pink-600/20 border-pink-200 dark:border-pink-800",
      "bg-gradient-to-br from-teal-500/10 to-teal-600/20 border-teal-200 dark:border-teal-800",
      "bg-gradient-to-br from-red-500/10 to-red-600/20 border-red-200 dark:border-red-800",
      "bg-gradient-to-br from-indigo-500/10 to-indigo-600/20 border-indigo-200 dark:border-indigo-800",
    ]
    setCardColors(colors.sort(() => Math.random() - 0.5))
  }, [])

  // Fetch functions with useCallback to prevent dependency warnings
  const fetchAttendanceData = useCallback(async () => {
    const endDate = new Date()
    const startDate = new Date()

    if (timeRange === '7d') startDate.setDate(endDate.getDate() - 7)
    else if (timeRange === '30d') startDate.setDate(endDate.getDate() - 30)
    else startDate.setDate(endDate.getDate() - 90)

    const { data, error } = await supabase
      .from('attendance')
      .select('date, status')
      .gte('date', startDate.toISOString().split('T')[0])
      .lte('date', endDate.toISOString().split('T')[0])

    if (error) {
      console.error('Error fetching attendance:', error)
      return
    }

    const attendanceByDate = data?.reduce((acc: Record<string, AttendanceData>, record) => {
      const date = record.date
      if (!acc[date]) acc[date] = { date, present: 0, absent: 0, late: 0 }
      acc[date][record.status as keyof Omit<AttendanceData, 'date'>] = (acc[date][record.status as keyof Omit<AttendanceData, 'date'>] || 0) + 1
      return acc
    }, {})

    setAttendanceData(Object.values(attendanceByDate || []))
  }, [timeRange])

  const fetchDashboardData = useCallback(async () => {
    setLoading(true)
    try {
      await Promise.all([
        fetchUserRole(),
        fetchEmployees(),
        fetchAttendanceData(),
        fetchLeaveRequests(),
        fetchNotifications(),
        fetchBirthdayNotifications(),
        fetchOnlineUsers(),
        fetchTrainings(),
        fetchPerformanceData(),
        fetchDepartmentStats(),
        fetchPayrollSummary(),
        fetchLeaveBalances(),
        fetchGoals(),
        fetchSkills(),
        fetchFeedback()
      ])
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error("Failed to fetch dashboard data")
    } finally {
      setLoading(false)
    }
  }, [fetchAttendanceData])

  // Real-time updates
  useEffect(() => {
    const channel = supabase
      .channel('dashboard-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'employees'
        },
        () => {
          fetchEmployees()
          fetchBirthdayNotifications()
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'leave_requests'
        },
        () => {
          fetchLeaveRequests()
          fetchNotifications()
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'attendance'
        },
        () => {
          fetchAttendanceData()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchAttendanceData])

  // Fetch all data
  useEffect(() => {
    fetchDashboardData()
  }, [fetchDashboardData])

  const fetchUserRole = async () => {
    // Mock user role - in real app, get from auth context
    setUserRole({ id: '1', role: 'admin', employee_id: undefined })
  }

  const fetchBirthdayNotifications = async () => {
    const { data, error } = await supabase
      .from('employees')
      .select(`
        id,
        first_name,
        last_name,
        date_of_birth,
        photo_url,
        departments:departments!employees_department_id_fkey(name)
      `)
      .not('date_of_birth', 'is', null)
      .eq('status', 'active');

    if (error) {
      console.error('Error fetching birthdays:', error);
      return;
    }

    const today = new Date();
    const upcomingBirthdays: BirthdayNotification[] = [];

    data?.forEach(employee => {
      if (employee.date_of_birth) {
        const birthDate = new Date(employee.date_of_birth);
        const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());

        // If birthday has passed this year, check next year
        if (thisYearBirthday < today) {
          thisYearBirthday.setFullYear(today.getFullYear() + 1);
        }

        const timeDiff = thisYearBirthday.getTime() - today.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

        // Use the utility function here
        if (daysDiff <= 5 && daysDiff >= 0) {
          upcomingBirthdays.push({
            id: employee.id,
            first_name: employee.first_name,
            last_name: employee.last_name,
            date_of_birth: employee.date_of_birth,
            photo_url: employee.photo_url,
            departments: { name: getDepartmentName(employee.departments) },
            daysUntil: daysDiff
          });
        }
      }
    });

    setBirthdayNotifications(upcomingBirthdays.sort((a, b) => a.daysUntil - b.daysUntil));
    setStats(prev => ({ ...prev, upcomingBirthdays: upcomingBirthdays.length }));
  }

  const fetchOnlineUsers = async () => {
    try {
      // Get current session to see if user is authenticated
      const { data: { session } } = await supabase.auth.getSession()

      // Fetch employees with their user associations and recent activity
      const { data: employeesData, error } = await supabase
        .from('employees')
        .select(`
          id,
          first_name,
          last_name,
          photo_url,
          user_id,
          updated_at
        `)
        .eq('status', 'active')
        .not('user_id', 'is', null)

      if (error) {
        console.error('Error fetching online users:', error)
        return
      }

      // Get active sessions from auth (this would be more complex in real app)
      // For now, simulate based on recent activity and current session
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000)
      const onlineUsers = employeesData?.map(user => ({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        photo_url: user.photo_url,
        last_seen: user.updated_at || new Date().toISOString(),
        is_online: new Date(user.updated_at || 0) > fifteenMinutesAgo || user.user_id === session?.user?.id
      })) || []

      setOnlineUsers(onlineUsers)
      setStats(prev => ({ ...prev, onlineCount: onlineUsers.filter(u => u.is_online).length }))
    } catch (error) {
      console.error('Error in fetchOnlineUsers:', error)
      setOnlineUsers([])
      setStats(prev => ({ ...prev, onlineCount: 0 }))
    }
  }

  const fetchGoals = async () => {
    const { data, error } = await supabase
      .from('goals')
      .select(`
        *,
        employees:employees!goals_employee_id_fkey(
          first_name,
          last_name,
          photo_url,
          departments:departments!employees_department_id_fkey(name),
          positions:positions!employees_position_id_fkey(title)
        )
      `)
      .order('due_date', { ascending: true })
      .limit(15)

    if (error) {
      console.error('Error fetching goals:', error)
      return
    }

    setGoals(data || [])
    const activeGoals = data?.filter(goal => goal.status !== 'completed').length || 0
    const completedGoals = data?.filter(goal => goal.status === 'completed').length || 0
    const avgProgress = data?.reduce((sum, goal) => sum + (goal.progress || 0), 0) / (data?.length || 1)

    setStats(prev => ({
      ...prev,
      activeGoals,
      completedGoals,
      avgGoalProgress: Number(avgProgress.toFixed(1))
    }))
  }

  const fetchSkills = async () => {
    const { data, error } = await supabase
      .from('employee_skills')
      .select(`
        *,
        skills:skills!employee_skills_skill_id_fkey(name, category)
      `)
      .limit(20)

    if (error) {
      console.error('Error fetching skills:', error)
      return
    }

    setSkillsData(data || [])
  }

  const fetchFeedback = async () => {
    const { data, error } = await supabase
      .from('feedback')
      .select(`
        *,
        employees_feedback_giver_id_fkey:employees!feedback_giver_id_fkey(first_name, last_name),
        employees_feedback_receiver_id_fkey:employees!feedback_receiver_id_fkey(first_name, last_name)
      `)
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Error fetching feedback:', error)
      return
    }

    setFeedbackData(data || [])
    setStats(prev => ({ ...prev, pendingFeedback: data?.length || 0 }))
  }

  const fetchEmployees = async () => {
    const { data, error, count } = await supabase
      .from('employees')
      .select(`
        *,
        departments:departments!employees_department_id_fkey(name),
        positions:positions!employees_position_id_fkey(title)
      `, { count: 'exact' })
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching employees:', error)
      return
    }

    setEmployees(data || [])

    // Calculate gender stats
    const maleCount = data?.filter(emp => emp.gender?.toLowerCase() === 'male').length || 0
    const femaleCount = data?.filter(emp => emp.gender?.toLowerCase() === 'female').length || 0
    const genderRatio = femaleCount > 0 ? Number((maleCount / femaleCount).toFixed(2)) : maleCount

    // Calculate average age
    const employeesWithAge = data?.filter(emp => emp.date_of_birth) || []
    const averageAge = employeesWithAge.length > 0
      ? employeesWithAge.reduce((sum, emp) => {
        const birthDate = new Date(emp.date_of_birth!)
        const age = new Date().getFullYear() - birthDate.getFullYear()
        return sum + age
      }, 0) / employeesWithAge.length
      : 0

    // Calculate recent hires (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const recentHires = data?.filter(emp => new Date(emp.hire_date) > thirtyDaysAgo).length || 0

    setStats(prev => ({
      ...prev,
      totalEmployees: count || 0,
      activeEmployees: data?.filter(emp => emp.status === 'active').length || 0,
      maleEmployees: maleCount,
      femaleEmployees: femaleCount,
      genderRatio,
      averageAge: Number(averageAge.toFixed(1)),
      recentHires
    }))
  }

  const fetchLeaveRequests = async () => {
    const { data, error } = await supabase
      .from('leave_requests')
      .select(`
        *,
        employees:employees!leave_requests_employee_id_fkey(
          first_name,
          last_name,
          photo_url,
          positions:positions!employees_position_id_fkey(title),
          departments:departments!employees_department_id_fkey(name)
        ),
        leave_types:leave_types!leave_requests_leave_type_id_fkey(name)
      `)
      .in('status', ['pending', 'approved', 'denied'])
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Error fetching leave requests:', error)
      return
    }

    setLeaveRequests(data || [])
  }

  const fetchNotifications = async () => {
    // Simulated notifications since there's no direct notifications table
    const { data: leaveData } = await supabase
      .from('leave_requests')
      .select(`
        id,
        created_at,
        status,
        employees:employees!leave_requests_employee_id_fkey(first_name, last_name)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(10)

    if (!leaveData) {
      console.error('Error fetching leave requests for notifications')
      return
    }

    const notifications = leaveData?.map(leave => {
      const employee = Array.isArray(leave.employees) ? leave.employees[0] : leave.employees;
      return {
        id: leave.id,
        type: 'leave_request',
        message: `New leave request from ${employee?.first_name ?? "Unknown"} ${employee?.last_name ?? "Unknown"}`,
        created_at: leave.created_at,
        read: false
      };
    }) || [];

    setNotifications(notifications);
    setStats(prev => ({ ...prev, unreadNotifications: notifications.filter(n => !n.read).length }));
  }

  const fetchTrainings = async () => {
    const { data, error, count } = await supabase
      .from('training_programs')
      .select(`
        *,
        training_participants(id)
      `, { count: 'exact' })
      .or('status.eq.upcoming,status.eq.in_progress')
      .order('start_date', { ascending: true })
      .limit(5)

    if (error) {
      console.error('Error fetching trainings:', error)
      return
    }

    setTrainings(data || [])
    setStats(prev => ({ ...prev, trainingSessions: count || 0 }))
  }

  const fetchPerformanceData = async () => {
    const { data, error } = await supabase
      .from('performance_reviews')
      .select(`
        *,
        employees:employees!performance_reviews_employee_id_fkey(
          first_name,
          last_name,
          photo_url,
          departments:departments!employees_department_id_fkey(name),
          positions:positions!employees_position_id_fkey(title)
        )
      `)
      .eq('status', 'draft')
      .not('overall_score', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Error fetching performance data:', error)
      return
    }

    setPerformanceData(data || [])
    const avgPerformance = data?.reduce((sum, review) => sum + (review.overall_score || 0), 0) / (data?.length || 1)
    setStats(prev => ({ ...prev, avgPerformance: Number(avgPerformance.toFixed(1)) }))
  }

  const fetchDepartmentStats = async () => {
    const { data, error, count } = await supabase
      .from('departments')
      .select(`
        id,
        name,
        department_members!department_id(employee_id)
      `, { count: 'exact' })
      .eq('is_active', true)

    if (error) {
      console.error('Error fetching departments:', error)
      return
    }

    const departmentStats = data?.map((dept, index) => ({
      name: dept.name,
      employee_count: dept.department_members?.length || 0,
      fill: COLORS[index % COLORS.length]
    })) || []

    setDepartmentStats(departmentStats)
    setStats(prev => ({ ...prev, totalDepartments: count || 0 }))
  }

  const fetchPayrollSummary = async () => {
    const endDate = new Date()
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - 6)

    const { data, error } = await supabase
      .from('payroll')
      .select('pay_period_start, basic_salary, net_salary')
      .gte('pay_period_start', startDate.toISOString().split('T')[0])
      .lte('pay_period_start', endDate.toISOString().split('T')[0])
      .in('status', ['paid', 'processed'])

    if (error) {
      console.error('Error fetching payroll:', error)
      return
    }

    const payrollByDate = data?.reduce((acc: Record<string, { date: string; basic_salary: number; net_salary: number; count: number }>, record) => {
      const date = record.pay_period_start
      if (!acc[date]) {
        acc[date] = { date, basic_salary: 0, net_salary: 0, count: 0 }
      }
      acc[date].basic_salary += record.basic_salary || 0
      acc[date].net_salary += record.net_salary || 0
      acc[date].count += 1
      return acc
    }, {})

    const summary = Object.values(payrollByDate || {}).map((item) => ({
      date: item.date,
      basic_salary: item.basic_salary / item.count,
      net_salary: item.net_salary / item.count
    })) as PayrollSummary[]

    setPayrollSummary(summary)
    const currentMonth = new Date().toLocaleString('default', { month: 'short' })
    const thisMonth = summary.find(m => new Date(m.date).toLocaleString('default', { month: 'short' }) === currentMonth)
    setStats(prev => ({ ...prev, payrollThisMonth: thisMonth?.net_salary || 0 }))
  }

  const fetchLeaveBalances = async () => {
    const { data, error } = await supabase
      .from('leave_balances')
      .select(`
        balance_days,
        leave_types!leave_balances_leave_type_id_fkey(name, id)
      `)
      .eq('year', new Date().getFullYear())

    if (error) {
      console.error('Error fetching leave balances:', error)
      return
    }

    const { data: usedLeave } = await supabase
      .from('leave_requests')
      .select('leave_type_id, start_date, end_date')
      .eq('status', 'approved')
      .gte('start_date', `${new Date().getFullYear()}-01-01`)

    const leaveBalances = data?.reduce((acc: Record<string, LeaveBalance>, balance) => {
      const leaveType = Array.isArray(balance.leave_types) && balance.leave_types.length > 0
        ? balance.leave_types[0].name
        : 'Unknown'
      const usedDays = usedLeave
        ?.filter(leave => leave.leave_type_id === (Array.isArray(balance.leave_types) && balance.leave_types.length > 0 ? balance.leave_types[0].id : undefined))
        ?.reduce((sum, leave) => {
          const start = new Date(leave.start_date)
          const end = new Date(leave.end_date)
          const diffDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
          return sum + diffDays
        }, 0) || 0

      if (!acc[leaveType]) {
        acc[leaveType] = { leave_type: leaveType, balance_days: 0, used_days: 0 }
      }
      acc[leaveType].balance_days += balance.balance_days
      acc[leaveType].used_days += usedDays
      return acc
    }, {})

    setLeaveBalances(Object.values(leaveBalances || []))
  }

  const calculateLeaveDays = (startDate: string, endDate: string) => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
  }

  const attendanceTotal = useMemo(
    () => ({
      present: attendanceData.reduce((acc, curr) => acc + curr.present, 0),
      absent: attendanceData.reduce((acc, curr) => acc + curr.absent, 0),
      late: attendanceData.reduce((acc, curr) => acc + curr.late, 0),
    }),
    [attendanceData]
  )

  // Gender distribution data for chart
  const genderData = [
    { name: 'Male', value: stats.maleEmployees, fill: chartConfig.male.color },
    { name: 'Female', value: stats.femaleEmployees, fill: chartConfig.female.color },
  ]

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 items-center justify-center">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">HR Management Dashboard</h1>
                <p className="text-muted-foreground text-sm mt-1">Comprehensive overview of employee metrics and activities</p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" className="relative">
                  <Wifi className="h-5 w-5" />
                  <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0" variant="default">
                    {stats.onlineCount}
                  </Badge>
                </Button>
                <NotificationDrawer
                  notifications={notifications}
                  birthdayNotifications={birthdayNotifications}
                  unreadCount={stats.unreadNotifications}
                />
              </div>
            </div>

            {/* Enhanced Stats Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <AdminProtection>
              <DashboardStatCard
                title="Total Employees"
                value={stats.totalEmployees}
                subtext={`${stats.activeEmployees} active`}
                change={`+${stats.recentHires} this month`}
                icon={User}
                colorScheme={cardColors[0]}
              />
              </AdminProtection>
              <DashboardStatCard
                title="Male Employees"
                value={stats.maleEmployees}
                subtext={`${((stats.maleEmployees / stats.totalEmployees) * 100).toFixed(1)}% of total`}
                change={`Ratio: ${stats.genderRatio}:1`}
                icon={Users}
                colorScheme={cardColors[1]}
              />
              <DashboardStatCard
                title="Female Employees"
                value={stats.femaleEmployees}
                subtext={`${((stats.femaleEmployees / stats.totalEmployees) * 100).toFixed(1)}% of total`}
                change={`Diversity: ${stats.femaleEmployees > stats.maleEmployees ? 'Female majority' : 'Male majority'}`}
                icon={UserCheck}
                colorScheme={cardColors[2]}
              />
              <DashboardStatCard
                title="Average Age"
                value={`${stats.averageAge}y`}
                subtext="Company average"
                change={`${stats.upcomingBirthdays} birthdays soon`}
                icon={Cake}
                colorScheme={cardColors[3]}
              />
            </div>

            {/* Secondary Stats */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <DashboardStatCard
                title="Online Members"
                value={stats.onlineCount}
                subtext={`${stats.totalEmployees - stats.onlineCount} offline`}
                icon={Activity}
                colorScheme={cardColors[4]}
              />
              <DashboardStatCard
                title="Active Goals"
                value={stats.activeGoals}
                subtext={`${stats.avgGoalProgress}% avg progress`}
                icon={Target}
                colorScheme={cardColors[5]}
              />
              <DashboardStatCard
                title="Retention Rate"
                value={`${stats.retentionRate}%`}
                subtext="12-month average"
                icon={TrendingUp}
                colorScheme={cardColors[6]}
              />
              <DashboardStatCard
                title="Training Sessions"
                value={stats.trainingSessions}
                subtext="Upcoming/ongoing"
                icon={Award}
                colorScheme={cardColors[7]}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card className="col-span-2">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Attendance Overview</CardTitle>
                    <CardDescription>
                      Last {timeRange === '7d' ? 'week' : timeRange === '30d' ? 'month' : 'quarter'} attendance trends
                    </CardDescription>
                  </div>
                  <Select value={timeRange} onValueChange={(value: '7d' | '30d' | '90d') => setTimeRange(value)}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7d">Last 7 days</SelectItem>
                      <SelectItem value="30d">Last 30 days</SelectItem>
                      <SelectItem value="90d">Last 3 months</SelectItem>
                    </SelectContent>
                  </Select>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4 mb-4">
                    {["present", "absent", "late"].map((key) => (
                      <Button
                        key={key}
                        variant={activeAttendanceChart === key ? "default" : "outline"}
                        size="sm"
                        onClick={() => setActiveAttendanceChart(key as keyof typeof chartConfig)}
                        className="flex-1"
                      >
                        <span className="text-sm">{chartConfig[key as keyof typeof chartConfig].label}</span>
                        <span className="ml-2 font-bold">{attendanceTotal[key as keyof typeof attendanceTotal]}</span>
                      </Button>
                    ))}
                  </div>
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <AreaChart data={attendanceData}>
                      <defs>
                        <linearGradient id={`fill-${activeAttendanceChart}`} x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartConfig[activeAttendanceChart].color} stopOpacity={0.8} />
                          <stop offset="95%" stopColor={chartConfig[activeAttendanceChart].color} stopOpacity={0.1} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                      <Area
                        type="monotone"
                        dataKey={activeAttendanceChart}
                        stroke={chartConfig[activeAttendanceChart].color}
                        fill={`url(#fill-${activeAttendanceChart})`}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Gender Distribution</CardTitle>
                  <CardDescription>Employee gender breakdown</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <PieChart>
                      <Pie
                        data={genderData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, value }) => `${name}: ${value}`}
                      >
                        {genderData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ChartContainer>
                  <div className="mt-4 text-center">
                    <p className="text-sm text-muted-foreground">
                      Ratio: {stats.genderRatio}:1 (M:F)
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* New Birthday Notifications and Online Members Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Cake className="h-5 w-5" />
                      Upcoming Birthdays
                    </CardTitle>
                    <CardDescription>Next 5 days</CardDescription>
                  </div>
                  <Badge variant="secondary">{birthdayNotifications.length}</Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {birthdayNotifications.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No upcoming birthdays</p>
                    ) : (
                      birthdayNotifications.map((birthday) => (
                        <div key={birthday.id} className="flex items-center space-x-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={birthday.photo_url} />
                            <AvatarFallback>
                              {birthday.first_name.charAt(0)}
                              {birthday.last_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="text-sm font-medium">
                              {birthday.first_name} {birthday.last_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {birthday.departments?.name}
                            </p>
                          </div>
                          <Badge variant={birthday.daysUntil === 0 ? "default" : "outline"}>
                            {birthday.daysUntil === 0 ? "Today!" : `${birthday.daysUntil}d`}
                          </Badge>
                        </div>
                      ))
                    )}

                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Activity className="h-5 w-5" />
                      Online Members
                    </CardTitle>
                    <CardDescription>Currently active</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse"></div>
                    <Badge variant="default">{stats.onlineCount}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {onlineUsers.filter(user => user.is_online).slice(0, 5).map((user) => (
                      <div key={user.id} className="flex items-center space-x-3 p-2 hover:bg-muted/50 rounded-lg transition-colors">
                        <div className="relative">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={user.photo_url} />
                            <AvatarFallback className="text-xs">
                              {user.first_name.charAt(0)}
                              {user.last_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-green-500 border-2 border-background"></div>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">
                            {user.first_name} {user.last_name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Active now
                          </p>
                        </div>
                      </div>
                    ))}
                    {stats.onlineCount === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-4">No users currently online</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Department Distribution</CardTitle>
                  <CardDescription>Employee distribution by department</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <PieChart>
                      <Pie
                        data={departmentStats}
                        dataKey="employee_count"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={100}
                        label={({ name, employee_count }) => `${name} (${employee_count})`}
                      >
                        {departmentStats.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Leave Requests</CardTitle>
                    <CardDescription>Recent leave applications (view-only)</CardDescription>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => fetchLeaveRequests()}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {leaveRequests.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No leave requests</p>
                    ) : (
                      leaveRequests.map((request) => (
                        <div key={request.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                          <div className="flex items-center space-x-3">
                            <Avatar className="h-10 w-10">
                              <AvatarImage src={request.employees.photo_url} />
                              <AvatarFallback>
                                {request.employees.first_name.charAt(0)}
                                {request.employees.last_name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">
                                {request.employees.first_name} {request.employees.last_name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {request.employees.departments?.name} • {request.employees.positions?.title}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {request.leave_types.name} • {calculateLeaveDays(request.start_date, request.end_date)} days
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(request.start_date).toLocaleDateString()} - {new Date(request.end_date).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge
                              variant={
                                request.status === 'approved' ? 'default' :
                                  request.status === 'denied' ? 'destructive' :
                                    'secondary'
                              }
                            >
                              {request.status}
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(request.created_at).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Upcoming Trainings</CardTitle>
                  <CardDescription>Scheduled training sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {trainings.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No upcoming trainings</p>
                    ) : (
                      trainings.map((training) => (
                        <div key={training.id} className="flex items-center p-2 hover:bg-muted/50 rounded-lg transition-colors">
                          <div className="space-y-1 flex-1">
                            <p className="text-sm font-medium">{training.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(training.start_date).toLocaleDateString()} - {new Date(training.end_date).toLocaleDateString()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {training.location} • {training.trainer}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {training.training_participants.length} attending
                          </Badge>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    Performance Highlights
                  </CardTitle>
                  <CardDescription>
                    Recent performance reviews • Avg: {stats.avgPerformance}/5
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {performanceData.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">No performance data available</p>
                    ) : (
                      performanceData.slice(0, 6).map((performance) => (
                        <div key={performance.id} className="flex items-center gap-4 p-3 border rounded-lg bg-muted/20">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={performance.employees?.photo_url} />
                            <AvatarFallback>
                              {performance.employees?.first_name?.[0]}{performance.employees?.last_name?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm">
                              {performance.employees?.first_name} {performance.employees?.last_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {performance.employees?.departments?.name} • {performance.employees?.positions?.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Review Period: {performance.review_period}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <div className="text-lg font-bold">
                                {performance.overall_score}/5
                              </div>
                              <Badge
                                variant={
                                  performance.overall_score >= 4.5 ? "default" :
                                    performance.overall_score >= 3.5 ? "secondary" :
                                      "destructive"
                                }
                                className="text-xs"
                              >
                                {performance.overall_score >= 4.5 ? "Excellent" :
                                  performance.overall_score >= 3.5 ? "Good" :
                                    performance.overall_score >= 2.5 ? "Needs Improvement" : "Poor"}
                              </Badge>
                            </div>
                            {performance.overall_score >= 4 ? (
                              <ArrowUp className="h-4 w-4 text-green-500" />
                            ) : (
                              <ArrowDown className="h-4 w-4 text-red-500" />
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Goal Progress Tracking
                  </CardTitle>
                  <CardDescription>
                    {stats.activeGoals} active goals • {stats.avgGoalProgress}% avg progress
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {goals.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">No goals available</p>
                    ) : (
                      goals.slice(0, 8).map((goal) => {
                        const isOverdue = new Date(goal.due_date) < new Date() && goal.status !== 'completed';
                        const daysUntilDue = Math.ceil((new Date(goal.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));

                        return (
                          <div key={goal.id} className="p-4 border rounded-lg bg-muted/10">
                            <div className="flex items-start gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarImage src={goal.employees?.photo_url} />
                                <AvatarFallback className="text-xs">
                                  {goal.employees?.first_name?.[0]}{goal.employees?.last_name?.[0]}
                                </AvatarFallback>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="font-medium text-sm">{goal.title}</h4>
                                  <Badge
                                    variant={
                                      goal.status === 'completed' ? 'default' :
                                        isOverdue ? 'destructive' :
                                          goal.progress >= 75 ? 'secondary' : 'outline'
                                    }
                                    className="text-xs"
                                  >
                                    {goal.status === 'completed' ? 'Completed' :
                                      isOverdue ? 'Overdue' :
                                        goal.status}
                                  </Badge>
                                </div>

                                <p className="text-xs text-muted-foreground mb-2">
                                  {goal.employees?.first_name} {goal.employees?.last_name} •{" "}
                                  {goal.employees?.departments?.name} •{" "}
                                  {goal.employees?.positions?.title}
                                </p>

                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Progress</span>
                                    <span className="text-xs font-medium">{goal.progress || 0}%</span>
                                  </div>
                                  <div className="w-full bg-secondary rounded-full h-2">
                                    <div
                                      className={`h-2 rounded-full transition-all ${goal.status === 'completed' ? 'bg-green-500' :
                                        goal.progress >= 75 ? 'bg-blue-500' :
                                          goal.progress >= 50 ? 'bg-yellow-500' :
                                            'bg-red-500'
                                        }`}
                                      style={{ width: `${Math.min(goal.progress || 0, 100)}%` }}
                                    />
                                  </div>

                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">
                                      Due: {new Date(goal.due_date).toLocaleDateString()}
                                    </span>
                                    <span className={`font-medium ${isOverdue ? 'text-red-500' : daysUntilDue <= 7 ? 'text-yellow-600' : 'text-muted-foreground'}`}>
                                      {isOverdue ?
                                        (`${Math.abs(daysUntilDue)} days overdue`) :
                                        (daysUntilDue <= 0 ? 'Due today' :
                                          `${daysUntilDue} days left`)
                                      }
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {goal.description && (
                              <div className="mt-3 pl-11">
                                <p className="text-xs text-muted-foreground line-clamp-2">
                                  {goal.description}
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent Feedback</CardTitle>
                  <CardDescription>Employee feedback and reviews</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {feedbackData.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No recent feedback</p>
                    ) : (
                      feedbackData.slice(0, 3).map((feedback) => (
                        <div key={feedback.id} className="border rounded-lg p-3">
                          <div className="flex justify-between items-start mb-2">
                            <div className="text-xs text-muted-foreground">
                              {feedback.is_anonymous ? 'Anonymous' :
                                `${feedback.employees_feedback_giver_id_fkey.first_name} ${feedback.employees_feedback_giver_id_fkey.last_name}`
                              } → {feedback.employees_feedback_receiver_id_fkey.first_name} {feedback.employees_feedback_receiver_id_fkey.last_name}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(feedback.created_at).toLocaleDateString()}
                            </div>
                          </div>
                          <p className="text-sm">{feedback.content}</p>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Payroll Summary</CardTitle>
                  <CardDescription>Last 6 months payroll trends</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChart data={payrollSummary}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="date"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={8}
                        tickFormatter={(value) => new Date(value).toLocaleDateString("en-US", { month: "short" })}
                      />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Bar dataKey="basic_salary" fill={chartConfig.basic_salary.color} radius={[2, 2, 0, 0]} />
                      <Bar dataKey="net_salary" fill={chartConfig.net_salary.color} radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Leave Balances</CardTitle>
                  <CardDescription>Current year leave utilization</CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChart data={leaveBalances}>
                      <CartesianGrid vertical={false} strokeDasharray="3 3" />
                      <XAxis dataKey="leave_type" tickLine={false} axisLine={false} tickMargin={8} />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <ChartLegend content={<ChartLegendContent />} />
                      <Bar dataKey="balance_days" fill={chartConfig.balance_days.color} radius={[2, 2, 0, 0]} />
                      <Bar dataKey="used_days" fill={chartConfig.used_days.color} radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}