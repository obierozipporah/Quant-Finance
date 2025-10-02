"use client";
import AdminProtection from '@/prot/prot';
import { useState, useEffect } from "react";
import { createClient } from '@supabase/supabase-js';
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Plus, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { z } from "zod";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";

// Simple cn utility for className concatenation
function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

// Initialize Supabase client with recruitment schema
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    db: { schema: 'recruitment' }
  }
);

// Define types based on your Supabase schema
type JobPost = {
  id: string;
  title: string;
  description: string;
  requirements: string;
  department: string;
  location: string;
  employment_type: string;
  status: string;
  salary_min: number | null;
  salary_max: number | null;
  application_deadline: string | null;
  created_at: string;
};

type JobPostFormData = {
  title: string;
  description: string;
  requirements: string;
  department: string;
  location: string;
  employment_type: "Full-time" | "Part-time" | "Contract" | "Internship";
  salary_min: string;
  salary_max: string;
  application_deadline: Date;
};

type ApplicationFormData = {
  applicant_name: string;
  email: string;
  phone: string;
  cover_letter: string;
  id_number: string;
  date_of_birth: Date;
  nationality: string;
  years_experience?: number;
  current_position?: string;
  expected_salary?: string;
  source: "Website" | "LinkedIn" | "Referral" | "Job Board" | "Other";
};

// Form validation schemas
const jobPostSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters"),
  description: z.string().min(50, "Description must be at least 50 characters"),
  requirements: z.string().min(20, "Requirements must be at least 20 characters"),
  department: z.string().min(2, "Department must be at least 2 characters"),
  location: z.string().min(2, "Location must be at least 2 characters"),
  employment_type: z.enum(["Full-time", "Part-time", "Contract", "Internship"]),
  salary_min: z.string().min(1, "Salary min is required"),
  salary_max: z.string().min(1, "Salary max is required"),
  application_deadline: z.date(),
});

const applicationSchema = z.object({
  applicant_name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  cover_letter: z.string().min(50, "Cover letter must be at least 50 characters"),
  id_number: z.string().min(5, "ID number must be at least 5 characters"),
  date_of_birth: z.date().refine(date => {
    const today = new Date();
    const minDate = new Date();
    minDate.setFullYear(today.getFullYear() - 100);
    return date <= today && date >= minDate;
  }, "Invalid date of birth"),
  nationality: z.string().min(2, "Nationality is required"),
  years_experience: z.number().int().min(0).optional(),
  current_position: z.string().optional(),
  expected_salary: z.string().optional(),
  source: z.enum(["Website", "LinkedIn", "Referral", "Job Board", "Other"]),
});

