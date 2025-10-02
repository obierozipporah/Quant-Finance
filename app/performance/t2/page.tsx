"use client";
import AdminProtection from "@/prot/prot";

import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ChevronUp, Star, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import SkillsManagement from "@/components/SkillsManagement";

// Types based on schema
type PerformanceReview = {
  id: string;
  employee_id: string;
  employeeName: string;
  position: string;
  department: string;
  branch?: string;
  review_period: string;
  overall_score: number;
  status: "draft" | "in_progress" | "completed";
  reviewer_id: string;
  reviewerName: string;
  last_updated: string;
  avatar?: string;
  strengths?: string;
  areas_for_improvement?: string;
  goals?: string;
  feedback?: string;
};

type Goal = {
  id: string;
  title: string;
  description: string;
  due_date: string;
  progress: number;
  status: "not_started" | "in_progress" | "completed" | "exceeded";
};

type Skill = {
  id: string;
  name: string;
  level: number;
  target_level: number;
  category: string;
};

type Employee = {
  id: string;
  first_name: string;
  last_name: string;
  position: { title: string };
  department: { name: string };
  branch?: { name: string };
  hire_date: string;
  photo_url?: string;
};

type Feedback = {
  id: string;
  content: string;
  created_at: string;
  giver: {
    first_name: string;
    last_name: string;
  };
};

type TrainingProgram = {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  status: string;
};

type Branch = {
  id: string;
  name: string;
};

// Type for Supabase feedback query result
type FeedbackResponse = {
  id: string;
  content: string;
  created_at: string;
  giver: {
    first_name: string | null;
    last_name: string | null;
  } | null;
};

// Type for Supabase performance review query result
type PerformanceReviewResponse = {
  id: string;
  employee_id: string;
  review_period: string;
  overall_score: number;
  status: "draft" | "in_progress" | "completed";
  strengths: string | null;
  areas_for_improvement: string | null;
  goals: string | null;
  feedback: string | null;
  created_at: string;
  updated_at: string;
  reviewer: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    photo_url: string | null;
  } | null;
  employee: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    positions: { title: string | null } | null;
    departments: { name: string | null } | null;
    branch_employees: { branches: { name: string | null } | null }[] | null;
  } | null;
};

