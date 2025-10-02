"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Calendar } from "@/components/ui/calendar";
import {
  CalendarIcon,
  MoreHorizontal,
  FileText,
  Download,
  Eye,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import AdminProtection from "@/prot/prot";

type Application = {
  id: string;
  job_id: string;
  job_title: string;
  applicant_name: string;
  email: string;
  phone: string;
  resume_url: string;
  cover_letter: string;
  status: string;
  screening_score: number | null;
  screening_notes: string | null;
  submitted_at: string;
};

type InterviewSchedule = {
  id: string;
  interview_datetime: Date;
  method: string;
  interviewer_name: string;
  interviewer_email: string;
  notes: string;
  feedback: string | null;
  recommendation: string | null;
  status: string;
  meeting_link: string | null;
  location: string | null;
  duration_minutes: number;
};

type EmailTemplate = {
  id: string;
  template_type: string;
  subject_line: string;
  email_body: string;
  variables: string[];
};

export default function ApplicationTracking() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApplication, setSelectedApplication] =
    useState<Application | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [interviewDate, setInterviewDate] = useState<Date | undefined>(
    new Date()
  );
  const [interviewTime, setInterviewTime] = useState("10:00");
  const [interviewDetails, setInterviewDetails] = useState<InterviewSchedule>({
    id: "",
    interview_datetime: new Date(),
    method: "Zoom",
    interviewer_name: "",
    interviewer_email: "",
    notes: "",
    feedback: null,
    recommendation: null,
    status: "scheduled",
    meeting_link: null,
    location: null,
    duration_minutes: 60,
  });
  const [screeningData, setScreeningData] = useState({
    status: "applied",
    score: 0,
    notes: "",
  });
  const [filter, setFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);

  // Fetch applications with job details
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch email templates first
        const { data: templates, error: templateError } = await supabase
          .schema("recruitment")
          .from("email_templates")
          .select("*")
          .eq("is_active", true);

        if (templateError) throw templateError;
        setEmailTemplates(templates || []);

        // Then fetch applications
        let query = supabase
          .schema("recruitment")
          .from("applications_with_job_details")
          .select("*")
          .order("submitted_at", { ascending: false });

        if (filter !== "all") {
          query = query.eq("status", filter);
        }

        if (searchTerm) {
          query = query.or(
            `applicant_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,job_title.ilike.%${searchTerm}%`
          );
        }

        const { data: applications, error: applicationError } = await query;

        if (applicationError) throw applicationError;

        setApplications(applications || []);
      } catch (error) {
        console.error("Error fetching data:", error);
        toast.error("Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Set up realtime subscription for applications
    const channel = supabase
      .channel("applications_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "recruitment",
          table: "applications",
        },
        () => fetchData()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter, searchTerm]);

  // Handle application selection
  const handleSelectApplication = async (application: Application) => {
    setSelectedApplication(application);
    setScreeningData({
      status: application.status,
      score: application.screening_score || 0,
      notes: application.screening_notes || "",
    });

    // Fetch interview details if they exist
    if (["interview_scheduled", "interviewed"].includes(application.status)) {
      await fetchInterviewDetails(application.id);
    }

    setIsDialogOpen(true);
  };

  // Fetch interview details
  const fetchInterviewDetails = async (applicationId: string) => {
    try {
      const { data } = await supabase
        .schema("recruitment")
        .from("interview_schedules")
        .select("*")
        .eq("application_id", applicationId)
        .order("interview_datetime", { ascending: false })
        .limit(1)
        .single();

      if (data) {
        setInterviewDetails({
          id: data.id,
          interview_datetime: new Date(data.interview_datetime),
          method: data.method,
          interviewer_name: data.interviewer_name,
          interviewer_email: data.interviewer_email,
          notes: data.notes,
          feedback: data.feedback,
          recommendation: data.recommendation,
          status: data.status,
          meeting_link: data.meeting_link,
          location: data.location,
          duration_minutes: data.duration_minutes || 60,
        });
        setInterviewDate(new Date(data.interview_datetime));
        setInterviewTime(
          new Date(data.interview_datetime)
            .toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
            .slice(0, 5)
        );
      }
    } catch (error) {
      console.error("Error fetching interview details:", error);
    }
  };

  // Update application status
  const updateApplicationStatus = async () => {
    if (!selectedApplication) return;

    const toastId = toast.loading("Updating application...");
    try {
      // First update the application status
      const { error: applicationError } = await supabase
        .schema("recruitment")
        .from("applications")
        .update({
          status: screeningData.status,
          screening_score: screeningData.score,
          screening_notes: screeningData.notes,
          updated_at: new Date().toISOString(),
        })
        .eq("id", selectedApplication.id);

      if (applicationError) throw applicationError;

      // Record in status history
      const { error: historyError } = await supabase
        .schema("recruitment")
        .from("application_status_history")
        .insert({
          application_id: selectedApplication.id,
          previous_status: selectedApplication.status,
          new_status: screeningData.status,
          changed_by: (await supabase.auth.getUser()).data.user?.id,
          change_reason: "Status updated via dashboard",
          notes: screeningData.notes,
        });

      if (historyError) throw historyError;

      toast.success("Application updated successfully", { id: toastId });
      setIsDialogOpen(false);
    } catch (error) {
      console.error("Error updating application:", error);
      toast.error("Failed to update application", { id: toastId });
    }
  };

  // Schedule interview
  const scheduleInterview = async () => {
    if (!selectedApplication || !interviewDate) return;

    const toastId = toast.loading("Scheduling interview...");
    try {
      const interviewDateTime = new Date(interviewDate);
      const [hours, minutes] = interviewTime.split(":").map(Number);
      interviewDateTime.setHours(hours, minutes);

      const { data, error } = await supabase
        .schema("recruitment")
        .from("interview_schedules")
        .insert({
          application_id: selectedApplication.id,
          interview_datetime: interviewDateTime.toISOString(),
          method: interviewDetails.method,
          interviewer_name: interviewDetails.interviewer_name,
          interviewer_email: interviewDetails.interviewer_email,
          notes: interviewDetails.notes,
          status: "scheduled",
          scheduled_by: (await supabase.auth.getUser()).data.user?.id,
          meeting_link: interviewDetails.meeting_link,
          location: interviewDetails.location,
          duration_minutes: interviewDetails.duration_minutes,
        })
        .select()
        .single();

      if (error) throw error;

      // Update application status to interview_scheduled
      await supabase
        .schema("recruitment")
        .from("applications")
        .update({
          status: "interview_scheduled",
          updated_at: new Date().toISOString(),
        })
        .eq("id", selectedApplication.id);

      // Record in status history
      await supabase
        .schema("recruitment")
        .from("application_status_history")
        .insert({
          application_id: selectedApplication.id,
          previous_status: selectedApplication.status,
          new_status: "interview_scheduled",
          changed_by: (await supabase.auth.getUser()).data.user?.id,
          change_reason: "Interview scheduled",
        });

      toast.success("Interview scheduled successfully", { id: toastId });

      // Send interview invitation email (don't let email failure break the flow)
      try {
        await sendInterviewEmail(selectedApplication, data);
      } catch (emailError) {
        console.error(
          "Email sending failed, but interview was scheduled:",
          emailError
        );
        // Interview was still scheduled successfully, just show a warning
        toast.warning(
          "Interview scheduled, but email notification failed to send"
        );
      }

      setIsDialogOpen(false);
    } catch (error) {
      console.error("Error scheduling interview:", error);
      toast.error("Failed to schedule interview", { id: toastId });
    }
  };

  // Send interview email
  const sendInterviewEmail = async (
    application: Application,
    interview: any
  ) => {
    const toastId = toast.loading("Sending interview invitation...");

    try {
      const template = emailTemplates.find(
        (t) => t.template_type === "interview_invitation"
      );
      if (!template) {
        throw new Error("No interview invitation template found");
      }

      const interviewDate = new Date(interview.interview_datetime);
      const formattedDate = format(interviewDate, "MMMM d, yyyy");
      const formattedTime = format(interviewDate, "h:mm a");

      // Replace template variables with global replace to handle multiple occurrences
      let subject = template.subject_line
        .replace(/\{\{job_title\}\}/g, application.job_title)
        .replace(/\{\{applicant_name\}\}/g, application.applicant_name);

      let emailBody = template.email_body
        .replace(/\{\{applicant_name\}\}/g, application.applicant_name)
        .replace(/\{\{job_title\}\}/g, application.job_title)
        .replace(/\{\{interview_date\}\}/g, formattedDate)
        .replace(/\{\{interview_time\}\}/g, formattedTime)
        .replace(/\{\{interview_method\}\}/g, interview.method)
        .replace(/\{\{duration\}\}/g, interview.duration_minutes.toString())
        .replace(/\{\{interviewer_name\}\}/g, interview.interviewer_name);

      // Add additional details if available
      if (interview.meeting_link) {
        emailBody += `\n\nMeeting Link: ${interview.meeting_link}`;
      }

      if (interview.location) {
        emailBody += `\n\nLocation: ${interview.location}`;
      }

      // Convert plain text to HTML for better email formatting
      const emailHtml = emailBody
        .replace(/\n\n/g, "</p><p>")
        .replace(/\n/g, "<br>")
        .replace(/^/, "<p>")
        .replace(/$/, "</p>");

      // Send email using your preferred method
      // Option 1: Using fetch to call your API endpoint
      const response = await fetch("/api/send-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          to: application.email,
          subject,
          html: emailHtml,
          applicationId: application.id,
          templateType: "interview_invitation",
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to send email");
      }

      const result = await response.json();

      // Optional: Log the email in your database
      try {
        await supabase
          .schema("recruitment")
          .from("email_logs") // Create this table if you want to track emails
          .insert({
            recipient_email: application.email,
            subject,
            template_type: "interview_invitation",
            application_id: application.id,
            sent_at: new Date().toISOString(),
            status: "sent",
          });
      } catch (logError) {
        console.warn("Failed to log email:", logError);
        // Don't throw here as the email was still sent successfully
      }

      toast.success("Interview invitation email sent successfully!", {
        id: toastId,
      });

      // Return success for any additional handling
      return { success: true, data: result };
    } catch (error) {
      console.error("Error sending interview email:", error);

      // Optional: Log the error in your database
      try {
        await supabase
          .schema("recruitment")
          .from("email_logs")
          .insert({
            recipient_email: application.email,
            subject: "Interview Invitation (Failed)",
            template_type: "interview_invitation",
            application_id: application.id,
            sent_at: new Date().toISOString(),
            status: "failed",
            error_message:
              error instanceof Error ? error.message : "Unknown error",
          });
      } catch (logError) {
        console.warn("Failed to log email error:", logError);
      }

      toast.error(
        error instanceof Error
          ? `Failed to send email: ${error.message}`
          : "Failed to send interview invitation email",
        { id: toastId }
      );

      throw error; // Re-throw so calling function can handle if needed
    }
  };

  // Download resume - Direct URL download
  const downloadResume = (url: string, fileName: string) => {
    const toastId = toast.loading("Downloading resume...");
    try {
      if (!url) {
        throw new Error("No resume URL provided");
      }

      const a = document.createElement("a");
      a.href = url;
      a.download = fileName || "resume.pdf";
      a.target = "_blank";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

      toast.success("Resume download started", { id: toastId });
    } catch (error) {
      console.error("Error downloading resume:", error);
      toast.error("Failed to download resume", { id: toastId });
    }
  };

  // Generate cover letter HTML - NEW BEAUTIFUL TEMPLATE
  const generateCoverLetterHTML = (application: Application) => {
    const currentDate = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Cover Letter - ${application.applicant_name}</title>
        <style>
          body {
            font-family: 'Georgia', 'Times New Roman', serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 40px 20px;
            background: #ffffff;
          }
          .letterhead {
            text-align: center;
            border-bottom: 2px solid #2563eb;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .company-name {
            font-size: 24px;
            font-weight: bold;
            color: #1e40af;
            margin-bottom: 5px;
          }
          .document-title {
            font-size: 18px;
            color: #64748b;
            margin-bottom: 10px;
          }
          .applicant-info {
            background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
            border-left: 4px solid #2563eb;
          }
          .info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
          }
          .info-label {
            font-weight: 600;
            color: #475569;
            min-width: 120px;
          }
          .info-value {
            color: #1e293b;
            flex: 1;
            text-align: right;
          }
          .letter-content {
            background: #ffffff;
            padding: 30px;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
            border: 1px solid #e2e8f0;
          }
          .date {
            text-align: right;
            margin-bottom: 30px;
            color: #64748b;
            font-style: italic;
          }
          .greeting {
            font-weight: 600;
            margin-bottom: 20px;
            color: #1e293b;
          }
          .content-text {
            text-align: justify;
            margin-bottom: 20px;
            white-space: pre-wrap;
          }
          .closing {
            margin-top: 30px;
            margin-bottom: 60px;
          }
          .signature {
            font-weight: 600;
            color: #1e293b;
          }
          .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            text-align: center;
            color: #64748b;
            font-size: 12px;
          }
          @media print {
            body { margin: 0; padding: 20px; }
            .no-print { display: none; }
          }
          @media (max-width: 600px) {
            .info-row { flex-direction: column; }
            .info-value { text-align: left; margin-top: 5px; }
          }
        </style>
      </head>
      <body>
        <div class="letterhead">
          <div class="company-name">Professional Cover Letter</div>
          <div class="document-title">Application Documentation</div>
        </div>

        <div class="applicant-info">
          <div class="info-row">
            <span class="info-label">Applicant Name:</span>
            <span class="info-value">${application.applicant_name}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Email Address:</span>
            <span class="info-value">${application.email}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Phone Number:</span>
            <span class="info-value">${application.phone || "Not provided"}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Position Applied:</span>
            <span class="info-value">${application.job_title}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Application Date:</span>
            <span class="info-value">${formatDate(application.submitted_at)}</span>
          </div>
        </div>

        <div class="letter-content">
          <div class="date">${currentDate}</div>
          
          <div class="greeting">Dear Hiring Manager,</div>
          
          <div class="content-text">${application.cover_letter || "No cover letter was provided with this application. The applicant may have submitted their qualifications and interest through other means or chosen to let their resume speak for their candidacy."}</div>
          
          <div class="closing">
            <p>Sincerely,</p>
            <div class="signature">${application.applicant_name}</div>
          </div>
        </div>

        <div class="footer">
          <p>This document was generated automatically from the application tracking system.</p>
          <p>Generated on ${currentDate}</p>
        </div>
      </body>
      </html>
    `;
  };

  // View cover letter as HTML
  const viewCoverLetterHTML = (application: Application) => {
    const htmlContent = generateCoverLetterHTML(application);
    const newWindow = window.open("", "_blank");
    if (newWindow) {
      newWindow.document.write(htmlContent);
      newWindow.document.close();
    } else {
      toast.error("Please allow popups to view the cover letter");
    }
  };

  // Download cover letter as HTML
  const downloadCoverLetterHTML = (application: Application) => {
    const htmlContent = generateCoverLetterHTML(application);
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cover-letter-${application.applicant_name.replace(/\s+/g, "-").toLowerCase()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Cover letter downloaded as HTML");
  };

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  // Status badge variant
  const getStatusVariant = (status: string) => {
    switch (status) {
      case "hired":
        return "default";
      case "rejected":
        return "destructive";
      case "interview_scheduled":
        return "secondary";
      case "screened":
        return "outline";
      default:
        return "outline";
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Application Tracking</h1>
        <p className="text-muted-foreground">
          Manage and review all job applications
        </p>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="flex-1">
          <Input
            placeholder="Search applicants by name, email, or job title"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Applications</SelectItem>
            <SelectItem value="applied">Applied</SelectItem>
            <SelectItem value="screening">Screening</SelectItem>
            <SelectItem value="screened">Screened</SelectItem>
            <SelectItem value="interview_scheduled">
              Interview Scheduled
            </SelectItem>
            <SelectItem value="interviewed">Interviewed</SelectItem>
            <SelectItem value="hired">Hired</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <AdminProtection>
          <Card>
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">
                {searchTerm
                  ? "No applications match your search criteria"
                  : "No applications found"}
              </p>
            </CardContent>
          </Card>
        </AdminProtection>
      ) : (
        <AdminProtection>
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Applicant</TableHead>
                  <TableHead>Job Title</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied On</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map((application) => (
                  <TableRow
                    key={application.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => handleSelectApplication(application)}
                  >
                    <TableCell>
                      <div className="font-medium">
                        {application.applicant_name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {application.email}
                      </div>
                    </TableCell>
                    <TableCell>{application.job_title}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusVariant(application.status)}>
                        {application.status.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {formatDate(application.submitted_at)}
                    </TableCell>
                    <TableCell>{application.screening_score || "-"}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleSelectApplication(application)}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadResume(
                                application.resume_url,
                                `${application.applicant_name}_resume.pdf`
                              );
                            }}
                          >
                            <Download className="mr-2 h-4 w-4" />
                            Download Resume
                          </DropdownMenuItem>
                          {application.cover_letter && (
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                viewCoverLetterHTML(application);
                              }}
                            >
                              <FileText className="mr-2 h-4 w-4" />
                              View Cover Letter
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </AdminProtection>
      )}

      {/* Application Details Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Applicant Details</DialogTitle>
            <DialogDescription>
              Review and manage {selectedApplication?.applicant_name}&apos;s
              application
            </DialogDescription>
          </DialogHeader>

          {selectedApplication && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Applicant Name</Label>
                  <p className="font-medium">
                    {selectedApplication.applicant_name}
                  </p>
                </div>
                <div>
                  <Label>Email</Label>
                  <p className="font-medium">{selectedApplication.email}</p>
                </div>
                <div>
                  <Label>Phone</Label>
                  <p className="font-medium">
                    {selectedApplication.phone || "Not provided"}
                  </p>
                </div>
                <div>
                  <Label>Job Title</Label>
                  <p className="font-medium">{selectedApplication.job_title}</p>
                </div>
                <div>
                  <Label>Applied On</Label>
                  <p className="font-medium">
                    {formatDate(selectedApplication.submitted_at)}
                  </p>
                </div>
                <div>
                  <Label>Resume</Label>
                  <Button
                    variant="link"
                    className="p-0 h-auto"
                    onClick={() =>
                      downloadResume(
                        selectedApplication.resume_url,
                        `${selectedApplication.applicant_name}_resume.pdf`
                      )
                    }
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download Resume
                  </Button>
                </div>
              </div>

              <Separator />

              <div>
                <Label>Cover Letter</Label>
                <div className="mt-2 p-4 border rounded-md bg-muted/50 max-h-40 overflow-y-auto">
                  {selectedApplication.cover_letter ||
                    "No cover letter provided"}
                </div>
                {selectedApplication.cover_letter && (
                  <div className="mt-3 flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => viewCoverLetterHTML(selectedApplication)}
                    >
                      <Eye className="mr-2 h-4 w-4" />
                      View Cover Letter
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        downloadCoverLetterHTML(selectedApplication)
                      }
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download Cover Letter
                    </Button>
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-medium">Screening</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select
                      value={screeningData.status}
                      onValueChange={(value) =>
                        setScreeningData({ ...screeningData, status: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="applied">Applied</SelectItem>
                        <SelectItem value="screening">Screening</SelectItem>
                        <SelectItem value="screened">Screened</SelectItem>
                        <SelectItem value="interview_scheduled">
                          Interview Scheduled
                        </SelectItem>
                        <SelectItem value="interviewed">Interviewed</SelectItem>
                        <SelectItem value="hired">Hired</SelectItem>
                        <SelectItem value="rejected">Rejected</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="score">Screening Score (0-100)</Label>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={screeningData.score}
                      onChange={(e) =>
                        setScreeningData({
                          ...screeningData,
                          score: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="notes">Screening Notes</Label>
                  <Textarea
                    value={screeningData.notes}
                    onChange={(e) =>
                      setScreeningData({
                        ...screeningData,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Add your screening notes here..."
                  />
                </div>
              </div>

              {screeningData.status === "interview_scheduled" && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h3 className="font-medium">Schedule Interview</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Date</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full justify-start text-left font-normal",
                                !interviewDate && "text-muted-foreground"
                              )}
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {interviewDate ? (
                                format(interviewDate, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0">
                            <Calendar
                              mode="single"
                              selected={interviewDate}
                              onSelect={setInterviewDate}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div>
                        <Label>Time</Label>
                        <Input
                          type="time"
                          value={interviewTime}
                          onChange={(e) => setInterviewTime(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label>Method</Label>
                        <Select
                          value={interviewDetails.method}
                          onValueChange={(value) =>
                            setInterviewDetails({
                              ...interviewDetails,
                              method: value,
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Zoom">Zoom</SelectItem>
                            <SelectItem value="Google Meet">
                              Google Meet
                            </SelectItem>
                            <SelectItem value="In-person">In-person</SelectItem>
                            <SelectItem value="Phone">Phone</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label>Interviewer Name</Label>
                        <Input
                          value={interviewDetails.interviewer_name}
                          onChange={(e) =>
                            setInterviewDetails({
                              ...interviewDetails,
                              interviewer_name: e.target.value,
                            })
                          }
                          placeholder="Interviewer's name"
                        />
                      </div>
                      <div>
                        <Label>Interviewer Email</Label>
                        <Input
                          value={interviewDetails.interviewer_email}
                          onChange={(e) =>
                            setInterviewDetails({
                              ...interviewDetails,
                              interviewer_email: e.target.value,
                            })
                          }
                          placeholder="interviewer@company.com"
                        />
                      </div>
                      <div>
                        <Label>Duration (minutes)</Label>
                        <Input
                          type="number"
                          value={interviewDetails.duration_minutes}
                          onChange={(e) =>
                            setInterviewDetails({
                              ...interviewDetails,
                              duration_minutes: parseInt(e.target.value) || 60,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label>Meeting Link</Label>
                        <Input
                          value={interviewDetails.meeting_link || ""}
                          onChange={(e) =>
                            setInterviewDetails({
                              ...interviewDetails,
                              meeting_link: e.target.value,
                            })
                          }
                          placeholder="https://zoom.us/j/123456789"
                        />
                      </div>
                      <div>
                        <Label>Location</Label>
                        <Input
                          value={interviewDetails.location || ""}
                          onChange={(e) =>
                            setInterviewDetails({
                              ...interviewDetails,
                              location: e.target.value,
                            })
                          }
                          placeholder="Office 123, Building A"
                        />
                      </div>
                    </div>
                    <div>
                      <Label>Notes</Label>
                      <Textarea
                        value={interviewDetails.notes}
                        onChange={(e) =>
                          setInterviewDetails({
                            ...interviewDetails,
                            notes: e.target.value,
                          })
                        }
                        placeholder="Add any interview notes..."
                      />
                    </div>
                  </div>
                </>
              )}

              {(screeningData.status === "interview_scheduled" ||
                screeningData.status === "interviewed") && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h3 className="font-medium">Interview Details</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Date & Time</Label>
                        <p className="font-medium">
                          {format(interviewDetails.interview_datetime, "PPP p")}
                        </p>
                      </div>
                      <div>
                        <Label>Method</Label>
                        <p className="font-medium">{interviewDetails.method}</p>
                      </div>
                      <div>
                        <Label>Interviewer</Label>
                        <p className="font-medium">
                          {interviewDetails.interviewer_name}
                          {interviewDetails.interviewer_email && (
                            <span className="text-muted-foreground block text-sm">
                              {interviewDetails.interviewer_email}
                            </span>
                          )}
                        </p>
                      </div>
                      <div>
                        <Label>Duration</Label>
                        <p className="font-medium">
                          {interviewDetails.duration_minutes} minutes
                        </p>
                      </div>
                      {interviewDetails.meeting_link && (
                        <div>
                          <Label>Meeting Link</Label>
                          <a
                            href={interviewDetails.meeting_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-primary hover:underline"
                          >
                            Join Meeting
                          </a>
                        </div>
                      )}
                      {interviewDetails.location && (
                        <div>
                          <Label>Location</Label>
                          <p className="font-medium">
                            {interviewDetails.location}
                          </p>
                        </div>
                      )}
                      <div>
                        <Label>Status</Label>
                        <p className="font-medium">
                          <Badge variant="outline">
                            {interviewDetails.status}
                          </Badge>
                        </p>
                      </div>
                      {interviewDetails.recommendation && (
                        <div>
                          <Label>Recommendation</Label>
                          <p className="font-medium">
                            <Badge
                              variant={
                                interviewDetails.recommendation === "hire"
                                  ? "default"
                                  : interviewDetails.recommendation ===
                                      "no_hire"
                                    ? "destructive"
                                    : "outline"
                              }
                            >
                              {interviewDetails.recommendation}
                            </Badge>
                          </p>
                        </div>
                      )}
                    </div>
                    <div>
                      <Label>Notes</Label>
                      <div className="p-3 border rounded-md bg-muted/50">
                        {interviewDetails.notes || "No notes provided"}
                      </div>
                    </div>
                    {interviewDetails.feedback && (
                      <div>
                        <Label>Feedback</Label>
                        <div className="p-3 border rounded-md bg-muted/50">
                          {interviewDetails.feedback}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (screeningData.status === "interview_scheduled") {
                  scheduleInterview();
                } else {
                  updateApplicationStatus();
                }
              }}
            >
              {screeningData.status === "interview_scheduled"
                ? "Schedule Interview"
                : "Update Status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