export default function JobsPage() {
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<JobPost | null>(null);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [showJobPostForm, setShowJobPostForm] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  // For delete prompt
  const [showDeletePrompt, setShowDeletePrompt] = useState<string | null>(null);

  // Application form
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors: applicationErrors },
  } = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      source: "Website",
    },
  });

  // Job post form
  const {
    register: registerJobPost,
    handleSubmit: handleJobPostSubmit,
    reset: resetJobPost,
    setValue: setJobPostValue,
    control: jobPostControl,
    formState: { errors: jobPostErrors },
  } = useForm<JobPostFormData>({
    resolver: zodResolver(jobPostSchema),
    defaultValues: {
      employment_type: "Full-time",
    },
  });

  // Fetch job listings from recruitment schema
  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("job_posts")
        .select("*")
        .eq("status", "Active")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setJobs(data || []);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      toast.error("Failed to load job listings");
    } finally {
      setLoading(false);
    }
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Validate file type (PDF or DOC/DOCX)
      if (
        file.type === "application/pdf" ||
        file.type === "application/msword" ||
        file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      ) {
        setResumeFile(file);
      } else {
        toast.error("Please upload a PDF or Word document");
      }
    }
  };

  // Delete job position
  const handleDeleteJob = async (jobId: string) => {
    setUploading(true);
    try {
      const { error } = await supabase
        .from("job_posts")
        .delete()
        .eq("id", jobId);

      if (error) throw error;

      setJobs(jobs.filter(job => job.id !== jobId));
      toast.success("Job position deleted successfully");
    } catch {
      toast.error("Failed to delete job position");
    } finally {
      setUploading(false);
      setShowDeletePrompt(null);
    }
  };

  // Submit application
  const onSubmit = async (data: ApplicationFormData) => {
    if (!selectedJob || !resumeFile) {
      toast.error("Please select a job and upload your resume");
      return;
    }

    setUploading(true);
    const toastId = toast.loading("Submitting your application...");

    try {
      // Upload resume to Supabase Storage
      const fileExt = resumeFile.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const filePath = `resumes/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, resumeFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("resumes")
        .getPublicUrl(filePath);

      // Insert application into recruitment schema
      const { error: insertError } = await supabase
        .from("applications")
        .insert({
          job_id: selectedJob.id,
          applicant_name: data.applicant_name,
          email: data.email,
          phone: data.phone,
          resume_url: urlData.publicUrl,
          cover_letter: data.cover_letter,
          id_number: data.id_number,
          date_of_birth: data.date_of_birth.toISOString(),
          nationality: data.nationality,
          years_experience: data.years_experience || null,
          current_position: data.current_position || null,
          expected_salary: data.expected_salary ? parseFloat(data.expected_salary.replace(/[$,]/g, '')) : null,
          source: data.source,
          status: "applied",
        });

      if (insertError) throw insertError;

      // Success
      toast.success("Your application has been received successfully!", {
        id: toastId,
      });
      reset();
      setResumeFile(null);
      setSelectedJob(null);
      setShowApplicationForm(false);
    } catch (error) {
      console.error("Error submitting application:", error);
      toast.error("Failed to submit application. Please try again.", {
        id: toastId,
      });
    } finally {
      setUploading(false);
    }
  };

  // Submit job post
  const onSubmitJobPost = async (data: JobPostFormData) => {
    setUploading(true);
    const toastId = toast.loading("Creating job post...");

    try {
      // Get current user (assuming you have auth set up)
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) throw new Error("User not authenticated");

      // Insert job post into recruitment schema
      const { error: insertError } = await supabase
        .from("job_posts")
        .insert({
          title: data.title,
          description: data.description,
          requirements: data.requirements,
          department: data.department,
          location: data.location,
          employment_type: data.employment_type,
          salary_min: parseFloat(data.salary_min),
          salary_max: parseFloat(data.salary_max),
          application_deadline: data.application_deadline.toISOString(),
          posted_by: user.id,
          status: "Active",
        });

      if (insertError) throw insertError;

      // Success
      toast.success("Job post created successfully!", {
        id: toastId,
      });
      resetJobPost();
      setShowJobPostForm(false);
      // Refresh jobs list
      const { data: newJobs } = await supabase
        .from("job_posts")
        .select("*")
        .eq("status", "Active")
        .order("created_at", { ascending: false });
      setJobs(newJobs || []);
    } catch (error) {
      console.error("Error creating job post:", error);
      toast.error("Failed to create job post. Please try again.", {
        id: toastId,
      });
    } finally {
      setUploading(false);
    }
  };

  // Format salary range
  const formatSalary = (min: number | null, max: number | null) => {
    if (!min && !max) return "Salary not specified";
    if (min && !max) return `From Ksh ${min.toLocaleString()}`;
    if (!min && max) return `Up to Ksh${max.toLocaleString()}`;
    return `Ksh ${min?.toLocaleString()} - Ksh ${max?.toLocaleString()}`;
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold mb-2">Current Job Openings</h1>
          <p className="text-muted-foreground">
            Browse our available positions and apply today
          </p>
        </div>
        <Button onClick={() => setShowJobPostForm(true)}>
          <Plus className="mr-2 h-4 w-4" /> Post New Job
        </Button>
      </div>

      {/* Job Post Form */}
      {showJobPostForm && (
        <AdminProtection>
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Create New Job Post</CardTitle>
              <CardDescription>
                Fill out the form to post a new job opening
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleJobPostSubmit(onSubmitJobPost)}>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Job Title *</Label>
                    <Input
                      id="title"
                      {...registerJobPost("title")}
                      placeholder="manager"
                    />
                    {jobPostErrors.title && (
                      <p className="text-sm text-red-500 mt-1">
                        {jobPostErrors.title.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="department">Department *</Label>
                    <Input
                      id="department"
                      {...registerJobPost("department")}
                      placeholder="Engineering"
                    />
                    {jobPostErrors.department && (
                      <p className="text-sm text-red-500 mt-1">
                        {jobPostErrors.department.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="location">Location *</Label>
                    <Input
                      id="location"
                      {...registerJobPost("location")}
                      placeholder="Remote"
                    />
                    {jobPostErrors.location && (
                      <p className="text-sm text-red-500 mt-1">
                        {jobPostErrors.location.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="employment_type">Employment Type *</Label>
                    <Select
                      {...registerJobPost("employment_type")}
                      onValueChange={(value) => setJobPostValue("employment_type", value as any)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Full-time">Full-time</SelectItem>
                        <SelectItem value="Part-time">Part-time</SelectItem>
                        <SelectItem value="Contract">Contract</SelectItem>
                        <SelectItem value="Internship">Internship</SelectItem>
                      </SelectContent>
                    </Select>
                    {jobPostErrors.employment_type && (
                      <p className="text-sm text-red-500 mt-1">
                        {jobPostErrors.employment_type.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="salary_min">Salary Min *</Label>
                    <Input
                      id="salary_min"
                      type="number"
                      {...registerJobPost("salary_min")}
                      placeholder="50000"
                    />
                    {jobPostErrors.salary_min && (
                      <p className="text-sm text-red-500 mt-1">
                        {jobPostErrors.salary_min.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="salary_max">Salary Max *</Label>
                    <Input
                      id="salary_max"
                      type="number"
                      {...registerJobPost("salary_max")}
                      placeholder="80000"
                    />
                    {jobPostErrors.salary_max && (
                      <p className="text-sm text-red-500 mt-1">
                        {jobPostErrors.salary_max.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="application_deadline">Application Deadline *</Label>
                    <Controller
                      name="application_deadline"
                      control={jobPostControl}
                      render={({ field }) => (
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      )}
                    />
                    {jobPostErrors.application_deadline && (
                      <p className="text-sm text-red-500 mt-1">
                        {jobPostErrors.application_deadline.message}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="description">Job Description *</Label>
                  <Textarea
                    id="description"
                    {...registerJobPost("description")}
                    placeholder="Detailed description of the job..."
                    rows={5}
                  />
                  {jobPostErrors.description && (
                    <p className="text-sm text-red-500 mt-1">
                      {jobPostErrors.description.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="requirements">Requirements *</Label>
                  <Textarea
                    id="requirements"
                    {...registerJobPost("requirements")}
                    placeholder="Required skills and qualifications..."
                    rows={5}
                  />
                  {jobPostErrors.requirements && (
                    <p className="text-sm text-red-500 mt-1">
                      {jobPostErrors.requirements.message}
                    </p>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowJobPostForm(false);
                    resetJobPost();
                  }}
                  disabled={uploading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={uploading}>
                  {uploading ? "Posting..." : "Post Job"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </AdminProtection>
      )}

      {/* Job Listings */}
      {loading ? (
        <div className="grid gap-6">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <AdminProtection>
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">
                There are currently no open positions. Please check back later.
              </p>
            </CardContent>
          </Card>
        </AdminProtection>
      ) : (
        <div className="grid gap-6">
          {!showApplicationForm ? (
            jobs.map((job) => {
              const isExpanded = expandedJobId === job.id;
              return (
                <AdminProtection key={job.id}>
                  <Card
                    key={job.id}
                    className="hover:shadow-md transition-shadow cursor-pointer relative"
                  >
                    <CardHeader
                      onClick={() =>
                        setExpandedJobId(isExpanded ? null : job.id)
                      }
                      className="flex justify-between items-start cursor-pointer"
                    >
                      <div>
                        <CardTitle>{job.title}</CardTitle>
                        <CardDescription className="mt-1">
                          {job.department} • {job.location} • {job.employment_type}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{job.department}</Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={isExpanded ? "Collapse" : "Expand"}
                          tabIndex={-1}
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            setExpandedJobId(isExpanded ? null : job.id);
                          }}
                        >
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5" />
                          ) : (
                            <ChevronDown className="h-5 w-5" />
                          )}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent
                      onClick={() => {
                        setSelectedJob(job);
                        setShowApplicationForm(true);
                      }}
                      className="cursor-pointer"
                    >
                      <p className="line-clamp-2 text-muted-foreground">
                        {job.description}
                      </p>
                      <div className="mt-4 flex items-center justify-between">
                        <span className="text-sm font-medium">
                          {formatSalary(job.salary_min, job.salary_max)}
                        </span>
                        {job.application_deadline && (
                          <span className="text-sm text-muted-foreground">
                            Apply by: {new Date(job.application_deadline).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      {isExpanded && (
                        <div className="mt-4">
                          <h4 className="font-semibold mb-1">Requirements</h4>
                          <p className="text-sm text-muted-foreground whitespace-pre-line">
                            {job.requirements}
                          </p>
                        </div>
                      )}
                    </CardContent>
                    {/* Trash icon positioned bottom right */}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute bottom-3 right-43 text-destructive hover:text-destructive"
                      onClick={e => {
                        e.stopPropagation();
                        setShowDeletePrompt(job.id);
                      }}
                      disabled={uploading}
                    >
                      <Trash2 className="h-5 w-5" />
                    </Button>
                    {/* Delete confirmation prompt */}
                    {showDeletePrompt === job.id && (
                      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                        <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm w-full">
                          <h2 className="text-lg font-bold mb-2 text-red-600">Harmful Operation</h2>
                          <p className="mb-4 text-gray-700">
                            Do you really want to delete this job position? <br />
                            <span className="font-semibold">This action can't be reversed.</span>
                          </p>
                          <div className="flex justify-end gap-2">
                            <Button
                              style={{ backgroundColor: 'green', color: 'white' }}
                              variant="outline"
                              onClick={() => setShowDeletePrompt(null)}
                              disabled={uploading}
                            >
                              No
                            </Button>
                            <Button
                              variant="destructive"
                              onClick={() => handleDeleteJob(job.id)}
                              disabled={uploading}
                            >
                              Yes, Delete
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </Card>
                </AdminProtection>
              );
            })
          ) : (
            <AdminProtection>
              <Card>
                <CardHeader>
                  <CardTitle>Apply for {selectedJob?.title}</CardTitle>
                  <CardDescription>
                    {selectedJob?.department} • {selectedJob?.location}
                  </CardDescription>
                </CardHeader>
                <form onSubmit={handleSubmit(onSubmit)}>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="text-lg font-medium mb-4">Personal Information</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="applicant_name">Full Name *</Label>
                          <Input
                            id="applicant_name"
                            {...register("applicant_name")}
                            placeholder="Your full name"
                          />
                          {applicationErrors.applicant_name && (
                            <p className="text-sm text-red-500 mt-1">
                              {applicationErrors.applicant_name.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="email">Email *</Label>
                          <Input
                            id="email"
                            type="email"
                            {...register("email")}
                            placeholder="you@gmail.com"
                          />
                          {applicationErrors.email && (
                            <p className="text-sm text-red-500 mt-1">
                              {applicationErrors.email.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="phone">Phone *</Label>
                          <Input
                            id="phone"
                            {...register("phone")}
                            placeholder="+(254)-7xxxxxxxx"
                          />
                          {applicationErrors.phone && (
                            <p className="text-sm text-red-500 mt-1">
                              {applicationErrors.phone.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="id_number">ID Number *</Label>
                          <Input
                            id="id_number"
                            {...register("id_number")}
                            placeholder="National ID/Passport Number"
                          />
                          {applicationErrors.id_number && (
                            <p className="text-sm text-red-500 mt-1">
                              {applicationErrors.id_number.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="date_of_birth">Date of Birth *</Label>
                          <Controller
                            name="date_of_birth"
                            control={control}
                            render={({ field }) => (
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant={"outline"}
                                    className={cn(
                                      "w-full justify-start text-left font-normal",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? (
                                      format(field.value, "PPP")
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                  <Calendar
                                    mode="single"
                                    selected={field.value}
                                    onSelect={field.onChange}
                                    initialFocus
                                    fromYear={1900}
                                    toYear={new Date().getFullYear()}
                                    captionLayout="dropdown"
                                  />
                                </PopoverContent>
                              </Popover>
                            )}
                          />
                          {applicationErrors.date_of_birth && (
                            <p className="text-sm text-red-500 mt-1">
                              {applicationErrors.date_of_birth.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="nationality">Nationality *</Label>
                          <Input
                            id="nationality"
                            {...register("nationality")}
                            placeholder="Your nationality"
                          />
                          {applicationErrors.nationality && (
                            <p className="text-sm text-red-500 mt-1">
                              {applicationErrors.nationality.message}
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="years_experience">Years of Experience</Label>
                          <Input
                            id="years_experience"
                            type="number"
                            {...register("years_experience", {
                              valueAsNumber: true,
                            })}
                            placeholder="5"
                          />
                        </div>
                        <div>
                          <Label htmlFor="current_position">Current Position</Label>
                          <Input
                            id="current_position"
                            {...register("current_position")}
                            placeholder="your job position"
                          />
                        </div>
                        <div>
                          <Label htmlFor="expected_salary">Expected Salary</Label>
                          <Input
                            id="expected_salary"
                            {...register("expected_salary")}
                            placeholder=""
                          />
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h3 className="text-lg font-medium mb-4">Application Materials</h3>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="resume">Resume *</Label>
                          <Input
                            id="resume"
                            type="file"
                            accept=".pdf,.doc,.docx"
                            onChange={handleFileChange}
                            className="cursor-pointer"
                          />
                          {!resumeFile && (
                            <p className="text-sm text-red-500 mt-1">
                              Please upload your resume or CV (PDF or Word document).
                            </p>
                          )}
                          {resumeFile && (
                            <p className="text-sm text-green-600 mt-1">
                              {resumeFile.name} selected
                            </p>
                          )}
                        </div>
                        <div>
                          <Label htmlFor="cover_letter">Cover Letter *</Label>
                          <Textarea
                            id="cover_letter"
                            {...register("cover_letter")}
                            placeholder="Explain why you're a good fit for this position (words should be greater than 50)..."
                            rows={5}
                          />
                          {applicationErrors.cover_letter && (
                            <p className="text-sm text-red-500 mt-1">
                              {applicationErrors.cover_letter.message}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h3 className="text-lg font-medium mb-4">Additional Information</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="source">How did you hear about us? *</Label>
                          <Select
                            {...register("source")}
                            onValueChange={(value) => setValue("source", value as ApplicationFormData["source"])}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select source" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Website">Company Website</SelectItem>
                              <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                              <SelectItem value="Referral">Employee Referral</SelectItem>
                              <SelectItem value="Job Board">Job Board</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="flex justify-between">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setShowApplicationForm(false);
                        setSelectedJob(null);
                        setResumeFile(null);
                        reset();
                      }}
                      disabled={uploading}
                    >
                      Back to Jobs
                    </Button>
                    <Button type="submit" disabled={!resumeFile || uploading}>
                      {uploading ? "Submitting..." : "Submit Application"}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
            </AdminProtection>
          )}
        </div>
      )}
    </div>
  );
}