import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface Feedback {
  id: string;
  content: string;
  is_anonymous: boolean;
  created_at: string;
  giver?: {
    first_name: string;
    last_name: string;
  };
}

interface FeedbackSectionProps {
  employeeId: string;
}

export const FeedbackSection = ({ employeeId }: FeedbackSectionProps) => {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFeedback();
  }, [employeeId]);

  const fetchFeedback = async () => {
    try {
      const { data, error } = await supabase
        .from('feedback')
        .select(`
          *,
          giver:employees!feedback_giver_id_fkey(first_name, last_name)
        `)
        .eq('receiver_id', employeeId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFeedback(data || []);
    } catch (error) {
      console.error('Error fetching feedback:', error);
      toast.error('Failed to load feedback');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="animate-pulse">Loading feedback...</div>;
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Feedback Received</h3>
      <div className="space-y-4">
        {feedback.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex justify-between items-start">
                <CardTitle className="text-base">
                  {item.is_anonymous ? "Anonymous Feedback" : 
                   `From ${item.giver?.first_name} ${item.giver?.last_name}`}
                </CardTitle>
                <Badge variant="outline">
                  {new Date(item.created_at).toLocaleDateString()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{item.content}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};