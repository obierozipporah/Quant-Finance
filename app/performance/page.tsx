"use client";

import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import { ChevronUp, Star, Download } from "lucide-react";
import { Input } from "@/components/ui/input";

// Initialize Supabase client
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

// Types based on schema
type PerformanceReview = {
  id: string;
  employee_id: string;
  employeeName: string;
  position: string;
  department: string;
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
  hire_date: string;
  photo_url?: string;
};

type Feedback = {
  id: string;
  content: string;
  is_anonymous: boolean;
  created_at: string;
  giver: {
    first_name: string;
    last_name: string;
  } | null;
};

type TrainingProgram = {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  status: string;
};

export default function PerformanceManagementPage() {
  // State management
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [performanceReviews, setPerformanceReviews] = useState<PerformanceReview[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [trainingPrograms, setTrainingPrograms] = useState<TrainingProgram[]>([]);
  const [newGoal, setNewGoal] = useState({ title: "", description: "", dueDate: "", targetProgress: 100 });
  const [newFeedback, setNewFeedback] = useState({ content: "", is_anonymous: false });
  const [newReview, setNewReview] = useState({
    review_period: "",
    overall_score: 0,
    strengths: "",
    areas_for_improvement: "",
    goals: "",
    feedback: "",
  });
  const [filters, setFilters] = useState({ reviewStatus: "all", goalStatus: "all", skillCategory: "all" });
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

      // Fetch all employees
      const { data: employeesData, error: employeesError } = await supabase
        .from("employees")
        .select("*");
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
          positions (title),
          departments!employees_department_id_fkey (name)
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
        skills (name, category)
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
        is_anonymous,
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
        is_anonymous: fb.is_anonymous,
        created_at: new Date(fb.created_at).toLocaleDateString(),
        giver: fb.is_anonymous ? null : {
          first_name: fb.giver?.first_name ?? "",
          last_name: fb.giver?.last_name ?? "",
        },
      })));
    }

    // Fetch training programs
    const { data: trainingData, error: trainingError } = await supabase
      .from("training_participants")
      .select(`
        training_programs (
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
      status: data.status,
    }, ...goals]);
    setNewGoal({ title: "", description: "", dueDate: "", targetProgress: 100 });
    toast.success("Goal added successfully");
  };

  // Update goal progress
  const handleUpdateProgress = async (id: string, newProgress: number) => {
    const status = newProgress >= 100 ? "completed" : newProgress > 0 ? "in_progress" : "not_started";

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
        is_anonymous: newFeedback.is_anonymous,
      })
      .select(`
        id,
        content,
        is_anonymous,
        created_at,
        giver:employees!feedback_giver_id_fkey (first_name, last_name)
      `)
      .single();

    if (error) {
      toast.error("Error submitting feedback");
      console.error(error);
      setSubmittingFeedback(false);
      return;
    }

    setFeedback([{
      id: data.id,
      content: data.content,
      is_anonymous: data.is_anonymous,
      created_at: new Date(data.created_at).toLocaleDateString(),
      giver: data.is_anonymous ? null : Array.isArray(data.giver) && data.giver.length > 0
        ? {
            first_name: data.giver[0]?.first_name ?? "",
            last_name: data.giver[0]?.last_name ?? "",
          }
        : {
            first_name: Array.isArray(data.giver) ? (data.giver[0] as { first_name?: string })?.first_name ?? "" : (data.giver as { first_name?: string })?.first_name ?? "",
            last_name: Array.isArray(data.giver) ? (data.giver[0] as { last_name?: string })?.last_name ?? "" : (data.giver as { last_name?: string })?.last_name ?? "",
          },
    }, ...feedback]);
    setNewFeedback({ content: "", is_anonymous: false });
    setSubmittingFeedback(false);
    toast.success("Feedback submitted!");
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
          positions (title),
          departments!employees_department_id_fkey (name)
        )
      `)
      .single();

    if (error) {
      toast.error("Error creating performance review");
      console.error(error);
      setSubmittingReview(false);
      return;
    }

    setPerformanceReviews([{
      id: data.id,
      employee_id: data.employee_id,
      employeeName: Array.isArray(data.employee)
        ? `${(data.employee[0] as { first_name?: string; last_name?: string })?.first_name ?? ""} ${(data.employee[0] as { first_name?: string; last_name?: string })?.last_name ?? ""}`
        : `${(data.employee as { first_name?: string; last_name?: string })?.first_name ?? ""} ${(data.employee as { first_name?: string; last_name?: string })?.last_name ?? ""}`,
      position: Array.isArray(data.employee) && data.employee[0]?.positions
        ? ((data.employee[0].positions[0] as { title?: string })?.title ?? "N/A")
        : ((data.employee as { positions?: { title?: string } })?.positions?.title ?? "N/A"),
      department: Array.isArray(data.employee) && data.employee[0]?.departments
        ? ((data.employee[0].departments[0] as { name?: string })?.name ?? "N/A")
        : ((data.employee as { departments?: { name?: string } })?.departments?.name ?? "N/A"),
      review_period: data.review_period,
      overall_score: data.overall_score,
      status: data.status,
      reviewer_id: Array.isArray(data.reviewer)
        ? (data.reviewer[0] as { id?: string })?.id ?? ""
        : (data.reviewer as { id?: string })?.id ?? "",
      reviewerName: Array.isArray(data.reviewer)
        ? `${(data.reviewer[0] as { first_name?: string; last_name?: string })?.first_name ?? ""} ${(data.reviewer[0] as { first_name?: string; last_name?: string })?.last_name ?? ""}`
        : `${(data.reviewer as { first_name?: string; last_name?: string })?.first_name ?? ""} ${(data.reviewer as { first_name?: string; last_name?: string })?.last_name ?? ""}`,
      last_updated: new Date(data.updated_at).toLocaleDateString(),
      avatar: Array.isArray(data.reviewer)
        ? (data.reviewer[0] as { photo_url?: string })?.photo_url
        : (data.reviewer as { photo_url?: string })?.photo_url,
      strengths: data.strengths,
      areas_for_improvement: data.areas_for_improvement,
      goals: data.goals,
      feedback: data.feedback,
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

  // Export data (placeholder implementation)
  const handleExportData = async () => {
    if (!currentEmployee) return;
    // Implement export logic (e.g., generate CSV or PDF)
    toast.info("Export functionality to be implemented");
  };

  // Request skills assessment (placeholder)
  const handleRequestSkillsAssessment = async () => {
    toast.info("Skills assessment request sent");
  };

  // Filtered data
  const filteredReviews = performanceReviews.filter(
    (review) => filters.reviewStatus === "all" || review.status === filters.reviewStatus
  );
  const filteredGoals = goals.filter(
    (goal) => filters.goalStatus === "all" || goal.status === filters.goalStatus
  );
  const filteredSkills = skills.filter(
    (skill) => filters.skillCategory === "all" || skill.category === filters.skillCategory
  );

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Loading...</CardTitle>
            <CardDescription>Loading employee data, please wait.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!currentEmployee) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>No Employee Available</CardTitle>
            <CardDescription>
              No employees were found in the system. Please ensure employee records exist in the database or contact an administrator.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => window.location.reload()}>
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      {/* Employee Selection */}
      <div className="flex justify-between items-center mb-6">
        <Select
          value={currentEmployee.id}
          onValueChange={handleEmployeeChange}
        >
          <SelectTrigger className="w-[300px]">
            <SelectValue placeholder="Select Employee" />
          </SelectTrigger>
          <SelectContent>
            {employees.map((emp) => (
              <SelectItem key={emp.id} value={emp.id}>
                {emp.first_name} {emp.last_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Employee Profile Header */}
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
        <Avatar className="h-20 w-20">
          <AvatarImage src={currentEmployee.photo_url} />
          <AvatarFallback>{currentEmployee.first_name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{currentEmployee.first_name} {currentEmployee.last_name}</h1>
          <div className="flex flex-wrap gap-4 mt-2 text-sm text-muted-foreground">
            <div>{currentEmployee.position.title}</div>
            <div>{currentEmployee.department.name}</div>
            <div>Employee since {new Date(currentEmployee.hire_date).toLocaleDateString()}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportData}>
            <Download className="mr-2 h-4 w-4" /> Export Data
          </Button>
        </div>
      </div>

      {/* Performance Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Current Rating</CardDescription>
            <CardTitle className="text-4xl">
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
                  className={`h-4 w-4 ${
                    performanceReviews.length > 0 && star <= Math.floor(performanceReviews[0].overall_score)
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-muted-foreground"
                  }`}
                />
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Goals Completion</CardDescription>
            <CardTitle className="text-4xl">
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
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Skills Growth</CardDescription>
            <CardTitle className="text-4xl">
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
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Peer Feedback</CardDescription>
            <CardTitle className="text-4xl">{feedback.length}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">{feedback.length} recent feedback items</div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Performance Reviews Section */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Performance Reviews</CardTitle>
                  <CardDescription>History of formal performance evaluations</CardDescription>
                </div>
                <Select
                  value={filters.reviewStatus}
                  onValueChange={(value) => setFilters({ ...filters, reviewStatus: value })}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Reviews</SelectItem>
                    <SelectItem value="draft">Drafts</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Review Period</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Reviewer</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredReviews.map((review) => (
                    <TableRow key={review.id}>
                      <TableCell className="font-medium">{review.review_period}</TableCell>
                      <TableCell>
                        <div className="flex items-center">
                          <span className="font-medium mr-2">{review.overall_score.toFixed(1)}</span>
                          <div className="flex">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3 w-3 ${
                                  star <= Math.floor(review.overall_score)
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
                            <AvatarFallback>{review.reviewerName.charAt(0)}</AvatarFallback>
                          </Avatar>
                          {review.reviewerName}
                        </div>
                      </TableCell>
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
                      <TableCell>{review.last_updated}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
            {/* Create New Review Form */}
            <CardFooter className="border-t pt-4">
              <div className="w-full space-y-4">
                <h3 className="font-medium">Create New Performance Review</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Review Period*</label>
                    <Input
                      value={newReview.review_period}
                      onChange={(e) => setNewReview({ ...newReview, review_period: e.target.value })}
                      placeholder="e.g., Q4 2025"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Overall Score (0-5)*</label>
                    <Input
                      type="number"
                      value={newReview.overall_score}
                      onChange={(e) => setNewReview({ ...newReview, overall_score: Number(e.target.value) })}
                      min="0"
                      max="5"
                      step="0.1"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Strengths</label>
                  <Textarea
                    value={newReview.strengths}
                    onChange={(e) => setNewReview({ ...newReview, strengths: e.target.value })}
                    placeholder="Employee's strengths"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Areas for Improvement</label>
                  <Textarea
                    value={newReview.areas_for_improvement}
                    onChange={(e) => setNewReview({ ...newReview, areas_for_improvement: e.target.value })}
                    placeholder="Areas to improve"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Goals</label>
                  <Textarea
                    value={newReview.goals}
                    onChange={(e) => setNewReview({ ...newReview, goals: e.target.value })}
                    placeholder="Future goals"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Feedback</label>
                  <Textarea
                    value={newReview.feedback}
                    onChange={(e) => setNewReview({ ...newReview, feedback: e.target.value })}
                    placeholder="Additional feedback"
                  />
                </div>
                <Button
                  onClick={handleCreateReview}
                  disabled={submittingReview}
                >
                  {submittingReview ? "Creating..." : "Create Review"}
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* Goals Section */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Goals & Objectives</CardTitle>
                  <CardDescription>Current and past performance goals</CardDescription>
                </div>
                <Select
                  value={filters.goalStatus}
                  onValueChange={(value) => setFilters({ ...filters, goalStatus: value })}
                >
                  <SelectTrigger className="w-[180px]">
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
                {filteredGoals.map((goal) => (
                  <div key={goal.id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium">{goal.title}</h3>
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
                      >
                        {goal.status.replace("_", " ").toUpperCase()}
                      </Badge>
                    </div>
                    <div className="mt-4">
                      <div className="flex justify-between text-sm mb-1">
                        <span>Progress: {goal.progress}%</span>
                        <span>Due: {goal.due_date}</span>
                      </div>
                      <Progress value={goal.progress} className="h-2" />
                      <div className="flex justify-end mt-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateProgress(goal.id, Math.max(0, goal.progress - 10))}
                        >
                          -10%
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateProgress(goal.id, Math.min(100, goal.progress + 10))}
                        >
                          +10%
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Add Goal Form */}
              <div className="mt-8 border-t pt-6">
                <h3 className="font-medium mb-4">Add New Goal</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">Title*</label>
                    <Input
                      value={newGoal.title}
                      onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                      placeholder="Enter goal title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Description</label>
                    <Textarea
                      value={newGoal.description}
                      onChange={(e) => setNewGoal({ ...newGoal, description: e.target.value })}
                      placeholder="Enter goal description"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Due Date*</label>
                      <Input
                        type="date"
                        value={newGoal.dueDate}
                        onChange={(e) => setNewGoal({ ...newGoal, dueDate: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Target Progress (%)</label>
                      <Input
                        type="number"
                        value={newGoal.targetProgress}
                        onChange={(e) => setNewGoal({ ...newGoal, targetProgress: Number(e.target.value) })}
                        min="1"
                        max="100"
                      />
                    </div>
                  </div>
                  <Button onClick={handleAddGoal}>Add Goal</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Skills & Development Section */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Skills Assessment</CardTitle>
                  <CardDescription>Current skill levels and targets</CardDescription>
                </div>
                <Select
                  value={filters.skillCategory}
                  onValueChange={(value) => setFilters({ ...filters, skillCategory: value })}
                >
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by category" />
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
                {filteredSkills.map((skill) => (
                  <div key={skill.id} className="space-y-2">
                    <div className="flex justify-between">
                      <span className="font-medium">{skill.name}</span>
                      <span className="text-sm text-muted-foreground">
                        {skill.level.toFixed(1)} / {skill.target_level}
                      </span>
                    </div>
                    <Progress value={(skill.level / skill.target_level) * 100} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{skill.category}</span>
                      {skill.level >= skill.target_level ? (
                        <span className="text-green-500">Target achieved</span>
                      ) : (
                        <span>Need {(skill.target_level - skill.level).toFixed(1)} to target</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className="flex justify-center border-t pt-4">
              <Button variant="outline" onClick={handleRequestSkillsAssessment}>
                Request Skills Assessment
              </Button>
            </CardFooter>
          </Card>

          {/* Feedback Section */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Feedback</CardTitle>
              <CardDescription>Peer and manager feedback</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {feedback.length === 0 && <div>No feedback found.</div>}
                {feedback.map((fb) => (
                  <div key={fb.id} className="border rounded-lg p-4">
                    <div className="font-medium">
                      {fb.is_anonymous ? "Anonymous" : `${fb.giver?.first_name} ${fb.giver?.last_name}`}
                    </div>
                    <div className="mt-2 text-sm">{fb.content}</div>
                    <div className="text-xs text-muted-foreground mt-2">
                      {fb.created_at}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
            <CardFooter className="flex justify-center border-t pt-4">
              <Button variant="outline">View All Feedback</Button>
            </CardFooter>
          </Card>

          {/* Development Plan */}
          <Card>
            <CardHeader>
              <CardTitle>Development Plan</CardTitle>
              <CardDescription>Recommended learning and growth opportunities</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {trainingPrograms.map((program) => (
                  <div key={program.id} className="border rounded-lg p-4">
                    <h3 className="font-medium">{program.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{program.description}</p>
                    <div className="flex gap-2 mt-3">
                      <Badge variant="secondary" className="text-xs">
                        {program.status.toUpperCase()}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {program.start_date} - {program.end_date}
                      </Badge>
                    </div>
                  </div>
                ))}
                {trainingPrograms.length === 0 && <div>No training programs assigned.</div>}
              </div>
            </CardContent>
            <CardFooter className="flex justify-center border-t pt-4">
              <Button variant="outline">View Full Development Plan</Button>
            </CardFooter>
          </Card>
        </div>
      </div>

      {/* Add Feedback Section */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Add Feedback</CardTitle>
          <CardDescription>Share feedback for this employee</CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            value={newFeedback.content}
            onChange={(e) => setNewFeedback({ ...newFeedback, content: e.target.value })}
            placeholder="Write your feedback here..."
            className="mb-2"
          />
          <label className="flex items-center mb-2">
            <input
              type="checkbox"
              checked={newFeedback.is_anonymous}
              onChange={(e) => setNewFeedback({ ...newFeedback, is_anonymous: e.target.checked })}
              className="mr-2"
            />
            Submit anonymously
          </label>
          <Button
            onClick={handleAddFeedback}
            disabled={submittingFeedback || !newFeedback.content.trim()}
          >
            {submittingFeedback ? "Submitting..." : "Submit Feedback"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}