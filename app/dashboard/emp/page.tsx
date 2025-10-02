
"use client"

import * as React from "react"
import { useState, useEffect, useMemo } from "react"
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  TrendingDown,
  TrendingUp,
  Loader,
  User,
  DollarSign,
  GraduationCap,
  RefreshCw,
  Bell,
  Users,
  Cake,
  Smile,
} from "lucide-react"
import { AppSidebar } from "@/components/app-sidebar_emp"
import { SiteHeader } from "@/components/site-header"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"
import { toast } from "sonner"

// Types based on schema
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
  date_of_birth?: string
  gender?: string
  photo_url?: string
  user_id?: string
  departments?: { name: string }
  positions?: { title: string }
}

interface AttendanceData {
  date: string
  present: number
  absent: number
  late: number
}

interface Notification {
  id: string
  type: string
  title: string
  message: string
  created_at: string
  read: boolean
  employee_id?: string
  related_entity_id?: string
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
  employees: {
    first_name: string
    last_name: string
    departments: { name: string }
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

interface OnlineUser {
  id: string
  first_name: string
  last_name: string
  photo_url?: string
  last_seen: string
  is_online: boolean
}

interface BirthdayEmployee {
  id: string
  first_name: string
  last_name: string
  photo_url?: string
  date_of_birth: string
  days_until_birthday: number
}

// Dynamic color palettes for cards
const colorPalettes = [
  {
    gradient: "from-blue-500/10 to-blue-600/5",
    border: "border-blue-200 dark:border-blue-800",
    icon: "text-blue-600 dark:text-blue-400"
  },
  {
    gradient: "from-purple-500/10 to-purple-600/5", 
    border: "border-purple-200 dark:border-purple-800",
    icon: "text-purple-600 dark:text-purple-400"
  },
  {
    gradient: "from-green-500/10 to-green-600/5",
    border: "border-green-200 dark:border-green-800",
    icon: "text-green-600 dark:text-green-400"
  },
  {
    gradient: "from-orange-500/10 to-orange-600/5",
    border: "border-orange-200 dark:border-orange-800",
    icon: "text-orange-600 dark:text-orange-400"
  },
  {
    gradient: "from-pink-500/10 to-pink-600/5",
    border: "border-pink-200 dark:border-pink-800",
    icon: "text-pink-600 dark:text-pink-400"
  },
  {
    gradient: "from-indigo-500/10 to-indigo-600/5",
    border: "border-indigo-200 dark:border-indigo-800",
    icon: "text-indigo-600 dark:text-indigo-400"
  }
]

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const chartConfig = {
  present: { label: "Present", color: "#3b82f6" },
  absent: { label: "Absent", color: "#ef4444" },
  late: { label: "Late", color: "#f59e0b" },
  basic_salary: { label: "Basic Salary", color: "#3b82f6" },
  net_salary: { label: "Net Salary", color: "#10b981" },
  balance_days: { label: "Available", color: "#3b82f6" },
  used_days: { label: "Used", color: "#ef4444" },
  employee_count: { label: "Employees", color: "#8b5cf6" },
} satisfies ChartConfig

export default function Page() {
  const [, setEmployees] = useState<Employee[]>([])
  const [attendanceData, setAttendanceData] = useState<AttendanceData[]>([])
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [trainings, setTrainings] = useState<Training[]>([])
  const [performanceData, setPerformanceData] = useState<PerformanceReview[]>([])
  const [departmentStats, setDepartmentStats] = useState<DepartmentStats[]>([])
  const [payrollSummary, setPayrollSummary] = useState<PayrollSummary[]>([])
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([])
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([])
  const [upcomingBirthdays, setUpcomingBirthdays] = useState<BirthdayEmployee[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | '90d'>('30d')
  const [activeAttendanceChart, setActiveAttendanceChart] = useState<keyof typeof chartConfig>('present')
  const [cardColors, setCardColors] = useState<typeof colorPalettes>([])
  const [showNotifications, setShowNotifications] = useState(false)

  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    maleEmployees: 0,
    femaleEmployees: 0,
    averageAge: 0,
    genderRatio: 0,
    onlineCount: 0,
    avgPerformance: 0,
    totalDepartments: 0,
    myPayrollThisMonth: 0,
    myTrainingSessions: 0,
    unreadNotifications: 0,
    upcomingBirthdays: 0
  })

  // Shuffle colors on component mount and refresh
  useEffect(() => {
    const shuffledColors = [...colorPalettes].sort(() => Math.random() - 0.5)
    setCardColors(shuffledColors)
  }, [])

  // Fetch all data
  useEffect(() => {
    fetchDashboardData()
    // Set up real-time subscriptions
    setupRealtimeSubscriptions()
  }, [timeRange])

  // Check for online users every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      fetchOnlineUsers()
    }, 30000)
    return () => clearInterval(interval)
  }, [])

  const setupRealtimeSubscriptions = () => {
    // Subscribe to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        fetchOnlineUsers()
      }
    })

    return () => {
      subscription.unsubscribe()
    }
  }

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      await Promise.all([
        fetchEmployees(),
        fetchAttendanceData(),
        fetchNotifications(),
        fetchTrainings(),
        fetchPerformanceData(),
        fetchDepartmentStats(),
        fetchPayrollSummary(),
        fetchLeaveBalances(),
        fetchOnlineUsers(),
        fetchBirthdayNotifications()
      ])
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      toast.error("Failed to fetch dashboard data")
    } finally {
      setLoading(false)
    }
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
    
    // Calculate gender statistics and average age
    const maleCount = data?.filter(emp => emp.gender?.toLowerCase() === 'male').length || 0
    const femaleCount = data?.filter(emp => emp.gender?.toLowerCase() === 'female').length || 0
    const genderRatio = femaleCount > 0 ? (maleCount / femaleCount * 100) : 0
    
    // Calculate average age
    const employeesWithBirthdate = data?.filter(emp => emp.date_of_birth) || []
    const totalAge = employeesWithBirthdate.reduce((sum, emp) => {
      const birthDate = new Date(emp.date_of_birth!)
      const today = new Date()
      const age = today.getFullYear() - birthDate.getFullYear()
      return sum + age
    }, 0)
    const averageAge = employeesWithBirthdate.length > 0 ? Math.round(totalAge / employeesWithBirthdate.length) : 0

    setStats(prev => ({
      ...prev,
      totalEmployees: count || 0,
      activeEmployees: data?.filter(emp => emp.status === 'active').length || 0,
      maleEmployees: maleCount,
      femaleEmployees: femaleCount,
      genderRatio: Math.round(genderRatio),
      averageAge
    }))
  }

  const fetchOnlineUsers = async () => {
    try {
      console.log('Fetching online users...')
      
      // Get current session to identify current user
      const { data: { session } } = await supabase.auth.getSession()
      console.log('Current session:', session?.user?.id)
      
      // Fetch employees with their user associations
      const { data: employeesData, error: employeesError } = await supabase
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

      if (employeesError) {
        console.error('Error fetching employees for online status:', employeesError)
        return
      }

      console.log('Employees with user_id:', employeesData?.length)

      // Get users table data to check for recent activity
      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, updated_at, status')
        .eq('status', 'Active')

      if (usersError) {
        console.error('Error fetching users data:', usersError)
      }

      console.log('Active users from users table:', usersData?.length)

      // Create a map of user_id to user data for quick lookup
      const usersMap = new Map(usersData?.map(user => [user.id, user]) || [])

      // Determine online status based on recent activity (last 15 minutes)
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000)
      
      const onlineUsers: OnlineUser[] = employeesData?.map(employee => {
        const userData = usersMap.get(employee.user_id!)
        const employeeLastActivity = new Date(employee.updated_at || 0)
        const userLastActivity = userData ? new Date(userData.updated_at || 0) : new Date(0)
        
        // Consider user online if:
        // 1. They are the current logged-in user, OR
        // 2. Their employee record was updated recently, OR
        // 3. Their user record was updated recently
        const isCurrentUser = session?.user?.id === employee.user_id
        const hasRecentEmployeeActivity = employeeLastActivity > fifteenMinutesAgo
        const hasRecentUserActivity = userLastActivity > fifteenMinutesAgo
        
        const isOnline = isCurrentUser || hasRecentEmployeeActivity || hasRecentUserActivity
        
        console.log(`Employee ${employee.first_name} ${employee.last_name}:`, {
          isCurrentUser,
          hasRecentEmployeeActivity,
          hasRecentUserActivity,
          isOnline,
          employeeLastActivity: employee.updated_at,
          userLastActivity: userData?.updated_at
        })

        return {
          id: employee.id,
          first_name: employee.first_name,
          last_name: employee.last_name,
          photo_url: employee.photo_url,
          last_seen: Math.max(employeeLastActivity.getTime(), userLastActivity.getTime()) > 0 
            ? new Date(Math.max(employeeLastActivity.getTime(), userLastActivity.getTime())).toISOString()
            : new Date().toISOString(),
          is_online: isOnline
        }
      }) || []

      console.log('Final online users:', onlineUsers.filter(u => u.is_online).length, 'out of', onlineUsers.length)

      setOnlineUsers(onlineUsers)
      setStats(prev => ({ 
        ...prev, 
        onlineCount: onlineUsers.filter(u => u.is_online).length 
      }))

    } catch (error) {
      console.error('Error in fetchOnlineUsers:', error)
      setOnlineUsers([])
      setStats(prev => ({ ...prev, onlineCount: 0 }))
    }
  }

  const fetchBirthdayNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('id, first_name, last_name, photo_url, date_of_birth')
        .not('date_of_birth', 'is', null)
        .eq('status', 'active')

      if (error) {
        console.error('Error fetching birthdays:', error)
        return
      }

      const today = new Date()
      const upcomingBirthdays: BirthdayEmployee[] = []

      data?.forEach(employee => {
        if (employee.date_of_birth) {
          const birthDate = new Date(employee.date_of_birth)
          const thisYearBirthday = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate())
          
          // If birthday has passed this year, check next year
          if (thisYearBirthday < today) {
            thisYearBirthday.setFullYear(today.getFullYear() + 1)
          }
          
          const daysUntilBirthday = Math.ceil((thisYearBirthday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
          
          // Show birthdays in the next 5 days
          if (daysUntilBirthday >= 0 && daysUntilBirthday <= 5) {
            upcomingBirthdays.push({
              ...employee,
              days_until_birthday: daysUntilBirthday
            })
          }
        }
      })

      setUpcomingBirthdays(upcomingBirthdays)
      setStats(prev => ({ ...prev, upcomingBirthdays: upcomingBirthdays.length }))

      // Create birthday notifications
      const birthdayNotifications: Notification[] = upcomingBirthdays.map(emp => ({
        id: `birthday-${emp.id}`,
        type: 'birthday',
        title: 'Upcoming Birthday',
        message: emp.days_until_birthday === 0 
          ? `Today is ${emp.first_name} ${emp.last_name}'s birthday! 🎉`
          : `${emp.first_name} ${emp.last_name}'s birthday is in ${emp.days_until_birthday} day${emp.days_until_birthday > 1 ? 's' : ''}`,
        created_at: new Date().toISOString(),
        read: false,
        employee_id: emp.id
      }))

      // Add birthday notifications to the notifications list
      setNotifications(prev => {
        const nonBirthdayNotifications = prev.filter(n => n.type !== 'birthday')
        return [...birthdayNotifications, ...nonBirthdayNotifications]
      })

      setStats(prev => ({ 
        ...prev, 
        unreadNotifications: prev.unreadNotifications + birthdayNotifications.length 
      }))

    } catch (error) {
      console.error('Error fetching birthday notifications:', error)
    }
  }

  const fetchAttendanceData = async () => {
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

    const attendanceByDate = data?.reduce((acc: any, record) => {
      const date = record.date
      if (!acc[date]) acc[date] = { date, present: 0, absent: 0, late: 0 }
      acc[date][record.status] = (acc[date][record.status] || 0) + 1
      return acc
    }, {})

    setAttendanceData(Object.values(attendanceByDate || {}) as AttendanceData[])
  }

  const fetchNotifications = async () => {
    // Fetch actual notifications from database
    const { data: notificationsData, error } = await supabase
      .from('notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Error fetching notifications:', error)
      return
    }

    const notifications = notificationsData?.map(notif => ({
      id: notif.id,
      type: notif.related_entity_type || 'general',
      title: notif.title,
      message: notif.message,
      created_at: notif.created_at,
      read: notif.is_read || false,
      employee_id: notif.employee_id,
      related_entity_id: notif.related_entity_id
    })) || []

    setNotifications(prev => {
      const birthdayNotifications = prev.filter(n => n.type === 'birthday')
      return [...birthdayNotifications, ...notifications]
    })

    setStats(prev => ({ 
      ...prev, 
      unreadNotifications: notifications.filter(n => !n.read).length + prev.upcomingBirthdays
    }))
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
    setStats(prev => ({ ...prev, myTrainingSessions: count || 0 }))
  }

  const fetchPerformanceData = async () => {
    const { data, error } = await supabase
      .from('performance_reviews')
      .select(`
        *,
        employees:employees!performance_reviews_employee_id_fkey(
          first_name,
          last_name,
          departments:departments!employees_department_id_fkey(name)
        )
      `)
      .eq('status', 'draft')
      .not('overall_score', 'is', null)
      .order('completed_at', { ascending: false })
      .limit(5)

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

    const departmentStats = data?.map(dept => ({
      name: dept.name,
      employee_count: dept.department_members?.length || 0,
      fill: COLORS[Math.floor(Math.random() * COLORS.length)]
    })) || []

    setDepartmentStats(departmentStats)
    setStats(prev => ({ ...prev, totalDepartments: count || 0 }))
  }

  const fetchPayrollSummary = async () => {
    // Get current user's payroll data
    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) return

    const { data: employeeData, error: empError } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', userData.user.id)
      .single()

    if (empError || !employeeData) return

    const endDate = new Date()
    const startDate = new Date()
    startDate.setMonth(startDate.getMonth() - 6)

    const { data, error } = await supabase
      .from('payroll')
      .select('pay_period_start, basic_salary, net_salary')
      .eq('employee_id', employeeData.id)
      .gte('pay_period_start', startDate.toISOString().split('T')[0])
      .lte('pay_period_start', endDate.toISOString().split('T')[0])
      .in('status', ['paid', 'processed'])

    if (error) {
      console.error('Error fetching payroll:', error)
      return
    }

    const summary = data?.map(item => ({
      date: item.pay_period_start,
      basic_salary: item.basic_salary || 0,
      net_salary: item.net_salary || 0
    })) || []

    setPayrollSummary(summary)
    const currentMonth = new Date().toLocaleString('default', { month: 'short' })
    const thisMonth = summary.find(m => new Date(m.date).toLocaleString('default', { month: 'short' }) === currentMonth)
    setStats(prev => ({ ...prev, myPayrollThisMonth: thisMonth?.net_salary || 0 }))
  }

  const fetchLeaveBalances = async () => {
    // Get current user's leave balances
    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) return

    const { data: employeeData, error: empError } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', userData.user.id)
      .single()

    if (empError || !employeeData) return

    const { data, error } = await supabase
      .from('leave_balances')
      .select(`
        balance_days,
        leave_types!leave_balances_leave_type_id_fkey(name, id)
      `)
      .eq('employee_id', employeeData.id)
      .eq('year', new Date().getFullYear())

    if (error) {
      console.error('Error fetching leave balances:', error)
      return
    }

    const { data: usedLeave } = await supabase
      .from('leave_requests')
      .select('leave_type_id, start_date, end_date')
      .eq('employee_id', employeeData.id)
      .eq('status', 'approved')
      .gte('start_date', `${new Date().getFullYear()}-01-01`)

    const leaveBalances = data?.reduce((acc: any, balance) => {
      const leaveType = Array.isArray(balance.leave_types) && balance.leave_types.length > 0
        ? balance.leave_types[0]?.name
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

  const markNotificationAsRead = async (notificationId: string) => {
    if (notificationId.startsWith('birthday-')) {
      // Handle birthday notifications
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      )
    } else {
      // Handle database notifications
      const { error } = await supabase
        .from('notifications')  
        .update({ is_read: true })
        .eq('id', notificationId)

      if (error) {
        console.error('Error marking notification as read:', error)
        return
      }

      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      )
    }

    setStats(prev => ({ 
      ...prev, 
      unreadNotifications: Math.max(0, prev.unreadNotifications - 1) 
    }))
  }

  const attendanceTotal = useMemo(
    () => ({
      present: attendanceData.reduce((acc, curr) => acc + curr.present, 0),
      absent: attendanceData.reduce((acc, curr) => acc + curr.absent, 0),
      late: attendanceData.reduce((acc, curr) => acc + curr.late, 0),
    }),
    [attendanceData]
  )

  if (loading) {
    return (
      <SidebarProvider style={{ "--sidebar-width": "calc(var(--spacing) * 72)", "--header-height": "calc(var(--spacing) * 12)" } as React.CSSProperties}>
        <AppSidebar variant="inset" />
        <SidebarInset>
          <SiteHeader />
          <div className="flex flex-1 items-center justify-center">
            <Loader className="h-8 w-8 animate-spin text-primary" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  return (
    <SidebarProvider style={{ "--sidebar-width": "calc(var(--spacing) * 72)", "--header-height": "calc(var(--spacing) * 12)" } as React.CSSProperties}>
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col bg-gradient-to-b from-background to-background/80">
          <div className="@container/main flex flex-1 flex-col gap-6 p-4 md:p-6 lg:p-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight font-sans">Employee Dashboard</h1>
                <p className="text-muted-foreground text-sm mt-1">Your personalized workplace overview and insights</p>
              </div>
              <div className="relative">
                <Sheet open={showNotifications} onOpenChange={setShowNotifications}>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="icon" className="relative">
                      <Bell className="h-5 w-5" />
                      {stats.unreadNotifications > 0 && (
                        <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 animate-pulse" variant="destructive">
                          {stats.unreadNotifications}
                        </Badge>
                      )}
                    </Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Notifications</SheetTitle>
                      <SheetDescription>
                        Your recent notifications and updates
                      </SheetDescription>
                    </SheetHeader>
                    <div className="mt-6 space-y-4 max-h-[80vh] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">No notifications</p>
                      ) : (
                        notifications.map((notification) => (
                          <div
                            key={notification.id}
                            className={`p-4 rounded-lg border transition-colors ${
                              notification.read 
                                ? 'bg-muted/50 border-border' 
                                : 'bg-background border-primary/20 shadow-sm'
                            }`}
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  {notification.type === 'birthday' && <Cake className="h-4 w-4 text-orange-500" />}
                                  <h4 className="text-sm font-medium">{notification.title}</h4>
                                  {!notification.read && (
                                    <div className="h-2 w-2 bg-primary rounded-full" />
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground">{notification.message}</p>
                                <p className="text-xs text-muted-foreground mt-2">
                                  {new Date(notification.created_at).toLocaleString()}
                                </p>
                              </div>
                              {!notification.read && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => markNotificationAsRead(notification.id)}
                                  className="text-xs"
                                >
                                  Mark read
                                </Button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </SheetContent>
                </Sheet>
              </div>
            </div>

            {/* Enhanced Stats Cards with Dynamic Colors */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                { 
                  title: "Male Employees", 
                  value: stats.maleEmployees, 
                  subtext: `${((stats.maleEmployees / stats.totalEmployees) * 100).toFixed(1)}% of total`, 
                  icon: User,
                  colorIndex: 0
                },
                { 
                  title: "Female Employees", 
                  value: stats.femaleEmployees, 
                  subtext: `${((stats.femaleEmployees / stats.totalEmployees) * 100).toFixed(1)}% of total`, 
                  icon: User,
                  colorIndex: 1
                },
                { 
                  title: "Gender Ratio", 
                  value: `${stats.genderRatio}%`, 
                  subtext: "Male to Female", 
                  icon: Users,
                  colorIndex: 2
                },
                { 
                  title: "Average Age", 
                  value: `${stats.averageAge} yrs`, 
                  subtext: "Across all employees", 
                  icon: Smile,
                  colorIndex: 3
                },
              ].map((stat, index) => {
                const colors = cardColors[stat.colorIndex] || cardColors[0]
                return (
                  <Card key={index} className={`border-none shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br ${colors.gradient} ${colors.border}`}>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                      <stat.icon className={`h-4 w-4 ${colors.icon}`} />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold font-sans">{stat.value}</div>
                      <p className="text-xs text-muted-foreground">{stat.subtext}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Second Row of Stats */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {[
                { 
                  title: "Online Members", 
                  value: stats.onlineCount, 
                  subtext: "Currently active", 
                  icon: Users,
                  colorIndex: 4
                },
                { 
                  title: "Upcoming Birthdays", 
                  value: stats.upcomingBirthdays, 
                  subtext: "Next 5 days", 
                  icon: Cake,
                  colorIndex: 5
                },
                { 
                  title: "My Trainings", 
                  value: stats.myTrainingSessions, 
                  subtext: "Enrolled sessions", 
                  icon: GraduationCap,
                  colorIndex: 0
                },
                { 
                  title: "My Payroll", 
                  value: `Ksh ${(stats.myPayrollThisMonth / 1000).toFixed(1)}k`, 
                  subtext: "This month", 
                  icon: DollarSign,
                  colorIndex: 1
                },
              ].map((stat, index) => {
                const colors = cardColors[stat.colorIndex] || cardColors[0]
                return (
                  <Card key={index} className={`border-none shadow-sm hover:shadow-md transition-all duration-300 bg-gradient-to-br ${colors.gradient} ${colors.border}`}>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                      <stat.icon className={`h-4 w-4 ${colors.icon}`} />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold font-sans">{stat.value}</div>
                      <p className="text-xs text-muted-foreground">{stat.subtext}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {/* Online Members Detailed Card */}
            <Card className="border-none shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="font-sans flex items-center gap-2">
                    <Users className="h-5 w-5 text-green-500" />
                    Online Members
                  </CardTitle>
                  <CardDescription>Currently active employees</CardDescription>
                </div>
                <Button variant="ghost" size="icon" onClick={() => fetchOnlineUsers()}>
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                {onlineUsers.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-sm text-muted-foreground">No users currently online</p>
                    <p className="text-xs text-muted-foreground mt-1">Users who have been active in the last 15 minutes will appear here</p>
                  </div>
                ) : (
                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {onlineUsers.filter(user => user.is_online).map((user) => (
                      <div key={user.id} className="flex items-center space-x-3 p-3 rounded-lg bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800">
                        <div className="relative">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={user.photo_url} />
                            <AvatarFallback>
                              {user.first_name.charAt(0)}
                              {user.last_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="absolute -top-1 -right-1 h-3 w-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-900" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium font-sans truncate">
                            {user.first_name} {user.last_name}
                          </p>
                          <p className="text-xs text-green-600 dark:text-green-400">
                            Active now
                          </p>
                        </div>
                      </div>
                    ))}
                    {onlineUsers.filter(user => user.is_online).length === 0 && (
                      <div className="col-span-full text-center py-4">
                        <p className="text-sm text-muted-foreground">No users currently active</p>
                        <p className="text-xs text-muted-foreground mt-1">Check back later or refresh to see active users</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <Card className="col-span-2 border-none shadow-sm">
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="font-sans">Attendance Overview</CardTitle>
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

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-sans">Department Distribution</CardTitle>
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
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-sans">Upcoming Trainings</CardTitle>
                  <CardDescription>Your enrolled training sessions</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {trainings.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No upcoming trainings</p>
                    ) : (
                      trainings.map((training) => (
                        <div key={training.id} className="flex items-center p-3 hover:bg-muted/50 rounded-lg transition-colors border">
                          <div className="space-y-1 flex-1">
                            <p className="text-sm font-medium font-sans">{training.title}</p>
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

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-sans">Performance Highlights</CardTitle>
                  <CardDescription>Recent performance reviews</CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Employee</TableHead>
                        <TableHead>Department</TableHead>
                        <TableHead className="text-right">Score</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {performanceData.map((performance) => (
                        <TableRow key={performance.id}>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <span className="font-sans">
                                {performance.employees.first_name} {performance.employees.last_name}
                              </span>
                              {performance.overall_score >= 4 ? (
                                <TrendingUp className="h-4 w-4 text-green-500" />
                              ) : (
                                <TrendingDown className="h-4 w-4 text-red-500" />
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{performance.employees.departments?.name}</TableCell>
                          <TableCell className="text-right">
                            <Badge variant={performance.overall_score >= 4 ? "default" : "secondary"}>
                              {performance.overall_score}/5
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-sans flex items-center gap-2">
                    <Cake className="h-5 w-5 text-orange-500" />
                    Upcoming Birthdays
                  </CardTitle>
                  <CardDescription>Celebrate with your colleagues</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {upcomingBirthdays.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No upcoming birthdays</p>
                    ) : (
                      upcomingBirthdays.map((birthday) => (
                        <div key={birthday.id} className="flex items-center space-x-3 p-3 rounded-lg bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800">
                          <Avatar className="h-10 w-10">
                            <AvatarImage src={birthday.photo_url} />
                            <AvatarFallback>
                              {birthday.first_name.charAt(0)}
                              {birthday.last_name.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="text-sm font-medium font-sans">
                              {birthday.first_name} {birthday.last_name}
                            </p>
                            <p className="text-xs text-orange-600 dark:text-orange-400">
                              {birthday.days_until_birthday === 0 
                                ? "Birthday today! 🎉" 
                                : `Birthday in ${birthday.days_until_birthday} day${birthday.days_until_birthday > 1 ? 's' : ''}`
                              }
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-sans">My Payroll Summary</CardTitle>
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

              <Card className="border-none shadow-sm">
                <CardHeader>
                  <CardTitle className="font-sans">My Leave Balances</CardTitle>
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