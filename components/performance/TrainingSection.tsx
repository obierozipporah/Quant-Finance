import { useEffect, useState } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface TrainingProgram {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  status: string;
  timelines?: Timeline[];
  progress: number;
  completion_date?: string;
  feedback?: string;
}

interface Timeline {
  id: string;
  title: string;
  description: string;
  date: string;
  is_completed: boolean;
}

interface TrainingSectionProps {
  employeeId: string;
}

export function TrainingSection({ employeeId }: TrainingSectionProps) {
  const [trainings, setTrainings] = useState<TrainingProgram[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrainings = async () => {
      try {
        setLoading(true);
        
        // Fetch training programs for this employee
        const { data: participantData, error: participantError } = await supabase
          .from("training_participants")
          .select("training_id, completion_date, progress, feedback")
          .eq("employee_id", employeeId);

        if (participantError) throw participantError;

        const trainingIds = participantData?.map((p) => p.training_id) || [];
        if (trainingIds.length === 0) {
          setTrainings([]);
          setLoading(false);
          return;
        }

        // Fetch training programs
        const { data: trainingPrograms, error: trainingError } = await supabase
          .from("training_programs")
          .select("id, title, description, start_date, end_date, status")
          .in("id", trainingIds);

        if (trainingError) throw trainingError;

        // Fetch timelines for all training programs
        const { data: timelines, error: timelineError } = await supabase
          .from("training_timeline")
          .select("*")
          .in("training_id", trainingIds);

        if (timelineError) throw timelineError;

        // Combine training programs with their respective data
        const programsWithDetails = (trainingPrograms || []).map((program) => ({
          ...program,
          timelines: (timelines || []).filter((tl) => tl.training_id === program.id),
          progress: participantData?.find((p) => p.training_id === program.id)?.progress || 0,
          completion_date: participantData?.find((p) => p.training_id === program.id)?.completion_date,
          feedback: participantData?.find((p) => p.training_id === program.id)?.feedback,
        }));

        setTrainings(programsWithDetails);
      } catch (error) {
        console.error('Error fetching trainings:', error);
        toast.error('Failed to load training data');
      } finally {
        setLoading(false);
      }
    };

    fetchTrainings();
  }, [employeeId]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'upcoming': return 'bg-yellow-100 text-yellow-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const isValidUrl = (string: string) => {
    try {
      new URL(string);
      return true;
    } catch {
      return false;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="animate-spin mr-2" /> Loading trainings...
      </div>
    );
  }

  if (!trainings.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No trainings found.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Training Programs</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {trainings.map((training) => (
          <Card key={training.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-base">{training.title}</CardTitle>
                <Badge className={getStatusColor(training.status)}>
                  {training.status.replace('_', ' ')}
                </Badge>
              </div>
              <div className="text-sm text-muted-foreground">{training.description}</div>
              <div className="text-xs mt-1">
                Start: {new Date(training.start_date).toLocaleDateString()} - 
                End: {new Date(training.end_date).toLocaleDateString()}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span>{training.progress}%</span>
                  </div>
                  <Progress value={training.progress} />
                </div>
                {training.completion_date && (
                  <div className="text-sm text-muted-foreground">
                    Completed: {new Date(training.completion_date).toLocaleDateString()}
                  </div>
                )}
                {training.feedback && (
                  <div className="mt-2 p-2 bg-muted rounded text-sm">
                    <strong>Feedback:</strong> {training.feedback}
                  </div>
                )}
                {training.timelines && training.timelines.length > 0 ? (
                  <div className="mt-4">
                    <div className="font-semibold mb-1">Timelines:</div>
                    <ul className="space-y-2">
                      {training.timelines.map((tl) => (
                        <li key={tl.id} className="border-l-4 pl-3 mb-1"
                            style={{ borderColor: tl.is_completed ? "#22c55e" : "#f59e42" }}>
                          <div className="font-medium">{tl.title}</div>
                          <div className="text-xs text-muted-foreground">
                            {isValidUrl(tl.description) ? (
                              <a 
                                href={tl.description} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                              >
                                {tl.description}
                              </a>
                            ) : (
                              tl.description
                            )}
                          </div>
                          <div className="text-xs text-gray-500">
                            {tl.date} {tl.is_completed ? "(Completed)" : ""}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground">No timelines for this training.</div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}