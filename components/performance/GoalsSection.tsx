import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Target, Calendar, TrendingUp, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface Goal {
  id: string;
  title: string;
  description?: string;
  due_date: string;
  progress: number;
  status: string;
  created_at: string;
}

interface GoalsSectionProps {
  employeeId: string;
}

export const GoalsSection = ({ employeeId }: GoalsSectionProps) => {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    fetchGoals();
  }, [employeeId, filter]);

  const fetchGoals = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('goals')
        .select('*')
        .eq('employee_id', employeeId)
        .order('due_date', { ascending: true });

      if (filter !== "all") {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setGoals(data || []);
    } catch (error) {
      console.error('Error fetching goals:', error);
      toast.error('Failed to load goals');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'exceeded': return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'in_progress': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'not_started': return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'exceeded': return <TrendingUp className="h-4 w-4 text-purple-500" />;
      case 'in_progress': return <Target className="h-4 w-4 text-blue-500" />;
      default: return <Target className="h-4 w-4 text-gray-500" />;
    }
  };

  const isOverdue = (dueDate: string, status: string) => {
    return new Date(dueDate) < new Date() && status !== 'completed' && status !== 'exceeded';
  };

  const getDaysUntilDue = (dueDate: string) => {
    const days = Math.ceil((new Date(dueDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
    return days;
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
                <div className="h-2 bg-muted rounded"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter and Stats */}
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <h3 className="text-lg font-semibold">Goals & Objectives</h3>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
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
        <div className="flex gap-2">
          <Badge variant="secondary">
            {goals.length} goal{goals.length !== 1 ? 's' : ''}
          </Badge>
          <Badge variant="outline" className="text-green-600">
            {goals.filter(g => g.status === 'completed' || g.status === 'exceeded').length} completed
          </Badge>
        </div>
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Target className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">No goals found</p>
            <p className="text-muted-foreground">
              {filter === "all" 
                ? "This employee doesn't have any goals set yet." 
                : `No goals with status "${filter}".`}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {goals.map((goal) => {
            const overdue = isOverdue(goal.due_date, goal.status);
            const daysUntilDue = getDaysUntilDue(goal.due_date);
            
            return (
              <Card key={goal.id} className={`hover:shadow-md transition-shadow ${overdue ? 'border-red-200 dark:border-red-800' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg leading-tight">{goal.title}</CardTitle>
                      <CardDescription className="mt-1">
                        {goal.description && (
                          <p className="text-sm mb-2">{goal.description}</p>
                        )}
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3 w-3" />
                          <span className={`text-sm ${overdue ? 'text-red-500 font-medium' : ''}`}>
                            Due: {new Date(goal.due_date).toLocaleDateString()}
                          </span>
                        </div>
                        {overdue && (
                          <p className="text-red-500 text-xs mt-1">
                            Overdue by {Math.abs(daysUntilDue)} day{Math.abs(daysUntilDue) !== 1 ? 's' : ''}
                          </p>
                        )}
                        {!overdue && goal.status !== 'completed' && goal.status !== 'exceeded' && daysUntilDue > 0 && (
                          <p className="text-muted-foreground text-xs mt-1">
                            {daysUntilDue} day{daysUntilDue !== 1 ? 's' : ''} remaining
                          </p>
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {getStatusIcon(goal.status)}
                      <Badge className={getStatusColor(goal.status)}>
                        {goal.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Progress</span>
                        <span className="text-sm text-muted-foreground">{goal.progress}%</span>
                      </div>
                      <Progress 
                        value={goal.progress} 
                        className={`h-2 ${goal.status === 'exceeded' ? 'bg-purple-100' : ''}`}
                      />
                    </div>
                    
                    {goal.status === 'exceeded' && (
                      <div className="flex items-center gap-2 text-purple-600 dark:text-purple-400">
                        <TrendingUp className="h-4 w-4" />
                        <span className="text-sm font-medium">Goal Exceeded!</span>
                      </div>
                    )}
                    
                    {goal.status === 'completed' && (
                      <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                        <CheckCircle className="h-4 w-4" />
                        <span className="text-sm font-medium">Goal Completed</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};