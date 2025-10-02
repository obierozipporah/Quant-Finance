'use client';
import AdminProtection from '@/prot/prot';
import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { PlusCircle, Calendar, BookOpen, CheckCircle, Clock, XCircle, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { supabase } from '@/utils/supabase/client';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { AnimatePresence, motion } from "framer-motion";

interface Employee {
  id: string;
  name: string;
  department: string;
  position: string;
  status: 'active' | 'on_leave' | 'terminated';
}

interface Training {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  trainer: string;
  location: string;
  status: 'upcoming' | 'in_progress' | 'completed' | 'cancelled';
  enrolled_employees: {
    employee_id: string;
    progress: number;
    completion_date: string | null;
  }[];
  timeline: {
    id: string;
    title: string;
    description: string;
    date: string;
    is_completed: boolean;
  }[];
}

export default function TrainingPage() {
  const [trainings, setTrainings] = useState<Training[]>([]);
  const [newTraining, setNewTraining] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    trainer: '',
    location: 'online',
  });
  const [isEditingTraining, setIsEditingTraining] = useState<string | null>(null);
  const [enrollmentData, setEnrollmentData] = useState({
    trainingId: '',
    employeeId: '',
  });
  const [newTimelineItem, setNewTimelineItem] = useState({
    title: '',
    description: '',
    date: '',
  });
  const [editingTimelineItem, setEditingTimelineItem] = useState<string | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeFilter] = useState('');
  const [, setFilteredEmployees] = useState<Employee[]>([]);
  const [openTrainingId, setOpenTrainingId] = useState<string | null>(null);
  const [showDeletePrompt, setShowDeletePrompt] = useState<string | null>(null);
  const [showUnenrollPrompt, setShowUnenrollPrompt] = useState<{
    trainingId: string;
    employeeId: string;
  } | null>(null);

  const fetchData = async () => {
    try {
      const { data: employeesData, error: employeesError } = await supabase
        .from('employees')
        .select(`
          id,
          first_name,
          last_name,
          departments!employees_department_id_fkey(name),
          positions!employees_position_id_fkey(title),
          status
        `);

      if (employeesError) throw employeesError;

      const formattedEmployees: Employee[] = employeesData.map((e: any) => ({
        id: e.id,
        name: `${e.first_name} ${e.last_name}`,
        department: e.departments?.name || 'N/A',
        position: e.positions?.title || 'N/A',
        status: e.status,
      }));

      const { data: trainingsData, error: trainingsError } = await supabase
        .from('training_programs')
        .select(`
          id,
          title,
          description,
          start_date,
          end_date,
          trainer,
          location,
          status,
          training_participants (
            employee_id,
            progress,
            completion_date
          ),
          training_timeline (
            id,
            title,
            description,
            date,
            is_completed
          )
        `);

      if (trainingsError) throw trainingsError;

      const formattedTrainings: Training[] = trainingsData.map((t: any) => ({
        id: t.id,
        title: t.title,
        description: t.description || '',
        start_date: t.start_date,
        end_date: t.end_date,
        trainer: t.trainer || '',
        location: t.location,
        status: t.status,
        enrolled_employees: t.training_participants.map((p: any) => ({
          employee_id: p.employee_id,
          progress: p.progress,
          completion_date: p.completion_date,
        })),
        timeline: t.training_timeline.map((tl: any) => ({
          id: tl.id,
          title: tl.title,
          description: tl.description || '',
          date: tl.date,
          is_completed: tl.is_completed,
        })),
      }));

      setEmployees(formattedEmployees);
      setFilteredEmployees(formattedEmployees);
      setTrainings(formattedTrainings);
    } catch (error) {
      toast.error('Failed to fetch data');
      console.error(error);
    }
  };

  useEffect(() => {
    fetchData();

    const trainingSubscription = supabase
      .channel('training_programs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'training_programs' }, (payload) => {
        if (
          payload.new &&
          typeof payload.new === 'object' &&
          payload.new !== null &&
          'id' in payload.new &&
          typeof (payload.new as { id?: string }).id === 'string'
        ) {
          const existing = trainings.find(t => t.id === (payload.new as { id: string }).id);
          if (!existing || JSON.stringify(existing) !== JSON.stringify(payload.new)) {
            fetchData();
          }
        }
      })
      .subscribe();

    const participantsSubscription = supabase
      .channel('training_participants')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'training_participants' }, () => {
        fetchData();
      })
      .subscribe();

    const timelineSubscription = supabase
      .channel('training_timeline')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'training_timeline' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(trainingSubscription);
      supabase.removeChannel(participantsSubscription);
      supabase.removeChannel(timelineSubscription);
    };
  }, []);

  useEffect(() => {
    const filtered = employees.filter(employee =>
      employee.name.toLowerCase().includes(employeeFilter.toLowerCase()) ||
      employee.department.toLowerCase().includes(employeeFilter.toLowerCase()) ||
      employee.position.toLowerCase().includes(employeeFilter.toLowerCase())
    );
    setFilteredEmployees(filtered);
  }, [employeeFilter, employees]);

  const handleAddTraining = async () => {
    if (!newTraining.title.trim() || !newTraining.startDate || !newTraining.endDate) {
      toast.error('Title, start date, and end date are required');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('training_programs')
        .insert({
          title: newTraining.title,
          description: newTraining.description,
          start_date: newTraining.startDate,
          end_date: newTraining.endDate,
          trainer: newTraining.trainer,
          location: newTraining.location,
          status: getTrainingStatus(newTraining.startDate, newTraining.endDate),
        })
        .select()
        .single();

      if (error) throw error;

      setTrainings(prev => [...prev, {
        id: data.id,
        title: data.title,
        description: data.description || '',
        start_date: data.start_date,
        end_date: data.end_date,
        trainer: data.trainer || '',
        location: data.location,
        status: data.status,
        enrolled_employees: [],
        timeline: []
      }]);

      setNewTraining({
        title: '',
        description: '',
        startDate: '',
        endDate: '',
        trainer: '',
        location: 'online',
      });
      toast.success('Training created successfully');
    } catch (error) {
      toast.error('Failed to create training');
      console.error(error);
    }
  };

  const handleUpdateTraining = async () => {
    if (!isEditingTraining || !newTraining.title.trim() || !newTraining.startDate || !newTraining.endDate) {
      toast.error('Title, start date, and end date are required');
      return;
    }

    try {
      const { error } = await supabase
        .from('training_programs')
        .update({
          title: newTraining.title,
          description: newTraining.description,
          start_date: newTraining.startDate,
          end_date: newTraining.endDate,
          trainer: newTraining.trainer,
          location: newTraining.location,
          status: getTrainingStatus(newTraining.startDate, newTraining.endDate),
        })
        .eq('id', isEditingTraining);

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training =>
          training.id === isEditingTraining
            ? {
              ...training,
              title: newTraining.title,
              description: newTraining.description,
              start_date: newTraining.startDate,
              end_date: newTraining.endDate,
              trainer: newTraining.trainer,
              location: newTraining.location,
              status: getTrainingStatus(newTraining.startDate, newTraining.endDate),
            }
            : training
        )
      );

      setNewTraining({
        title: '',
        description: '',
        startDate: '',
        endDate: '',
        trainer: '',
        location: 'online',
      });
      setIsEditingTraining(null);
      toast.success('Training updated successfully');
    } catch (error) {
      toast.error('Failed to update training');
      console.error(error);
    }
  };

  const handleDeleteTraining = async (trainingId: string) => {
    if (!window.confirm(`Are you sure you want to delete this training program? This action cannot be undone.`)) {
      setShowDeletePrompt(null);
      return;
    }

    try {
      // First delete related training participants
      const { error: participantsError } = await supabase
        .from('training_participants')
        .delete()
        .eq('training_id', trainingId);

      if (participantsError) throw participantsError;

      // Then delete related timeline items
      const { error: timelineError } = await supabase
        .from('training_timeline')
        .delete()
        .eq('training_id', trainingId);

      if (timelineError) throw timelineError;

      // Finally delete the training program
      const { error } = await supabase
        .from('training_programs')
        .delete()
        .eq('id', trainingId);

      if (error) throw error;

      setTrainings(prev => prev.filter(training => training.id !== trainingId));
      setShowDeletePrompt(null);
      toast.success('Training deleted successfully');
    } catch (error) {
      toast.error('Failed to delete training');
      console.error(error);
    }
  };

  const handleUnenrollEmployee = async (trainingId: string, employeeId: string) => {
    try {
      const { error } = await supabase
        .from('training_participants')
        .delete()
        .eq('training_id', trainingId)
        .eq('employee_id', employeeId);

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training => {
          if (training.id === trainingId) {
            return {
              ...training,
              enrolled_employees: training.enrolled_employees.filter(
                e => e.employee_id !== employeeId
              ),
            };
          }
          return training;
        })
      );
      setShowUnenrollPrompt(null);
      toast.success('Employee unenrolled successfully');
    } catch (error) {
      toast.error('Failed to unenroll employee');
      console.error(error);
    }
  };

  const getTrainingStatus = (startDate: string, endDate: string): Training['status'] => {
    const today = new Date();
    const start = new Date(startDate);
    const end = new Date(endDate);

    if (today < start) return 'upcoming';
    if (today > end) return 'completed';
    return 'in_progress';
  };

  const handleEnrollEmployee = async () => {
    if (!enrollmentData.trainingId || !enrollmentData.employeeId) {
      toast.error('Please select both training and employee');
      return;
    }

    try {
      const { error } = await supabase
        .from('training_participants')
        .insert({
          training_id: enrollmentData.trainingId,
          employee_id: enrollmentData.employeeId,
          progress: 0,
        })
        .select()
        .single();

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training => {
          if (training.id === enrollmentData.trainingId) {
            return {
              ...training,
              enrolled_employees: [
                ...training.enrolled_employees,
                {
                  employee_id: enrollmentData.employeeId,
                  progress: 0,
                  completion_date: null,
                },
              ],
            };
          }
          return training;
        })
      );

      setEnrollmentData({ trainingId: '', employeeId: '' });
      toast.success('Employee enrolled successfully');
    } catch (error) {
      toast.error('Failed to enroll employee');
      console.error(error);
    }
  };

  const handleUpdateProgress = async (trainingId: string, employeeId: string, progress: number) => {
    try {
      const completionDate = progress === 100 ? new Date().toISOString().split('T')[0] : null;
      const { error } = await supabase
        .from('training_participants')
        .update({
          progress,
          completion_date: completionDate,
        })
        .eq('training_id', trainingId)
        .eq('employee_id', employeeId);

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training => {
          if (training.id === trainingId) {
            return {
              ...training,
              enrolled_employees: training.enrolled_employees.map(e =>
                e.employee_id === employeeId
                  ? { ...e, progress, completion_date: completionDate }
                  : e
              ),
            };
          }
          return training;
        })
      );
      toast.success('Progress updated');
    } catch (error) {
      toast.error('Failed to update progress');
      console.error(error);
    }
  };

  const handleAddTimelineItem = async (trainingId: string) => {
    if (!newTimelineItem.title.trim() || !newTimelineItem.date) {
      toast.error('Title and date are required');
      return;
    }

    try {
      const { data, error } = await supabase
        .from('training_timeline')
        .insert({
          training_id: trainingId,
          title: newTimelineItem.title,
          description: newTimelineItem.description,
          date: newTimelineItem.date,
          is_completed: false,
        })
        .select()
        .single();

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training => {
          if (training.id === trainingId) {
            return {
              ...training,
              timeline: [
                ...training.timeline,
                {
                  id: data.id,
                  title: data.title,
                  description: data.description || '',
                  date: data.date,
                  is_completed: data.is_completed,
                },
              ],
            };
          }
          return training;
        })
      );

      setNewTimelineItem({
        title: '',
        description: '',
        date: '',
      });
      toast.success('Timeline item added');
    } catch (error) {
      toast.error('Failed to add timeline item');
      console.error(error);
    }
  };

  const handleUpdateTimelineItem = async (trainingId: string, timelineItemId: string) => {
    if (!editingTimelineItem || !newTimelineItem.title.trim() || !newTimelineItem.date) {
      toast.error('Title and date are required');
      return;
    }

    try {
      const { error } = await supabase
        .from('training_timeline')
        .update({
          title: newTimelineItem.title,
          description: newTimelineItem.description,
          date: newTimelineItem.date,
        })
        .eq('id', timelineItemId)
        .eq('training_id', trainingId);

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training => {
          if (training.id === trainingId) {
            return {
              ...training,
              timeline: training.timeline.map(item =>
                item.id === timelineItemId
                  ? {
                    ...item,
                    title: newTimelineItem.title,
                    description: newTimelineItem.description,
                    date: newTimelineItem.date,
                  }
                  : item
              ),
            };
          }
          return training;
        })
      );

      setNewTimelineItem({
        title: '',
        description: '',
        date: '',
      });
      setEditingTimelineItem(null);
      toast.success('Timeline item updated');
    } catch (error) {
      toast.error('Failed to update timeline item');
      console.error(error);
    }
  };

  const handleCompleteTimelineItem = async (trainingId: string, timelineItemId: string) => {
    try {
      const { error } = await supabase
        .from('training_timeline')
        .update({ is_completed: true })
        .eq('id', timelineItemId)
        .eq('training_id', trainingId);

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training => {
          if (training.id === trainingId) {
            return {
              ...training,
              timeline: training.timeline.map(item =>
                item.id === timelineItemId ? { ...item, is_completed: true } : item
              ),
            };
          }
          return training;
        })
      );
      toast.success('Timeline item completed');
    } catch (error) {
      toast.error('Failed to complete timeline item');
      console.error(error);
    }
  };

  const handleDeleteTimelineItem = async (trainingId: string, timelineItemId: string) => {
    try {
      const { error } = await supabase
        .from('training_timeline')
        .delete()
        .eq('id', timelineItemId)
        .eq('training_id', trainingId);

      if (error) throw error;

      setTrainings(prev =>
        prev.map(training => {
          if (training.id === trainingId) {
            return {
              ...training,
              timeline: training.timeline.filter(item => item.id !== timelineItemId),
            };
          }
          return training;
        })
      );
      toast.success('Timeline item deleted');
    } catch (error) {
      toast.error('Failed to delete timeline item');
      console.error(error);
    }
  };

  const startEditingTraining = (training: Training) => {
    setNewTraining({
      title: training.title,
      description: training.description,
      startDate: training.start_date,
      endDate: training.end_date,
      trainer: training.trainer,
      location: training.location,
    });
    setIsEditingTraining(training.id);
  };

  const startEditingTimelineItem = (trainingId: string, item: any) => {
    setNewTimelineItem({
      title: item.title,
      description: item.description,
      date: item.date,
    });
    setEditingTimelineItem(item.id);
  };

  const cancelEditing = () => {
    setNewTraining({
      title: '',
      description: '',
      startDate: '',
      endDate: '',
      trainer: '',
      location: 'online',
    });
    setIsEditingTraining(null);
  };

  const cancelEditingTimelineItem = () => {
    setNewTimelineItem({
      title: '',
      description: '',
      date: '',
    });
    setEditingTimelineItem(null);
  };

  const getStatusBadge = (status: Training['status']) => {
    switch (status) {
      case 'upcoming':
        return (
          <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-100">
            <Clock className="h-3 w-3 mr-1" /> Upcoming
          </Badge>
        );
      case 'in_progress':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
            <BookOpen className="h-3 w-3 mr-1" /> In Progress
          </Badge>
        );
      case 'completed':
        return (
          <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100">
            <CheckCircle className="h-3 w-3 mr-1" /> Completed
          </Badge>
        );
      case 'cancelled':
        return (
          <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100">
            <XCircle className="h-3 w-3 mr-1" /> Cancelled
          </Badge>
        );
      default:
        return <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100">{status}</Badge>;
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto bg-background text-foreground">
      {/* Training Form */}
      <AdminProtection>
        <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-xl font-semibold">
              {isEditingTraining ? 'Edit Training Program' : 'Create New Training Program'}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {isEditingTraining ? 'Update training details' : 'Add a new training program for employees'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Title *</Label>
                <Input
                  placeholder="Enter training title"
                  value={newTraining.title}
                  onChange={e => setNewTraining({ ...newTraining, title: e.target.value })}
                  className="mt-1 bg-input text-foreground border-border"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Trainer</Label>
                <Input
                  placeholder="Enter trainer name"
                  value={newTraining.trainer}
                  onChange={e => setNewTraining({ ...newTraining, trainer: e.target.value })}
                  className="mt-1 bg-input text-foreground border-border"
                />
              </div>
            </div>
            <div>
              <Label className="text-sm font-medium">Description</Label>
              <Input
                placeholder="Enter training description"
                value={newTraining.description}
                onChange={e => setNewTraining({ ...newTraining, description: e.target.value })}
                className="mt-1 bg-input text-foreground border-border"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium">Start Date *</Label>
                <Input
                  type="date"
                  value={newTraining.startDate}
                  onChange={e => setNewTraining({ ...newTraining, startDate: e.target.value })}
                  className="mt-1 bg-input text-foreground border-border"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">End Date *</Label>
                <Input
                  type="date"
                  value={newTraining.endDate}
                  onChange={e => setNewTraining({ ...newTraining, endDate: e.target.value })}
                  className="mt-1 bg-input text-foreground border-border"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Location</Label>
                <Select
                  value={newTraining.location}
                  onValueChange={value => setNewTraining({ ...newTraining, location: value })}
                >
                  <SelectTrigger className="mt-1 bg-input text-foreground border-border">
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent className="bg-card text-foreground border-border">
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="conference_room_a">Conference Room A</SelectItem>
                    <SelectItem value="conference_room_b">Conference Room B</SelectItem>
                    <SelectItem value="training_room">Training Room</SelectItem>
                    <SelectItem value="offsite">Offsite Location</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              {isEditingTraining && (
                <Button
                  variant="outline"
                  onClick={cancelEditing}
                  className="border-border text-foreground hover:bg-accent"
                >
                  Cancel
                </Button>
              )}
              <Button
                onClick={isEditingTraining ? handleUpdateTraining : handleAddTraining}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isEditingTraining ? 'Update Training' : 'Create Training'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </AdminProtection>

      {/* Enrollment Form */}
      <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Enroll Employees</CardTitle>
          <CardDescription className="text-muted-foreground">
            Add employees to training programs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-sm font-medium">Training Program</Label>
              <Select
                value={enrollmentData.trainingId}
                onValueChange={value => setEnrollmentData({ ...enrollmentData, trainingId: value })}
              >
                <SelectTrigger className="mt-1 bg-input text-foreground border-border">
                  <SelectValue placeholder="Select training" />
                </SelectTrigger>
                <SelectContent className="bg-card text-foreground border-border">
                  {trainings
                    .filter(t => t.status !== 'completed' && t.status !== 'cancelled')
                    .map(training => (
                      <SelectItem key={training.id} value={training.id}>
                        {training.title} ({training.status === 'upcoming' ? 'Upcoming' : 'In Progress'})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium">Employee</Label>
              <Select
                value={enrollmentData.employeeId}
                onValueChange={value => setEnrollmentData({ ...enrollmentData, employeeId: value })}
                disabled={!enrollmentData.trainingId}
              >
                <SelectTrigger className="mt-1 bg-input text-foreground border-border">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent className="bg-card text-foreground border-border">
                  {employees
                    .filter(employee =>
                      enrollmentData.trainingId
                        ? !trainings
                          .find(t => t.id === enrollmentData.trainingId)
                          ?.enrolled_employees.some(e => e.employee_id === employee.id)
                        : true
                    )
                    .map(employee => (
                      <SelectItem key={employee.id} value={employee.id}>
                        {employee.name} ({employee.department})
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleEnrollEmployee}
                disabled={!enrollmentData.trainingId || !enrollmentData.employeeId}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <PlusCircle className="h-4 w-4 mr-2" /> Enroll
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trainings List */}
      <Card className="bg-card border border-border shadow-sm hover:shadow-md transition-shadow">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Training Programs</CardTitle>
          <CardDescription className="text-muted-foreground">
            Manage all training programs and track progress
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {trainings.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No training programs created yet
            </div>
          ) : (
            <div className="space-y-4">
              {trainings.map(training => (
                <Collapsible
                  key={training.id}
                  open={openTrainingId === training.id}
                  onOpenChange={open => setOpenTrainingId(open ? training.id : null)}
                  className="border border-border rounded-lg bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                        <BookOpen className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-medium text-lg">{training.title}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>
                            {format(new Date(training.start_date), 'MMM d, yyyy')} -{' '}
                            {format(new Date(training.end_date), 'MMM d, yyyy')}
                          </span>
                          {getStatusBadge(training.status)}
                          <span>• {training.enrolled_employees.length} enrolled</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEditingTraining(training)}
                        className="text-foreground hover:text-primary"
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowDeletePrompt(training.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        Delete
                      </Button>
                      {showDeletePrompt === training.id && (
                        <div className="absolute z-10 bg-card border border-border rounded-lg p-4 shadow-lg">
                          <p className="text-sm mb-2">Are you sure you want to delete this training program?</p>
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setShowDeletePrompt(null)}
                              className="border-border text-foreground hover:bg-accent"
                            >
                              Cancel
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteTraining(training.id)}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Confirm Delete
                            </Button>
                          </div>
                        </div>
                      )}
                      <CollapsibleTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-foreground hover:text-primary">
                          {openTrainingId === training.id ? (
                            <ChevronUp className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                        </Button>
                      </CollapsibleTrigger>
                    </div>
                  </div>
                  <AnimatePresence>
                    {isEditingTraining === training.id && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: -30 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: -30 }}
                        transition={{ duration: 0.3 }}
                        className="p-6 bg-background border-t border-border"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label className="text-sm font-medium">Title *</Label>
                            <Input
                              placeholder="Enter training title"
                              value={newTraining.title}
                              onChange={e => setNewTraining({ ...newTraining, title: e.target.value })}
                              className="mt-1 bg-input text-foreground border-border"
                            />
                          </div>
                          <div>
                            <Label className="text-sm font-medium">Trainer</Label>
                            <Input
                              placeholder="Enter trainer name"
                              value={newTraining.trainer}
                              onChange={e => setNewTraining({ ...newTraining, trainer: e.target.value })}
                              className="mt-1 bg-input text-foreground border-border"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">Description</Label>
                          <Input
                            placeholder="Enter training description"
                            value={newTraining.description}
                            onChange={e => setNewTraining({ ...newTraining, description: e.target.value })}
                            className="mt-1 bg-input text-foreground border-border"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <Label className="text-sm font-medium">Start Date *</Label>
                            <Input
                              type="date"
                              value={newTraining.startDate}
                              onChange={e => setNewTraining({ ...newTraining, startDate: e.target.value })}
                              className="mt-1 bg-input text-foreground border-border"
                            />
                          </div>
                          <div>
                            <Label className="text-sm font-medium">End Date *</Label>
                            <Input
                              type="date"
                              value={newTraining.endDate}
                              onChange={e => setNewTraining({ ...newTraining, endDate: e.target.value })}
                              className="mt-1 bg-input text-foreground border-border"
                            />
                          </div>
                          <div>
                            <Label className="text-sm font-medium">Location</Label>
                            <Select
                              value={newTraining.location}
                              onValueChange={value => setNewTraining({ ...newTraining, location: value })}
                            >
                              <SelectTrigger className="mt-1 bg-input text-foreground border-border">
                                <SelectValue placeholder="Select location" />
                              </SelectTrigger>
                              <SelectContent className="bg-card text-foreground border-border">
                                <SelectItem value="online">Online</SelectItem>
                                <SelectItem value="conference_room_a">Conference Room A</SelectItem>
                                <SelectItem value="conference_room_b">Conference Room B</SelectItem>
                                <SelectItem value="training_room">Training Room</SelectItem>
                                <SelectItem value="offsite">Offsite Location</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-4">
                          <Button
                            variant="outline"
                            onClick={cancelEditing}
                            className="border-border text-foreground hover:bg-accent"
                          >
                            Cancel
                          </Button>
                          <Button
                            onClick={handleUpdateTraining}
                            className="bg-primary text-primary-foreground hover:bg-primary/90"
                          >
                            Update Training
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <CollapsibleContent className="p-4 pt-0 border-t border-border">
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium mb-2 text-base">Description</h4>
                          <p className="text-sm text-muted-foreground">
                            {training.description || 'No description provided'}
                          </p>
                        </div>
                        <div>
                          <h4 className="font-medium mb-2 text-base">Details</h4>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div className="text-muted-foreground">Trainer:</div>
                            <div>{training.trainer || 'Not specified'}</div>
                            <div className="text-muted-foreground">Location:</div>
                            <div className="capitalize">{training.location.replace(/_/g, ' ')}</div>
                            <div className="text-muted-foreground">Status:</div>
                            <div>{getStatusBadge(training.status)}</div>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h4 className="font-medium mb-3 text-base">Training Timeline</h4>
                        <div className="space-y-4">
                          <div className="border border-border rounded-lg p-4 bg-card">
                            <h5 className="font-medium mb-3 text-sm">
                              {editingTimelineItem ? 'Edit Timeline Item' : 'Add New Timeline Item'}
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <Label className="text-sm font-medium">Title *</Label>
                                <Input
                                  placeholder="Enter title"
                                  value={newTimelineItem.title}
                                  onChange={e =>
                                    setNewTimelineItem({ ...newTimelineItem, title: e.target.value })
                                  }
                                  className="mt-1 bg-input text-foreground border-border"
                                />
                              </div>
                              <div>
                                <Label className="text-sm font-medium">Date *</Label>
                                <Input
                                  type="date"
                                  value={newTimelineItem.date}
                                  onChange={e =>
                                    setNewTimelineItem({ ...newTimelineItem, date: e.target.value })
                                  }
                                  className="mt-1 bg-input text-foreground border-border"
                                />
                              </div>
                            </div>
                            <div className="mt-4">
                              <Label className="text-sm font-medium">Description</Label>
                              <Input
                                placeholder="Enter description"
                                value={newTimelineItem.description}
                                onChange={e =>
                                  setNewTimelineItem({
                                    ...newTimelineItem,
                                    description: e.target.value,
                                  })
                                }
                                className="mt-1 bg-input text-foreground border-border"
                              />
                            </div>
                            <div className="flex justify-end gap-2 mt-4">
                              {editingTimelineItem && (
                                <Button
                                  variant="outline"
                                  onClick={cancelEditingTimelineItem}
                                  className="border-border text-foreground hover:bg-accent"
                                >
                                  Cancel
                                </Button>
                              )}
                              <Button
                                onClick={() =>
                                  editingTimelineItem
                                    ? handleUpdateTimelineItem(training.id, editingTimelineItem)
                                    : handleAddTimelineItem(training.id)
                                }
                                disabled={!newTimelineItem.title || !newTimelineItem.date}
                                className="bg-primary text-primary-foreground hover:bg-primary/90"
                              >
                                {editingTimelineItem ? 'Update Item' : 'Add Item'}
                              </Button>
                            </div>
                          </div>

                          {training.timeline.length > 0 ? (
                            <div className="border-l-2 border-border pl-4 space-y-4">
                              {training.timeline.map(item => (
                                <div key={item.id} className="relative">
                                  <div
                                    className={cn(
                                      'absolute -left-4 top-2 h-3 w-3 rounded-full border-2',
                                      item.is_completed
                                        ? 'bg-primary border-primary'
                                        : 'bg-background border-muted-foreground'
                                    )}
                                  />
                                  <div className="pl-4">
                                    <div className="flex items-center justify-between">
                                      <h5 className="font-medium text-sm">{item.title}</h5>
                                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Calendar className="h-3 w-3" />
                                        {format(new Date(item.date), 'MMM d, yyyy')}
                                        <div className="flex gap-1">
                                          {!item.is_completed && training.status === 'in_progress' && (
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              onClick={() => handleCompleteTimelineItem(training.id, item.id)}
                                              className="border-border text-foreground hover:bg-accent"
                                            >
                                              <CheckCircle className="h-3 w-3 mr-1" /> Complete
                                            </Button>
                                          )}
                                          {item.is_completed && (
                                            <Badge
                                              variant="outline"
                                              className="gap-1 border-border text-foreground"
                                            >
                                              <CheckCircle className="h-3 w-3" /> Completed
                                            </Badge>
                                          )}
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => startEditingTimelineItem(training.id, item)}
                                            className="text-foreground hover:text-primary"
                                          >
                                            Edit
                                          </Button>
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleDeleteTimelineItem(training.id, item.id)}
                                            className="text-red-500 hover:text-red-700"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">{item.description}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-muted-foreground">
                              No timeline items added
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="font-medium mb-3 text-base">Enrolled Employees</h4>
                        {training.enrolled_employees.length > 0 ? (
                          <Table className="bg-card">
                            <TableHeader>
                              <TableRow className="border-border hover:bg-accent/50">
                                <TableHead className="text-foreground">Employee</TableHead>
                                <TableHead className="text-foreground">Department</TableHead>
                                <TableHead className="text-foreground">Progress</TableHead>
                                <TableHead className="text-foreground">Actions</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {training.enrolled_employees.map(enrollment => {
                                const employee = employees.find(e => e.id === enrollment.employee_id);
                                return employee ? (
                                  <TableRow
                                    key={enrollment.employee_id}
                                    className="border-border hover:bg-accent/50"
                                  >
                                    <TableCell className="font-medium text-foreground">
                                      {employee.name}
                                      {enrollment.completion_date && (
                                        <Badge
                                          variant="outline"
                                          className="ml-2 border-border text-foreground"
                                        >
                                          Completed
                                        </Badge>
                                      )}
                                    </TableCell>
                                    <TableCell className="text-foreground">{employee.department}</TableCell>
                                    <TableCell>
                                      <div className="flex items-center gap-2">
                                        <Progress
                                          value={enrollment.progress}
                                          className="h-2 bg-background"
                                        />
                                        <span className="text-sm text-foreground">
                                          {enrollment.progress}%
                                        </span>
                                      </div>
                                    </TableCell>
                                    <TableCell className="flex gap-2 relative">
                                      {training.status === 'in_progress' && !enrollment.completion_date && (
                                        <Select
                                          value={enrollment.progress.toString()}
                                          onValueChange={value =>
                                            handleUpdateProgress(
                                              training.id,
                                              enrollment.employee_id,
                                              parseInt(value)
                                            )
                                          }
                                        >
                                          <SelectTrigger className="w-[120px] bg-input text-foreground border-border">
                                            <SelectValue placeholder="Update progress" />
                                          </SelectTrigger>
                                          <SelectContent className="bg-card text-foreground border-border">
                                            <SelectItem value="0">0%</SelectItem>
                                            <SelectItem value="25">25%</SelectItem>
                                            <SelectItem value="50">50%</SelectItem>
                                            <SelectItem value="75">75%</SelectItem>
                                            <SelectItem value="100">100%</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      )}
                                      <Button
                                        variant="destructive"
                                        size="sm"
                                        onClick={() =>
                                          setShowUnenrollPrompt({
                                            trainingId: training.id,
                                            employeeId: enrollment.employee_id,
                                          })
                                        }
                                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      >
                                        Unenroll
                                      </Button>
                                      {showUnenrollPrompt &&
                                        showUnenrollPrompt.trainingId === training.id &&
                                        showUnenrollPrompt.employeeId === enrollment.employee_id && (
                                          <div className="absolute z-10 bg-card border border-border rounded-lg p-4 shadow-lg right-0 top-full mt-2">
                                            <p className="text-sm mb-2">
                                              Are you sure you want to unenroll {employee.name} from this training?
                                            </p>
                                            <div className="flex justify-end gap-2">
                                              <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setShowUnenrollPrompt(null)}
                                                className="border-border text-foreground hover:bg-accent"
                                              >
                                                Cancel
                                              </Button>
                                              <Button
                                                variant="destructive"
                                                size="sm"
                                                onClick={() =>
                                                  handleUnenrollEmployee(training.id, enrollment.employee_id)
                                                }
                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                              >
                                                Confirm Unenroll
                                              </Button>
                                            </div>
                                          </div>
                                        )}
                                    </TableCell>
                                  </TableRow>
                                ) : null;
                              })}
                            </TableBody>
                          </Table>
                        ) : (
                          <div className="text-center py-4 text-muted-foreground">
                            No employees enrolled in this training
                          </div>
                        )}
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