const Index = () => {
  // State management
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [performanceReviews, setPerformanceReviews] = useState<PerformanceReview[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [trainingPrograms, setTrainingPrograms] = useState<TrainingProgram[]>([]);
  const [newGoal, setNewGoal] = useState({ title: "", description: "", dueDate: "", targetProgress: 100 });
  const [newFeedback, setNewFeedback] = useState({ content: "" });
  const [newReview, setNewReview] = useState({
    review_period: "",
    overall_score: 0,
    strengths: "",
    areas_for_improvement: "",
    goals: "",
    feedback: "",
  });
  const [filters, setFilters] = useState({ reviewStatus: "all", goalStatus: "all", skillCategory: "all", branch: "all", search: "" });
  const [loading, setLoading] = useState(true);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [currentUserEmployeeId, setCurrentUserEmployeeId] = useState<string | null>(null);

  // Fetch authenticated user and initial data
  useEffect(() => {
    const fetchUserAndData = async () => {
      setLoading(true);
      console.log("Fetching user...");
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        console.error("Auth error:", authError);
        toast.error("Please log in to view performance data");
        setLoading(false);
        return;
      }
      console.log("Authenticated user ID:", user.id);

      // Fetch current user's employee ID
      const { data: userProfile, error: profileError } = await supabase
        .from("users")
        .select("employee_id")
        .eq("id", user.id)
        .single();
      console.log("User profile:", userProfile);

      let currentUserEmployeeId = null;
      if (profileError || !userProfile?.employee_id) {
        console.warn("No user profile found or no employee_id linked");
        toast.warning("User profile not found. Defaulting to first available employee.");
      } else {
        currentUserEmployeeId = userProfile.employee_id;
        setCurrentUserEmployeeId(currentUserEmployeeId);
      }

      // Fetch all branches
      const { data: branchesData, error: branchesError } = await supabase
        .from("branches")
        .select("id, name")
        .order("name");
      if (branchesError) {
        console.error("Branches error:", branchesError);
        toast.error("Error fetching branches");
      } else {
        setBranches(branchesData);
      }

      // Fetch all employees with proper joins including branch
      const { data: employeesData, error: employeesError } = await supabase
        .from("employees")
        .select(`
          id,
          first_name,
          last_name,
          hire_date,
          photo_url,
          positions!employees_position_id_fkey (title),
          departments!employees_department_id_fkey (name),
          branch_employees!inner (
            branches!branch_employees_branch_id_fkey (name)
          )
        `);
      console.log("Employees data:", employeesData, employeesError);

      if (employeesError || !employeesData || employeesData.length === 0) {
        console.error("Employees error:", employeesError);
        toast.error("No employees found in the database");
        setLoading(false);
        return;
      }

      const mappedEmployees = employeesData.map((emp: any) => ({
        id: emp.id,
        first_name: emp.first_name,
        last_name: emp.last_name,
        position: { title: emp.positions?.title ?? "N/A" },
        department: { name: emp.departments?.name ?? "N/A" },
        branch: emp.branch_employees[0]?.branches ? { name: emp.branch_employees[0].branches.name } : undefined,
        hire_date: emp.hire_date,
        photo_url: emp.photo_url,
      }));
      setEmployees(mappedEmployees);
      console.log("Mapped employees:", mappedEmployees);

      // Set default employee
      const userEmployee = currentUserEmployeeId
        ? mappedEmployees.find(emp => emp.id === currentUserEmployeeId)
        : mappedEmployees[0];
      if (userEmployee) {
        console.log("Setting current employee:", userEmployee);
        setCurrentEmployee(userEmployee);
        fetchEmployeeData(userEmployee.id);
      } else {
        console.warn("No valid employee found to set as current");
        toast.error("No valid employee found");
      }

      setLoading(false);
    };

    fetchUserAndData();
  }, []);

  // Fetch employee-specific data
  const fetchEmployeeData = async (employeeId: string) => {
    setLoading(true);

    // Fetch performance reviews
    const { data: reviewsData, error: reviewsError } = await supabase
      .from("performance_reviews")
      .select(`
        id,
        employee_id,
        review_period,
        overall_score,
        status,
        strengths,
        areas_for_improvement,
        goals,
        feedback,
        created_at,
        updated_at,
        reviewer:employees!performance_reviews_reviewer_id_fkey (id, first_name, last_name, photo_url),
        employee:employees!performance_reviews_employee_id_fkey (
          id,
          first_name,
          last_name,
          positions!employees_position_id_fkey (title),
          departments!employees_department_id_fkey (name),
          branch_employees!inner (
            branches!branch_employees_branch_id_fkey (name)
          )
        )
      `)
      .eq("employee_id", employeeId)
      .order("created_at", { ascending: false });

    if (reviewsError) {
      toast.error("Error fetching performance reviews");
      console.error(reviewsError);
    } else {
      setPerformanceReviews(reviewsData.map((review: any) => ({
        id: review.id,
        employee_id: review.employee_id,
        employeeName: `${review.employee.first_name} ${review.employee.last_name}`,
        position: review.employee.positions?.title ?? "N/A",
        department: review.employee.departments?.name ?? "N/A",
        branch: review.employee.branch_employees[0]?.branches?.name ?? "N/A",
        review_period: review.review_period,
        overall_score: review.overall_score,
        status: review.status,
        reviewer_id: review.reviewer.id,
        reviewerName: `${review.reviewer.first_name} ${review.reviewer.last_name}`,
        last_updated: new Date(review.updated_at).toLocaleDateString(),
        avatar: review.reviewer.photo_url,
        strengths: review.strengths,
        areas_for_improvement: review.areas_for_improvement,
        goals: review.goals,
        feedback: review.feedback,
      })));
    }

    // Fetch goals
    const { data: goalsData, error: goalsError } = await supabase
      .from("goals")
      .select("*")
      .eq("employee_id", employeeId)
      .order("created_at", { ascending: false });

    if (goalsError) {
      toast.error("Error fetching goals");
      console.error(goalsError);
    } else {
      setGoals(goalsData.map((goal: any) => ({
        id: goal.id,
        title: goal.title,
        description: goal.description,
        due_date: new Date(goal.due_date).toLocaleDateString(),
        progress: goal.progress,
        status: goal.status,
      })));
    }

    // Fetch skills
    const { data: skillsData, error: skillsError } = await supabase
      .from("employee_skills")
      .select(`
        id,
        employee_id,
        level,
        target_level,
        skills!employee_skills_skill_id_fkey (name, category)
      `)
      .eq("employee_id", employeeId)
      .order("created_at", { ascending: false });

    if (skillsError) {
      toast.error("Error fetching skills");
      console.error(skillsError);
    } else {
      setSkills(skillsData.map((skill: any) => ({
        id: skill.id,
        name: skill.skills.name,
        level: skill.level,
        target_level: skill.target_level,
        category: skill.skills.category,
      })));
    }

    // Fetch feedback
    const { data: feedbackData, error: feedbackError } = await supabase
      .from("feedback")
      .select(`
        id,
        content,
        created_at,
        giver:employees!feedback_giver_id_fkey (first_name, last_name)
      `)
      .eq("receiver_id", employeeId)
      .order("created_at", { ascending: false })
      .limit(5);

    if (feedbackError) {
      toast.error("Error fetching feedback");
      console.error(feedbackError);
    } else {
      setFeedback(feedbackData.map((fb: any) => ({
        id: fb.id,
        content: fb.content,
        created_at: new Date(fb.created_at).toLocaleDateString(),
        giver: {
          first_name: fb.giver?.first_name ?? "Unknown",
          last_name: fb.giver?.last_name ?? "User",
        },
      })));
    }

    // Fetch training programs
    const { data: trainingData, error: trainingError } = await supabase
      .from("training_participants")
      .select(`
        training_programs!training_participants_training_id_fkey (
          id,
          title,
          description,
          start_date,
          end_date,
          status
        )
      `)
      .eq("employee_id", employeeId);

    if (trainingError) {
      toast.error("Error fetching training programs");
      console.error(trainingError);
    } else {
      setTrainingPrograms(trainingData.map((tp: any) => ({
        id: tp.training_programs.id,
        title: tp.training_programs.title,
        description: tp.training_programs.description,
        start_date: new Date(tp.training_programs.start_date).toLocaleDateString(),
        end_date: new Date(tp.training_programs.end_date).toLocaleDateString(),
        status: tp.training_programs.status,
      })));
    }

    setLoading(false);
  };

  // Handle employee selection
  const handleEmployeeChange = async (employeeId: string) => {
    const selectedEmployee = employees.find((emp) => emp.id === employeeId);
    if (selectedEmployee) {
      setCurrentEmployee(selectedEmployee);
      fetchEmployeeData(employeeId);
    }
  };

  // Add new goal
  const handleAddGoal = async () => {
    if (!newGoal.title || !newGoal.dueDate || !currentEmployee) {
      toast.error("Please fill in all required fields");
      return;
    }

    const { data, error } = await supabase
      .from("goals")
      .insert({
        employee_id: currentEmployee.id,
        title: newGoal.title,
        description: newGoal.description,
        due_date: newGoal.dueDate,
        progress: 0,
        status: "not_started",
      })
      .select()
      .single();

    if (error) {
      toast.error("Error adding goal");
      console.error(error);
      return;
    }

    setGoals([{
      id: data.id,
      title: data.title,
      description: data.description,
      due_date: new Date(data.due_date).toLocaleDateString(),
      progress: data.progress,
      status: data.status as "not_started" | "in_progress" | "completed" | "exceeded",
    }, ...goals]);
    setNewGoal({ title: "", description: "", dueDate: "", targetProgress: 100 });
    toast.success("Goal added successfully");
  };

  // Update goal progress
  const handleUpdateProgress = async (id: string, newProgress: number) => {
    const status: "not_started" | "in_progress" | "completed" | "exceeded" =
      newProgress >= 100 ? "completed" : newProgress > 0 ? "in_progress" : "not_started";

    const { error } = await supabase
      .from("goals")
      .update({ progress: newProgress, status, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      toast.error("Error updating goal progress");
      console.error(error);
      return;
    }

    setGoals(goals.map((goal) =>
      goal.id === id ? { ...goal, progress: newProgress, status } : goal
    ));
    toast.success("Goal progress updated");
  };

  // Add new feedback
  const handleAddFeedback = async () => {
    if (!currentEmployee || !currentUserEmployeeId || !newFeedback.content.trim()) {
      toast.error("Please provide feedback content");
      setSubmittingFeedback(false);
      return;
    }

    setSubmittingFeedback(true);

    const { data, error } = await supabase
      .from("feedback")
      .insert({
        giver_id: currentUserEmployeeId,
        receiver_id: currentEmployee.id,
        content: newFeedback.content,
      })
      .select(`
        id,
        content,
        created_at,
        giver:employees!feedback_giver_id_fkey (first_name, last_name)
      `)
      .single() as { data: FeedbackResponse | null; error: any };

    if (error || !data) {
      toast.error("Error submitting feedback");
      console.error(error);
      setSubmittingFeedback(false);
      return;
    }

    setFeedback([{
      id: data.id,
      content: data.content,
      created_at: new Date(data.created_at).toLocaleDateString(),
      giver: {
        first_name: data.giver?.first_name ?? "Unknown",
        last_name: data.giver?.last_name ?? "User",
      },
    }, ...feedback]);
    setNewFeedback({ content: "" });
    setSubmittingFeedback(false);
    toast.success("Feedback submitted successfully!");
  };

  // Create new performance review
  const handleCreateReview = async () => {
    if (!currentEmployee || !currentUserEmployeeId || !newReview.review_period || newReview.overall_score < 0 || newReview.overall_score > 5) {
      toast.error("Please fill in all required fields and ensure score is between 0 and 5");
      return;
    }

    setSubmittingReview(true);

    const { data, error } = await supabase
      .from("performance_reviews")
      .insert({
        employee_id: currentEmployee.id,
        reviewer_id: currentUserEmployeeId,
        review_period: newReview.review_period,
        overall_score: newReview.overall_score,
        status: "draft",
        strengths: newReview.strengths,
        areas_for_improvement: newReview.areas_for_improvement,
        goals: newReview.goals,
        feedback: newReview.feedback,
      })
      .select(`
        id,
        employee_id,
        review_period,
        overall_score,
        status,
        strengths,
        areas_for_improvement,
        goals,
        feedback,
        created_at,
        updated_at,
        reviewer:employees!performance_reviews_reviewer_id_fkey (id, first_name, last_name, photo_url),
        employee:employees!performance_reviews_employee_id_fkey (
          id,
          first_name,
          last_name,
          positions!employees_position_id_fkey (title),
          departments!employees_department_id_fkey (name),
          branch_employees!inner (
            branches!branch_employees_branch_id_fkey (name)
          )
        )
      `)
      .single() as { data: PerformanceReviewResponse | null; error: any };

    if (error || !data) {
      toast.error("Error creating performance review");
      console.error(error);
      setSubmittingReview(false);
      return;
    }

    setPerformanceReviews([{
      id: data.id,
      employee_id: data.employee_id,
      employeeName: `${data.employee?.first_name ?? "Unknown"} ${data.employee?.last_name ?? "Unknown"}`,
      position: data.employee?.positions?.title ?? "N/A",
      department: data.employee?.departments?.name ?? "N/A",
      branch: data.employee?.branch_employees?.[0]?.branches?.name ?? "N/A",
      review_period: data.review_period,
      overall_score: data.overall_score,
      status: data.status as "draft" | "in_progress" | "completed",
      reviewer_id: data.reviewer?.id ?? "",
      reviewerName: `${data.reviewer?.first_name ?? "Unknown"} ${data.reviewer?.last_name ?? "Unknown"}`,
      last_updated: new Date(data.updated_at).toLocaleDateString(),
      avatar: data.reviewer?.photo_url ?? undefined,
      strengths: data.strengths ?? undefined,
      areas_for_improvement: data.areas_for_improvement ?? undefined,
      goals: data.goals ?? undefined,
      feedback: data.feedback ?? undefined,
    }, ...performanceReviews]);
    setNewReview({
      review_period: "",
      overall_score: 0,
      strengths: "",
      areas_for_improvement: "",
      goals: "",
      feedback: "",
    });
    setSubmittingReview(false);
    toast.success("Performance review created successfully");
  };

  // Export data
  const handleExportData = async () => {
    if (!currentEmployee) return;
    toast.info("Please visit report section to export data");
  };

  // Filtered data
  const filteredReviews = performanceReviews.filter(
    (review) =>
      (filters.reviewStatus === "all" || review.status === filters.reviewStatus) &&
      (filters.branch === "all" || review.branch === filters.branch) &&
      (filters.search === "" ||
        review.employeeName.toLowerCase().includes(filters.search.toLowerCase()) ||
        review.position.toLowerCase().includes(filters.search.toLowerCase()) ||
        review.department.toLowerCase().includes(filters.search.toLowerCase()) ||
        (review.branch && review.branch.toLowerCase().includes(filters.search.toLowerCase())))
  );
  const filteredGoals = goals.filter(
    (goal) => filters.goalStatus === "all" || goal.status === filters.goalStatus
  );
  const filteredSkills = skills.filter(
    (skill) => filters.skillCategory === "all" || skill.category === filters.skillCategory
  );
  const filteredEmployees = employees.filter(
    (emp) =>
      (filters.branch === "all" || (emp.branch && emp.branch.name === filters.branch)) &&
      (filters.search === "" ||
        `${emp.first_name} ${emp.last_name}`.toLowerCase().includes(filters.search.toLowerCase()) ||
        emp.position.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        emp.department.name.toLowerCase().includes(filters.search.toLowerCase()) ||
        (emp.branch && emp.branch.name.toLowerCase().includes(filters.search.toLowerCase())))
  );

  if (loading) {
    return (
      <AdminProtection>
        <div className="container mx-auto py-8">
          <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/10">
            <CardHeader>
              <CardTitle className="text-2xl bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
                Loading Performance Dashboard...
              </CardTitle>
              <CardDescription>Fetching employee data, please wait.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </AdminProtection>
    );
  }

  if (!currentEmployee) {
    return (
      <div className="container mx-auto py-8">
        <Card className="border-destructive/50 bg-gradient-to-br from-background to-destructive/5">
          <CardHeader>
            <CardTitle className="text-destructive">No Employee Available</CardTitle>
            <CardDescription>
              No employees were found in the system. Please ensure employee records exist in the database or contact an administrator.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => window.location.reload()} variant="outline">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-8 bg-gradient-to-br from-background via-background/95 to-muted/30 min-h-screen">
      {/* Employee Selection Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 p-6 rounded-lg bg-gradient-to-r from-primary/5 to-secondary/5 border border-border/50 gap-4">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg">
              {currentEmployee.first_name.charAt(0)}
            </span>
          </div>
          <div>
            <h2 className="text-xl font-semibold">Evaluation Reviews and Goal Assessment</h2>
            <p className="text-muted-foreground">Select an employee to assess their performance metrics</p>
          </div>
        </div>
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
          <Input
            placeholder="Search employees..."
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            className="bg-background/80 backdrop-blur"
          />
          <Select
            value={filters.branch}
            onValueChange={(value) => setFilters({ ...filters, branch: value })}
          >
            <SelectTrigger className="w-[200px] bg-background/80 backdrop-blur">
              <SelectValue placeholder="Filter by Branch" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.name}>
                  {branch.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={currentEmployee.id}
            onValueChange={handleEmployeeChange}
          >
            <SelectTrigger className="w-[300px] bg-background/80 backdrop-blur">
              <SelectValue placeholder="Select Employee" />
            </SelectTrigger>
            <SelectContent>
              {filteredEmployees.map((emp) => (
                <SelectItem key={emp.id} value={emp.id}>
                  {emp.first_name} {emp.last_name} - {emp.position.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Employee Profile Header */}
      <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/10 shadow-lg">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
            <Avatar className="h-24 w-24 ring-4 ring-primary/20">
              <AvatarImage src={currentEmployee.photo_url} />
              <AvatarFallback className="bg-gradient-to-br from-primary to-primary/70 text-primary-foreground text-xl">
                {currentEmployee.first_name.charAt(0)}{currentEmployee.last_name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
                {currentEmployee.first_name} {currentEmployee.last_name}
              </h1>
              <div className="flex flex-wrap gap-4 mt-3">
                <Badge variant="secondary" className="px-3 py-1">
                  {currentEmployee.position.title}
                </Badge>
                <Badge variant="outline" className="px-3 py-1">
                  {currentEmployee.department.name}
                </Badge>
                {currentEmployee.branch && (
                  <Badge variant="outline" className="px-3 py-1">
                    {currentEmployee.branch.name}
                  </Badge>
                )}
                <Badge variant="outline" className="px-3 py-1">
                  Since {new Date(currentEmployee.hire_date).toLocaleDateString()}
                </Badge>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleExportData} className="bg-background/80 backdrop-blur">
                <Download className="mr-2 h-4 w-4" /> Export Data
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Performance Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-border/50 bg-gradient-to-br from-background to-primary/5 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground/80">Current Rating</CardDescription>
            <CardTitle className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              {performanceReviews.length > 0
                ? performanceReviews[0].overall_score.toFixed(1)
                : "N/A"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-4 w-4 ${performanceReviews.length > 0 && star <= Math.floor(performanceReviews[0].overall_score)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-muted-foreground"
                    }`}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground mt-2">Latest review score</p>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-gradient-to-br from-background to-green-500/5 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground/80">Goals Completion</CardDescription>
            <CardTitle className="text-4xl font-bold bg-gradient-to-r from-green-600 to-green-500 bg-clip-text text-transparent">
              {goals.length > 0
                ? (
                  goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length
                ).toFixed(0) + "%"
                : "0%"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress
              value={goals.length > 0 ? goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length : 0}
              className="h-2"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-2">
              <span>
                {goals.filter((g) => g.status === "completed" || g.status === "exceeded").length} of {goals.length} goals
              </span>
              <span>{goals.length > 0 ? "On track" : "No goals set"}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-gradient-to-br from-background to-blue-500/5 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground/80">Skills Growth</CardDescription>
            <CardTitle className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-blue-500 bg-clip-text text-transparent">
              {skills.length > 0
                ? (
                  skills.reduce((sum, skill) => sum + skill.level, 0) / skills.length
                ).toFixed(1)
                : "N/A"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center text-green-500">
              <ChevronUp className="h-4 w-4" />
              <span className="ml-1 text-sm">{skills.length} skills assessed</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-gradient-to-br from-background to-purple-500/5 hover:shadow-lg transition-all duration-300">
          <CardHeader className="pb-3">
            <CardDescription className="text-muted-foreground/80">Feedback Received</CardDescription>
            <CardTitle className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-purple-500 bg-clip-text text-transparent">
              {feedback.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">Recent feedback items</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="skills">Skills Management</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5 shadow-lg">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="text-xl">Performance Reviews</CardTitle>
                      <CardDescription>History of formal performance evaluations</CardDescription>
                    </div>
                    <div className="flex gap-4">
                      <Select
                        value={filters.reviewStatus}
                        onValueChange={(value) => setFilters({ ...filters, reviewStatus: value })}
                      >
                        <SelectTrigger className="w-[180px] bg-background/80 backdrop-blur">
                          <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Reviews</SelectItem>
                          <SelectItem value="draft">Drafts</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={filters.branch}
                        onValueChange={(value) => setFilters({ ...filters, branch: value })}
                      >
                        <SelectTrigger className="w-[180px] bg-background/80 backdrop-blur">
                          <SelectValue placeholder="Filter by branch" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Branches</SelectItem>
                          {branches.map((branch) => (
                            <SelectItem key={branch.id} value={branch.name}>
                              {branch.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {filteredReviews.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      No performance reviews found for this employee.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Review Period</TableHead>
                          <TableHead>Rating</TableHead>
                          <TableHead>Reviewer</TableHead>
                          <TableHead>Branch</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Last Updated</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredReviews.map((review) => (
                          <TableRow key={review.id} className="hover:bg-muted/50">
                            <TableCell className="font-medium">{review.review_period}</TableCell>
                            <TableCell>
                              <div className="flex items-center">
                                <span className="font-medium mr-2">{review.overall_score.toFixed(1)}</span>
                                <div className="flex">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star
                                      key={star}
                                      className={`h-3 w-3 ${star <= Math.floor(review.overall_score)
                                          ? "fill-yellow-400 text-yellow-400"
                                          : star - 0.5 <= review.overall_score
                                            ? "fill-yellow-400/50 text-yellow-400/50"
                                            : "text-muted-foreground"
                                        }`}
                                    />
                                  ))}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Avatar className="h-6 w-6">
                                  <AvatarImage src={review.avatar} />
                                  <AvatarFallback className="text-xs">
                                    {review.reviewerName.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-sm">{review.reviewerName}</span>
                              </div>
                            </TableCell>
                            <TableCell>{review.branch ?? "N/A"}</TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  review.status === "completed"
                                    ? "default"
                                    : review.status === "in_progress"
                                      ? "secondary"
                                      : "outline"
                                }
                              >
                                {review.status.charAt(0).toUpperCase() + review.status.slice(1).replace("_", " ")}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">{review.last_updated}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </CardContent>

                <CardFooter className="border-t pt-6 bg-muted/20">
                  <div className="w-full space-y-4">
                    <h3 className="font-semibold text-lg">Create New Performance Review</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Review Period*</label>
                        <Input
                          value={newReview.review_period}
                          onChange={(e) => setNewReview({ ...newReview, review_period: e.target.value })}
                          placeholder="e.g., Q4 2025"
                          className="bg-background/80"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Overall Score (0-5)*</label>
                        <Input
                          type="number"
                          value={newReview.overall_score}
                          onChange={(e) => setNewReview({ ...newReview, overall_score: Number(e.target.value) })}
                          min="0"
                          max="5"
                          step="0.1"
                          className="bg-background/80"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Strengths</label>
                        <Textarea
                          value={newReview.strengths}
                          onChange={(e) => setNewReview({ ...newReview, strengths: e.target.value })}
                          placeholder="Employee's strengths"
                          className="bg-background/80"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Areas for Improvement</label>
                        <Textarea
                          value={newReview.areas_for_improvement}
                          onChange={(e) => setNewReview({ ...newReview, areas_for_improvement: e.target.value })}
                          placeholder="Areas to improve"
                          className="bg-background/80"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Goals</label>
                        <Textarea
                          value={newReview.goals}
                          onChange={(e) => setNewReview({ ...newReview, goals: e.target.value })}
                          placeholder="Future goals"
                          className="bg-background/80"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2 text-muted-foreground">Additional Feedback</label>
                        <Textarea
                          value={newReview.feedback}
                          onChange={(e) => setNewReview({ ...newReview, feedback: e.target.value })}
                          placeholder="Additional feedback"
                          className="bg-background/80"
                        />
                      </div>
                    </div>
                    <Button
                      onClick={handleCreateReview}
                      disabled={submittingReview}
                      className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                    >
                      {submittingReview ? "Creating..." : "Create Performance Review"}
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5 shadow-lg">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle className="text-lg">Skills Assessment</CardTitle>
                      <CardDescription>Current skill levels and targets</CardDescription>
                    </div>
                    <Select
                      value={filters.skillCategory}
                      onValueChange={(value) => setFilters({ ...filters, skillCategory: value })}
                    >
                      <SelectTrigger className="w-[140px] bg-background/80 backdrop-blur">
                        <SelectValue placeholder="Filter" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Skills</SelectItem>
                        {[...new Set(skills.map(s => s.category))].map(category => (
                          <SelectItem key={category} value={category}>{category}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {filteredSkills.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground">
                        No skills assessments found.
                      </div>
                    ) : (
                      filteredSkills.map((skill) => (
                        <div key={skill.id} className="space-y-3 p-4 rounded-lg bg-gradient-to-r from-background to-muted/10 border border-border/30">
                          <div className="flex justify-between">
                            <span className="font-medium">{skill.name}</span>
                            <span className="text-sm text-muted-foreground">
                              {skill.level.toFixed(1)} / {skill.target_level}
                            </span>
                          </div>
                          <Progress value={(skill.level / skill.target_level) * 100} className="h-2" />
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <Badge variant="outline" className="text-xs">
                              {skill.category}
                            </Badge>
                            {skill.level >= skill.target_level ? (
                              <span className="text-green-500 font-medium">Target achieved ✓</span>
                            ) : (
                              <span>Need {(skill.target_level - skill.level).toFixed(1)} to target</span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-center border-t pt-4 bg-muted/20">
                </CardFooter>
              </Card>

              <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-lg">Recent Feedback</CardTitle>
                  <CardDescription>Colleague and manager feedback</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {feedback.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground">
                        No feedback received yet.
                      </div>
                    ) : (
                      feedback.map((fb) => (
                        <div key={fb.id} className="border rounded-lg p-4 bg-gradient-to-r from-background to-muted/10 hover:shadow-sm transition-all duration-200">
                          <div className="flex items-center gap-2 mb-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs">
                                {fb.giver.first_name.charAt(0)}{fb.giver.last_name.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="font-medium text-sm">
                              {fb.giver.first_name} {fb.giver.last_name}
                            </div>
                          </div>
                          <div className="text-sm leading-relaxed">{fb.content}</div>
                          <div className="text-xs text-muted-foreground mt-3 flex justify-between">
                            <span>{fb.created_at}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-center border-t pt-4 bg-muted/20">
                </CardFooter>
              </Card>

              <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5 shadow-lg">
                <CardHeader>
                  <CardTitle className="text-lg">Development Plan</CardTitle>
                  <CardDescription>Learning and growth opportunities</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {trainingPrograms.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground">
                        No training programs assigned.
                      </div>
                    ) : (
                      trainingPrograms.map((program) => (
                        <div key={program.id} className="border rounded-lg p-4 bg-gradient-to-r from-background to-muted/10 hover:shadow-sm transition-all duration-200">
                          <h3 className="font-medium text-sm">{program.title}</h3>
                          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{program.description}</p>
                          <div className="flex gap-2 mt-3">
                            <Badge variant="secondary" className="text-xs">
                              {program.status.toUpperCase()}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {program.start_date} - {program.end_date}
                            </Badge>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-center border-t pt-4 bg-muted/20">
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="skills" className="space-y-6">
          <SkillsManagement
            employeeId={currentEmployee.id}
            employeeName={`${currentEmployee.first_name} ${currentEmployee.last_name}`}
            onSkillAdded={() => fetchEmployeeData(currentEmployee.id)}
          />
        </TabsContent>

        <TabsContent value="goals" className="space-y-6">
          <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5 shadow-lg">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-xl">Goals & Objectives</CardTitle>
                  <CardDescription>Current and past performance goals</CardDescription>
                </div>
                <Select
                  value={filters.goalStatus}
                  onValueChange={(value) => setFilters({ ...filters, goalStatus: value })}
                >
                  <SelectTrigger className="w-[180px] bg-background/80 backdrop-blur">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Goals</SelectItem>
                    <SelectItem value="not_started">Not Started</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="exceeded">Exceeded</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {filteredGoals.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No goals found for this employee.
                  </div>
                ) : (
                  filteredGoals.map((goal) => (
                    <div key={goal.id} className="border rounded-xl p-6 bg-gradient-to-r from-background to-muted/10 hover:shadow-md transition-all duration-300">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-semibold text-lg">{goal.title}</h3>
                          <p className="text-sm text-muted-foreground mt-1">{goal.description}</p>
                        </div>
                        <Badge
                          variant={
                            goal.status === "completed"
                              ? "default"
                              : goal.status === "exceeded"
                                ? "secondary"
                                : goal.status === "in_progress"
                                  ? "outline"
                                  : "destructive"
                          }
                          className="ml-4"
                        >
                          {goal.status.replace("_", " ").toUpperCase()}
                        </Badge>
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">Progress: {goal.progress}%</span>
                          <span className="text-muted-foreground">Due: {goal.due_date}</span>
                        </div>
                        <Progress value={goal.progress} className="h-3" />
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUpdateProgress(goal.id, Math.max(0, goal.progress - 10))}
                            className="text-xs"
                          >
                            -10%
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleUpdateProgress(goal.id, Math.min(100, goal.progress + 10))}
                            className="text-xs"
                          >
                            +10%
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-8 border-t pt-6 bg-muted/20 -mx-6 -mb-6 px-6 pb-6 rounded-b-lg">
                <h3 className="font-semibold text-lg mb-4">Add New Goal</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2 text-muted-foreground">Goal Title*</label>
                    <Input
                      value={newGoal.title}
                      onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                      placeholder="Enter goal title"
                      className="bg-background/80"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2 text-muted-foreground">Description</label>
                    <Textarea
                      value={newGoal.description}
                      onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
                      placeholder="Enter goal description"
                      className="bg-background/80"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2 text-muted-foreground">Due Date*</label>
                      <Input
                        type="date"
                        value={newGoal.dueDate}
                        onChange={(e) => setNewGoal({ ...newGoal, dueDate: e.target.value })}
                        className="bg-background/80"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2 text-muted-foreground">Target Progress (%)</label>
                      <Input
                        type="number"
                        value={newGoal.targetProgress}
                        onChange={(e) => setNewGoal({ ...newGoal, targetProgress: Number(e.target.value) })}
                        min="1"
                        max="100"
                        className="bg-background/80"
                      />
                    </div>
                  </div>
                  <Button
                    onClick={handleAddGoal}
                    className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                  >
                    Add Goal
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="feedback" className="space-y-6">
          <Card className="border-border/50 bg-gradient-to-br from-background to-secondary/5 shadow-lg">
            <CardHeader>
              <CardTitle className="text-xl">Provide Feedback</CardTitle>
              <CardDescription>Share constructive feedback for {currentEmployee.first_name} {currentEmployee.last_name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-muted-foreground">Your Feedback</label>
                <Textarea
                  value={newFeedback.content}
                  onChange={(e) => setNewFeedback({ ...newFeedback, content: e.target.value })}
                  placeholder="Share your constructive feedback here..."
                  className="min-h-[120px] bg-background/80"
                />
              </div>
              <div className="flex justify-between items-center pt-4 border-t">
                <div className="text-sm text-muted-foreground">
                  Your feedback will be attributed to you and visible to the employee.
                </div>
                <Button
                  onClick={handleAddFeedback}
                  disabled={submittingFeedback || !newFeedback.content.trim()}
                  className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                >
                  {submittingFeedback ? "Submitting..." : "Submit Feedback"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Index;