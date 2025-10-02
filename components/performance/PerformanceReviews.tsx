import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Star, Calendar, User, FileText } from "lucide-react";
import { toast } from "sonner";

interface PerformanceReview {
  id: string;
  review_period: string;
  overall_score?: number;
  status: string;
  strengths?: string;
  areas_for_improvement?: string;
  goals?: string;
  feedback?: string;
  completed_at?: string;
  created_at: string;
  reviewer?: {
    first_name: string;
    last_name: string;
  };
}

interface PerformanceReviewsProps {
  employeeId: string;
}

export const PerformanceReviews = ({ employeeId }: PerformanceReviewsProps) => {
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    fetchReviews();
  }, [employeeId, filter]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('performance_reviews')
        .select(`
          *,
          reviewer:employees!performance_reviews_reviewer_id_fkey(
            first_name,
            last_name
          )
        `)
        .eq('employee_id', employeeId)
        .order('created_at', { ascending: false });

      if (filter !== "all") {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setReviews(data || []);
    } catch (error) {
      console.error('Error fetching reviews:', error);
      toast.error('Failed to load performance reviews');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'draft': return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const renderStars = (score?: number) => {
    if (!score) return null;
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-4 w-4 ${
              star <= score 
                ? 'fill-yellow-400 text-yellow-400' 
                : 'text-gray-300 dark:text-gray-600'
            }`}
          />
        ))}
        <span className="ml-2 text-sm font-medium">{score.toFixed(1)}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-3 bg-muted rounded"></div>
                <div className="h-3 bg-muted rounded w-5/6"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter and Actions */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold">Performance Reviews</h3>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="draft">Draft</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Badge variant="secondary">
          {reviews.length} review{reviews.length !== 1 ? 's' : ''}
        </Badge>
      </div>

      {/* Reviews Grid */}
      {reviews.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">No performance reviews found</p>
            <p className="text-muted-foreground">
              {filter === "all" 
                ? "This employee doesn't have any performance reviews yet." 
                : `No reviews with status "${filter}".`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {reviews.map((review) => (
            <Card key={review.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{review.review_period}</CardTitle>
                  <Badge className={getStatusColor(review.status)}>
                    {review.status.replace('_', ' ')}
                  </Badge>
                </div>
                <CardDescription className="space-y-2">
                  {review.overall_score && (
                    <div>{renderStars(review.overall_score)}</div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-3 w-3" />
                    <span>
                      {review.reviewer 
                        ? `${review.reviewer.first_name} ${review.reviewer.last_name}`
                        : 'Unknown Reviewer'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="h-3 w-3" />
                    <span>
                      {review.completed_at 
                        ? new Date(review.completed_at).toLocaleDateString()
                        : new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                      View Details
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        Performance Review - {review.review_period}
                        <Badge className={getStatusColor(review.status)}>
                          {review.status.replace('_', ' ')}
                        </Badge>
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6">
                      {review.overall_score && (
                        <div>
                          <h4 className="font-medium mb-2">Overall Score</h4>
                          {renderStars(review.overall_score)}
                        </div>
                      )}
                      
                      {review.strengths && (
                        <div>
                          <h4 className="font-medium mb-2 text-green-700 dark:text-green-300">Strengths</h4>
                          <p className="text-sm text-muted-foreground bg-green-50 dark:bg-green-950 p-3 rounded">
                            {review.strengths}
                          </p>
                        </div>
                      )}
                      
                      {review.areas_for_improvement && (
                        <div>
                          <h4 className="font-medium mb-2 text-orange-700 dark:text-orange-300">Areas for Improvement</h4>
                          <p className="text-sm text-muted-foreground bg-orange-50 dark:bg-orange-950 p-3 rounded">
                            {review.areas_for_improvement}
                          </p>
                        </div>
                      )}
                      
                      {review.goals && (
                        <div>
                          <h4 className="font-medium mb-2 text-blue-700 dark:text-blue-300">Goals</h4>
                          <p className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950 p-3 rounded">
                            {review.goals}
                          </p>
                        </div>
                      )}
                      
                      {review.feedback && (
                        <div>
                          <h4 className="font-medium mb-2">General Feedback</h4>
                          <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded">
                            {review.feedback}
                          </p>
                        </div>
                      )}
                      
                      <div className="pt-4 border-t">
                        <div className="flex justify-between text-sm text-muted-foreground">
                          <span>Reviewer: {review.reviewer 
                            ? `${review.reviewer.first_name} ${review.reviewer.last_name}`
                            : 'Unknown'}</span>
                          <span>
                            {review.completed_at 
                              ? `Completed: ${new Date(review.completed_at).toLocaleDateString()}`
                              : `Created: ${new Date(review.created_at).toLocaleDateString()}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};