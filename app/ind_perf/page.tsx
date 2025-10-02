"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CalendarDays, Target, TrendingUp, Users, BookOpen, Star, Clock, Trophy } from "lucide-react";
import { toast } from "sonner";
import { PerformanceReviews } from "@/components/performance/PerformanceReviews";
import { GoalsSection } from "@/components/performance/GoalsSection";
import { SkillsSection } from "@/components/performance/SkillsSection";
import { FeedbackSection } from "@/components/performance/FeedbackSection";
import { AttendanceSection } from "@/components/performance/AttendanceSection";
import { TrainingSection } from "@/components/performance/TrainingSection";
import type { User } from "@supabase/supabase-js";

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  photo_url?: string;
  hire_date: string;
  employment_status?: string;
  status?: string;
  departments?: {
    name: string;
  };
  positions?: {
    title: string;
  };
}

interface PerformanceStats {
  averageScore: number;
  completedGoals: number;
  totalGoals: number;
  skillsCount: number;
  feedbackCount: number;
  attendanceRate: number;
  completedTrainings: number;
}

const Performance = () => {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [stats, setStats] = useState<PerformanceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);

  const fetchEmployeeData = useCallback(async (userId: string) => {
    try {
      setLoading(true);
      
      // First, get employee data based on user_id
      const { data: employeeData, error: employeeError } = await supabase
        .from('employees')
        .select(`
          *,
          departments!employees_department_id_fkey(name),
          positions(title)
        `)
        .eq('user_id', userId)
        .single();

      if (employeeError) {
        console.error('Error fetching employee:', employeeError);
        toast.error('Failed to load employee data. Please ensure your profile is set up correctly.');
        return;
      }

      if (!employeeData) {
        toast.error('Employee profile not found. Please contact HR to set up your profile.');
        return;
      }

      setEmployee(employeeData);
      
      // Fetch performance stats for this employee
      await fetchPerformanceStats(employeeData.id);
      
    } catch (error) {
      console.error('Error fetching employee data:', error);
      toast.error('Failed to load employee data');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPerformanceStats = async (employeeId: string) => {
    try {
      // Fetch performance review stats
      const { data: reviewsData } = await supabase
        .from('performance_reviews')
        .select('overall_score')
        .eq('employee_id', employeeId)
        .eq('status', 'completed');

      // Fetch goals stats
      const { data: goalsData } = await supabase
        .from('goals')
        .select('status')
        .eq('employee_id', employeeId);

      // Fetch skills count
      const { data: skillsData } = await supabase
        .from('employee_skills')
        .select('id')
        .eq('employee_id', employeeId);

      // Fetch feedback count
      const { data: feedbackData } = await supabase
        .from('feedback')
        .select('id')
        .eq('receiver_id', employeeId);

      // Fetch attendance stats (last 30 days)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: attendanceData } = await supabase
        .from('attendance')
        .select('status')
        .eq('employee_id', employeeId)
        .gte('date', thirtyDaysAgo.toISOString().split('T')[0]);

      // Fetch training stats
      const { data: trainingData } = await supabase
        .from('training_participants')
        .select('completion_date')
        .eq('employee_id', employeeId);

      // Calculate stats
      const averageScore = reviewsData?.length ? 
        reviewsData.reduce((sum, review) => sum + (review.overall_score || 0), 0) / reviewsData.length : 0;
      
      const completedGoals = goalsData?.filter(goal => goal.status === 'completed').length || 0;
      const totalGoals = goalsData?.length || 0;
      
      const presentDays = attendanceData?.filter(att => att.status === 'present').length || 0;
      const totalDays = attendanceData?.length || 1;
      const attendanceRate = (presentDays / totalDays) * 100;
      
      const completedTrainings = trainingData?.filter(training => training.completion_date).length || 0;

      setStats({
        averageScore,
        completedGoals,
        totalGoals,
        skillsCount: skillsData?.length || 0,
        feedbackCount: feedbackData?.length || 0,
        attendanceRate,
        completedTrainings
      });
    } catch (error) {
      console.error('Error fetching performance stats:', error);
      toast.error('Failed to load performance statistics');
    }
  };

  useEffect(() => {
    // Get initial session
    const getSession = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('Error getting session:', error);
          toast.error('Authentication error');
          return;
        }
        
        if (session?.user) {
          setUser(session.user);
          await fetchEmployeeData(session.user.id);
        } else {
          toast.error('Please log in to view your performance data');
        }
      } catch (error) {
        console.error('Error in getSession:', error);
        toast.error('Failed to authenticate');
      } finally {
        setAuthLoading(false);
      }
    };

    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user);
          await fetchEmployeeData(session.user.id);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setEmployee(null);
          setStats(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [fetchEmployeeData]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">
          <div className="text-lg">Authenticating...</div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-96">
          <CardHeader className="text-center">
            <CardTitle>Authentication Required</CardTitle>
            <CardDescription>
              Please log in to view your performance data.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (loading || !employee || !stats) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">
          <div className="text-lg">Loading your performance data...</div>
        </div>
      </div>
    );
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'on_leave': return 'bg-yellow-500';
      case 'terminated': return 'bg-red-500';
      default: return 'bg-muted';
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Employee Profile Card */}
        <Card className="lg:w-80">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <Avatar className="h-24 w-24">
                <AvatarImage src={employee.photo_url} />
                <AvatarFallback className="text-xl">
                  {getInitials(employee.first_name, employee.last_name)}
                </AvatarFallback>
              </Avatar>
            </div>
            <CardTitle className="text-2xl">
              {employee.first_name} {employee.last_name}
            </CardTitle>
            <CardDescription className="space-y-2">
              <div className="flex items-center justify-center gap-2">
                <Badge variant="outline">{employee.positions?.title || 'No Position'}</Badge>
                <div className={`w-2 h-2 rounded-full ${getStatusColor(employee.status)}`} />
              </div>
              <div>{employee.departments?.name || 'No Department'}</div>
              <div className="text-sm text-muted-foreground">{employee.email}</div>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
              <span>Hired: {new Date(employee.hire_date).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>{employee.employment_status || 'Full-time'}</span>
            </div>
          </CardContent>
        </Card>

        {/* Performance Overview Cards */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-950 dark:to-blue-900 border-blue-200 dark:border-blue-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-600 dark:text-blue-400">Avg Performance</p>
                  <p className="text-3xl font-bold text-blue-700 dark:text-blue-300">
                    {stats.averageScore.toFixed(1)}
                  </p>
                  <p className="text-xs text-blue-500">out of 5.0</p>
                </div>
                <Star className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-600 dark:text-green-400">Goals Completed</p>
                  <p className="text-3xl font-bold text-green-700 dark:text-green-300">
                    {stats.completedGoals}
                  </p>
                  <p className="text-xs text-green-500">of {stats.totalGoals} total</p>
                </div>
                <Target className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-950 dark:to-purple-900 border-purple-200 dark:border-purple-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-600 dark:text-purple-400">Attendance Rate</p>
                  <p className="text-3xl font-bold text-purple-700 dark:text-purple-300">
                    {stats.attendanceRate.toFixed(0)}%
                  </p>
                  <p className="text-xs text-purple-500">last 30 days</p>
                </div>
                <Clock className="h-8 w-8 text-purple-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-orange-50 to-orange-100 dark:from-orange-950 dark:to-orange-900 border-orange-200 dark:border-orange-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-orange-600 dark:text-orange-400">Skills Tracked</p>
                  <p className="text-3xl font-bold text-orange-700 dark:text-orange-300">
                    {stats.skillsCount}
                  </p>
                  <p className="text-xs text-orange-500">active skills</p>
                </div>
                <TrendingUp className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-teal-50 to-teal-100 dark:from-teal-950 dark:to-teal-900 border-teal-200 dark:border-teal-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-teal-600 dark:text-teal-400">Feedback Received</p>
                  <p className="text-3xl font-bold text-teal-700 dark:text-teal-300">
                    {stats.feedbackCount}
                  </p>
                  <p className="text-xs text-teal-500">total reviews</p>
                </div>
                <Users className="h-8 w-8 text-teal-500" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-r from-indigo-50 to-indigo-100 dark:from-indigo-950 dark:to-indigo-900 border-indigo-200 dark:border-indigo-800">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-indigo-600 dark:text-indigo-400">Trainings Done</p>
                  <p className="text-3xl font-bold text-indigo-700 dark:text-indigo-300">
                    {stats.completedTrainings}
                  </p>
                  <p className="text-xs text-indigo-500">completed</p>
                </div>
                <Trophy className="h-8 w-8 text-indigo-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Detailed Performance Tabs */}
      <Tabs defaultValue="reviews" className="w-full">
        <TabsList className="flex w-full overflow-x-auto pb-2 gap-1 md:grid md:grid-cols-6">
    <TabsTrigger 
      value="reviews" 
      className="flex flex-col items-center gap-1 px-3 py-2 text-xs min-w-[80px] md:flex-row md:text-sm"
    >
      <Star className="h-4 w-4" />
      <span>Reviews</span>
    </TabsTrigger>
    <TabsTrigger 
      value="goals" 
      className="flex flex-col items-center gap-1 px-3 py-2 text-xs min-w-[80px] md:flex-row md:text-sm"
    >
      <Target className="h-4 w-4" />
      <span>Goals</span>
    </TabsTrigger>
    <TabsTrigger 
      value="skills" 
      className="flex flex-col items-center gap-1 px-3 py-2 text-xs min-w-[80px] md:flex-row md:text-sm"
    >
      <TrendingUp className="h-4 w-4" />
      <span>Skills</span>
    </TabsTrigger>
    <TabsTrigger 
      value="feedback" 
      className="flex flex-col items-center gap-1 px-3 py-2 text-xs min-w-[80px] md:flex-row md:text-sm"
    >
      <Users className="h-4 w-4" />
      <span>Feedback</span>
    </TabsTrigger>
    <TabsTrigger 
      value="attendance" 
      className="flex flex-col items-center gap-1 px-3 py-2 text-xs min-w-[80px] md:flex-row md:text-sm"
    >
      <Clock className="h-4 w-4" />
      <span>Attendance</span>
    </TabsTrigger>
    <TabsTrigger 
      value="training" 
      className="flex flex-col items-center gap-1 px-3 py-2 text-xs min-w-[80px] md:flex-row md:text-sm"
    >
      <BookOpen className="h-4 w-4" />
      <span>Training</span>
    </TabsTrigger>
  </TabsList>

        <TabsContent value="reviews" className="mt-6">
          <PerformanceReviews employeeId={employee.id} />
        </TabsContent>

        <TabsContent value="goals" className="mt-6">
          <GoalsSection employeeId={employee.id} />
        </TabsContent>

        <TabsContent value="skills" className="mt-6">
          <SkillsSection employeeId={employee.id} />
        </TabsContent>

        <TabsContent value="feedback" className="mt-6">
          <FeedbackSection employeeId={employee.id} />
        </TabsContent>

        <TabsContent value="attendance" className="mt-6">
          <AttendanceSection employeeId={employee.id} />
        </TabsContent>

        <TabsContent value="training" className="mt-6">
          <TrainingSection employeeId={employee.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Performance;