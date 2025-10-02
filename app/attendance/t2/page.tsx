'use client';
import AdminProtection from "@/prot/prot";

import React, { useState, useMemo } from "react";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CalendarDays, Users, TrendingUp, Clock, Star, Trophy, UserCheck, UserX, MapPin, CalendarCheck2, X, FileText, Search, Filter, CheckSquare } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

// Types
interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  photo_url?: string;
  departments?: { name: string };
  positions?: { title: string };
  status?: string;
}

interface Attendance {
  id: string;
  status: string;
  check_in?: string;
  check_out?: string;
  absence_type?: string;
  reason?: string;
}

interface Branch {
  id: string;
  name: string;
  location: string;
}

// Components
const EmployeeCard = ({ employee, attendance, onMarkAttendance, selectedDate, isSelected, onToggleSelect, showSelection }: {
  employee: Employee;
  attendance?: Attendance;
  onMarkAttendance: () => void;
  selectedDate: Date;
  isSelected: boolean;
  onToggleSelect: (employeeId: string) => void;
  showSelection: boolean;
}) => {
  const isToday = format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
  const isPastDate = selectedDate < new Date(new Date().setHours(0, 0, 0, 0));

  const getStatusBadge = () => {
    if (!attendance) {
      return (
        <Badge variant="outline" className="text-muted-foreground">
          Not Marked
        </Badge>
      );
    }

    switch (attendance.status) {
      case 'present':
        return <Badge className="bg-green-500 hover:bg-green-600">Present</Badge>;
      case 'absent':
        return <Badge variant="destructive">Absent</Badge>;
      case 'late':
        return <Badge className="bg-amber-500 hover:bg-amber-600">Late</Badge>;
      case 'half_day':
        return <Badge className="bg-blue-500 hover:bg-blue-600">Half Day</Badge>;
      case 'on_leave':
        return <Badge className="bg-purple-500 hover:bg-purple-600">On Leave</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getInitials = () => {
    return `${employee.first_name[0]}${employee.last_name[0]}`.toUpperCase();
  };

  const handleCardClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (showSelection) {
      onToggleSelect(employee.id);
    } else {
      onMarkAttendance();
    }
  };

  const handleButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (showSelection) {
      onToggleSelect(employee.id);
    } else {
      onMarkAttendance();
    }
  };

  const handleCheckboxClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleSelect(employee.id);
  };

  return (
    <Card 
      className={`group cursor-pointer transition-all duration-200 hover:shadow-md ${
        isSelected ? 'ring-2 ring-primary border-primary' : ''
      } ${
        attendance?.status === 'present' 
          ? 'border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20' 
          : attendance?.status === 'absent'
          ? 'border-red-200 bg-red-50/50 dark:border-red-800 dark:bg-red-950/20'
          : attendance?.status === 'late'
          ? 'border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20'
          : attendance?.status === 'half_day'
          ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20'
          : attendance?.status === 'on_leave'
          ? 'border-purple-200 bg-purple-50/50 dark:border-purple-800 dark:bg-purple-950/20'
          : 'hover:border-primary/40'
      }`}
      onClick={handleCardClick}
    >
      <CardContent className="p-4">
        <div className="space-y-3">
          {/* Employee Header */}
          <div className="flex items-center gap-3">
            {showSelection && (
              <Checkbox
                checked={isSelected}
                onClick={handleCheckboxClick}
                className="z-10"
              />
            )}
            <Avatar className="h-12 w-12 border-2 border-background shadow-sm">
              <AvatarImage 
                src={employee.photo_url || '/placeholder.svg'} 
                alt={`${employee.first_name} ${employee.last_name}`}
                className="object-cover"
              />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {getInitials()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-sm leading-tight">
                {employee.first_name} {employee.last_name}
              </h3>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                <Users className="h-3 w-3" />
                {employee.positions?.title || 'No Position'}
              </p>
              {employee.departments?.name && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {employee.departments.name}
                </p>
              )}
            </div>
          </div>

          {/* Status Badge */}
          <div className="flex justify-between items-center">
            {getStatusBadge()}
            {attendance && attendance.status === 'present' && attendance.check_in && (
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {format(new Date(attendance.check_in), 'HH:mm')}
              </div>
            )}
          </div>

          {/* Absence Details */}
          {attendance && ['absent', 'on_leave', 'half_day'].includes(attendance.status) && (
            <div className="space-y-1">
              {attendance.absence_type && (
                <p className="text-xs text-muted-foreground">
                  Type: {attendance.absence_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </p>
              )}
              {attendance.reason && (
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {attendance.reason}
                </p>
              )}
            </div>
          )}

          {/* Action Button */}
          {!showSelection && (
            <Button
              variant={attendance ? "outline" : "default"}
              size="sm"
              onClick={handleButtonClick}
              className="w-full text-xs"
              disabled={!isToday && !isPastDate}
            >
              <CalendarCheck2 className="h-3 w-3 mr-1" />
              {attendance 
                ? 'Update Attendance'
                : 'Mark Attendance'
              }
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
    
  );
};

const AttendanceForm = ({ employeeId, date, onSubmit, onCancel }: {
  employeeId: string;
  date: Date;
  onSubmit: () => void;
  onCancel: () => void;
}) => {
  const [status, setStatus] = useState<string>("present");
  const [absenceType, setAbsenceType] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [checkInTime, setCheckInTime] = useState<string>(format(new Date(), 'HH:mm'));
  const [checkOutTime, setCheckOutTime] = useState<string>("");

  const queryClient = useQueryClient();

  // Fetch employee details
  const { data: employee } = useQuery({
    queryKey: ['employee', employeeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('*, departments!employees_department_id_fkey(name), positions!employees_position_id_fkey(title)')
        .eq('id', employeeId)
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  // Check existing attendance
  const { data: existingAttendance } = useQuery<Attendance | null>({
    queryKey: ['attendance', employeeId, date],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('employee_id', employeeId)
        .eq('date', format(date, 'yyyy-MM-dd'))
        .maybeSingle();
      
      if (error) throw error;
      return data;
    }
  });

  // Sync form state with fetched attendance data
  React.useEffect(() => {
    if (existingAttendance) {
      setStatus(existingAttendance.status);
      if (existingAttendance.check_in) {
        setCheckInTime(format(new Date(existingAttendance.check_in), 'HH:mm'));
      }
      if (existingAttendance.check_out) {
        setCheckOutTime(format(new Date(existingAttendance.check_out), 'HH:mm'));
      }
      if (existingAttendance.absence_type) {
        setAbsenceType(existingAttendance.absence_type);
      }
      if (existingAttendance.reason) {
        setReason(existingAttendance.reason);
      }
    }
  }, [existingAttendance]);

  // Submit attendance mutation
  const submitAttendance = useMutation({
    mutationFn: async () => {
      const attendanceData = {
        employee_id: employeeId,
        date: format(date, 'yyyy-MM-dd'),
        status,
        check_in: status === 'present' ? `${format(date, 'yyyy-MM-dd')}T${checkInTime}:00` : null,
        check_out: status === 'present' && checkOutTime ? `${format(date, 'yyyy-MM-dd')}T${checkOutTime}:00` : null,
        absence_type: ['absent', 'on_leave', 'half_day'].includes(status) ? absenceType : null,
        reason: ['absent', 'on_leave', 'half_day'].includes(status) ? reason : null,
      };

      if (existingAttendance) {
        const { error } = await supabase
          .from('attendance')
          .update(attendanceData)
          .eq('id', existingAttendance.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('attendance')
          .insert([attendanceData]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-stats'] });
      queryClient.invalidateQueries({ queryKey: ['top-performers'] });
      toast.success(`Attendance ${existingAttendance ? 'updated' : 'recorded'} successfully!`);
      onSubmit();
    },
    onError: (error: Error) => {
      toast.error("Failed to submit attendance: " + error.message);
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (['absent', 'on_leave', 'half_day'].includes(status) && !absenceType) {
      toast.error("Please select an absence type");
      return;
    }
    submitAttendance.mutate();
  };

  if (!employee) return null;

  return (
    <AdminProtection>
    <Card className="border-primary/20 shadow-lg">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarCheck2 className="h-5 w-5 text-primary" />
            Mark Attendance
          </div>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </CardTitle>
        <CardDescription>
          <div className="flex items-center gap-2 mt-2">
            <div className="flex items-center gap-2">
              <img
                src={employee.photo_url || '/placeholder.svg'}
                alt={`${employee.first_name} ${employee.last_name}`}
                className="w-8 h-8 rounded-full object-cover"
              />
              <div>
                <p className="font-medium">{employee.first_name} {employee.last_name}</p>
                <p className="text-xs text-muted-foreground">
                  {employee.positions?.title} • {employee.departments?.name}
                </p>
              </div>
            </div>
          </div>
          <Badge variant="outline" className="mt-2">
            {format(date, 'EEEE, MMM d, yyyy')}
          </Badge>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Status Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Attendance Status</Label>
            <RadioGroup 
              value={status} 
              onValueChange={setStatus} 
              className="grid grid-cols-2 gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="present" id="present" />
                <Label htmlFor="present" className="text-sm">Present</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="absent" id="absent" />
                <Label htmlFor="absent" className="text-sm">Absent</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="late" id="late" />
                <Label htmlFor="late" className="text-sm">Late</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="half_day" id="half_day" />
                <Label htmlFor="half_day" className="text-sm">Half Day</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="on_leave" id="on_leave" />
                <Label htmlFor="on_leave" className="text-sm">On Leave</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Present Fields */}
          {status === 'present' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="check-in" className="text-sm font-medium">Check In</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <input
                      type="time"
                      id="check-in"
                      value={checkInTime}
                      onChange={(e) => setCheckInTime(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-input rounded-md text-sm"
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="check-out" className="text-sm font-medium">Check Out (Optional)</Label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <input
                      type="time"
                      id="check-out"
                      value={checkOutTime}
                      onChange={(e) => setCheckOutTime(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 border border-input rounded-md text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Absent/Late/Half Day/On Leave Fields */}
          {['absent', 'late', 'half_day', 'on_leave'].includes(status) && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="absence-type" className="text-sm font-medium">Type</Label>
                <Select value={absenceType} onValueChange={setAbsenceType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sick">Sick</SelectItem>
                    <SelectItem value="vacation">Vacation</SelectItem>
                    <SelectItem value="personal">Personal</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="reason" className="text-sm font-medium">Additional Details (Optional)</Label>
                <div className="relative">
                  <FileText className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Textarea
                    id="reason"
                    placeholder="Enter additional details or reason..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="pl-10 min-h-[80px] resize-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              disabled={submitAttendance.isPending}
              className="flex-1"
            >
              {submitAttendance.isPending ? 'Submitting...' : 
               existingAttendance ? 'Update Attendance' : 'Mark Attendance'}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
    </AdminProtection>
  );
};

const AttendanceStats = ({ selectedDate, selectedBranch }: { selectedDate: Date; selectedBranch?: string }) => {
  const { data: stats, isLoading } = useQuery({
    queryKey: ['attendance-stats', selectedDate, selectedBranch],
    queryFn: async () => {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      
      let employeesQuery = supabase
        .from('employees')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active');

      // Filter by branch if selected
      if (selectedBranch && selectedBranch !== 'all') {
        const { data: branchEmployees } = await supabase
          .from('branch_employees')
          .select('employee_id')
          .eq('branch_id', selectedBranch);
        
        const employeeIds = branchEmployees?.map(be => be.employee_id) || [];
        employeesQuery = employeesQuery.in('id', employeeIds);
      }

      const { count: totalEmployees } = await employeesQuery;

      // Get attendance for the selected date
      let attendanceQuery = supabase
        .from('attendance')
        .select('status, employee_id')
        .eq('date', dateStr);

      if (selectedBranch && selectedBranch !== 'all') {
        const { data: branchEmployees } = await supabase
          .from('branch_employees')
          .select('employee_id')
          .eq('branch_id', selectedBranch);
        
        const employeeIds = branchEmployees?.map(be => be.employee_id) || [];
        attendanceQuery = attendanceQuery.in('employee_id', employeeIds);
      }

      const { data: attendance } = await attendanceQuery;

      const presentCount = attendance?.filter(a => a.status === 'present').length || 0;
      const absentCount = attendance?.filter(a => a.status === 'absent').length || 0;
      const lateCount = attendance?.filter(a => a.status === 'late').length || 0;
      const halfDayCount = attendance?.filter(a => a.status === 'half_day').length || 0;
      const onLeaveCount = attendance?.filter(a => a.status === 'on_leave').length || 0;
      const notMarkedCount = (totalEmployees || 0) - (attendance?.length || 0);

      return {
        total: totalEmployees || 0,
        present: presentCount,
        absent: absentCount,
        late: lateCount,
        halfDay: halfDayCount,
        onLeave: onLeaveCount,
        notMarked: notMarkedCount,
        attendanceRate: totalEmployees ? Math.round((presentCount / totalEmployees) * 100) : 0
      };
    }
  });

  const statCards = [
    {
      title: "Total Employees",
      value: stats?.total || 0,
      icon: Users,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-50 dark:bg-blue-950/20"
    },
    {
      title: "Present",
      value: stats?.present || 0,
      icon: UserCheck,
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-50 dark:bg-green-950/20"
    },
    {
      title: "Absent",
      value: stats?.absent || 0,
      icon: UserX,
      color: "text-red-600 dark:text-red-400",
      bgColor: "bg-red-50 dark:bg-red-950/20"
    },
    {
      title: "Not Marked",
      value: stats?.notMarked || 0,
      icon: Clock,
      color: "text-yellow-600 dark:text-yellow-400",
      bgColor: "bg-yellow-50 dark:bg-yellow-950/20"
    }
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6">
              <div className="flex items-center space-x-2">
                <div className="w-10 h-10 bg-muted animate-pulse rounded-full" />
                <div className="space-y-1">
                  <div className="h-4 bg-muted animate-pulse rounded w-16" />
                  <div className="h-6 bg-muted animate-pulse rounded w-8" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <AdminProtection>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <Card key={index} className="relative overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
                <div className={`p-3 rounded-full ${stat.bgColor}`}>
                  <Icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
              {index === 1 && stats && stats.total > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground">
                    Attendance Rate: {stats.attendanceRate}%
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
    </AdminProtection>
  );
};

const TopPerformers = () => {
  const { data: topPerformers, isLoading } = useQuery({
    queryKey: ['top-performers'],
    queryFn: async () => {
      // Get date range for last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      // Query to get top performers based on attendance percentage
      const { data, error } = await supabase.rpc('get_top_performers', {
        start_date: format(thirtyDaysAgo, 'yyyy-MM-dd'),
        end_date: format(new Date(), 'yyyy-MM-dd'),
        limit_count: 3
      });
      
      if (error) throw error;
      return data;
    }
  });

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  const getPerformanceColor = (percentage: number) => {
    if (percentage >= 95) return 'text-green-600 dark:text-green-400';
    if (percentage >= 85) return 'text-blue-600 dark:text-blue-400';
    return 'text-yellow-600 dark:text-yellow-400';
  };

  const getTrophyIcon = (index: number) => {
    const colors = [
      'text-yellow-500', // Gold
      'text-gray-400',   // Silver
      'text-amber-600'   // Bronze
    ];
    return <Trophy className={`h-4 w-4 ${colors[index]}`} />;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Top Performers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-10 h-10 bg-muted animate-pulse rounded-full" />
                <div className="flex-1 space-y-1">
                  <div className="h-4 bg-muted animate-pulse rounded w-24" />
                  <div className="h-3 bg-muted animate-pulse rounded w-16" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!topPerformers || topPerformers.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Top Performers
          </CardTitle>
          <CardDescription>
            Best attendance in the last 30 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <TrendingUp className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No attendance data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-primary">
          <Star className="h-5 w-5" />
          Top Performers
        </CardTitle>
        <CardDescription>
          Best attendance in the last 30 days
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {topPerformers.map((performer: any, index: number) => (
            <div
              key={performer.id}
              className="flex items-center gap-3 p-3 rounded-lg bg-background/60 border border-primary/10 hover:bg-background/80 transition-colors"
            >
              <div className="flex items-center gap-2">
                {getTrophyIcon(index)}
                <span className="text-sm font-medium text-muted-foreground">
                  #{index + 1}
                </span>
              </div>
              
              <Avatar className="h-10 w-10 border-2 border-background">
                <AvatarImage 
                  src={performer.photo_url || '/placeholder.svg'} 
                  alt={`${performer.first_name} ${performer.last_name}`}
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                  {getInitials(performer.first_name || '', performer.last_name || '')}
                </AvatarFallback>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-sm leading-tight">
                  {performer.first_name} {performer.last_name}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {performer.position_title} • {performer.department_name}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${getPerformanceColor(performer.attendance_percentage || 0)}`}
                  >
                    {performer.attendance_percentage}% Attendance
                  </Badge>
                </div>
              </div>
              
              <div className="text-right">
                <p className="text-sm font-semibold text-primary">
                  {performer.present_days}/{performer.total_days}
                </p>
                <p className="text-xs text-muted-foreground">days</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Bulk Operations Component
const BulkOperations = ({ selectedEmployees, selectedDate, onComplete, onCancel }: {
  selectedEmployees: string[];
  selectedDate: Date;
  onComplete: () => void;
  onCancel: () => void;
}) => {
  const [bulkAction, setBulkAction] = useState<'check_in' | 'check_out' | 'mark_present'>('mark_present');
  const [checkInTime, setCheckInTime] = useState<string>(format(new Date(), 'HH:mm'));
  const [checkOutTime, setCheckOutTime] = useState<string>(format(new Date(), 'HH:mm'));
  const queryClient = useQueryClient();

  const bulkMarkAttendance = useMutation({
    mutationFn: async () => {
      const dateStr = format(selectedDate, 'yyyy-MM-dd');
      
      if (bulkAction === 'mark_present') {
        // Mark as present with check-in
        const attendanceRecords = selectedEmployees.map(employeeId => ({
          employee_id: employeeId,
          date: dateStr,
          status: 'present',
          check_in: `${dateStr}T${checkInTime}:00`,
        }));

        // Check for existing records first
        const { data: existingRecords } = await supabase
          .from('attendance')
          .select('employee_id')
          .eq('date', dateStr)
          .in('employee_id', selectedEmployees);

        const existingEmployeeIds = existingRecords?.map(r => r.employee_id) || [];
        const newRecords = attendanceRecords.filter(record => 
          !existingEmployeeIds.includes(record.employee_id)
        );

        if (newRecords.length > 0) {
          const { error } = await supabase
            .from('attendance')
            .insert(newRecords);
          if (error) throw error;
        }

        return { 
          action: 'marked present',
          processed: newRecords.length, 
          skipped: existingEmployeeIds.length 
        };
      } else if (bulkAction === 'check_in') {
        // Update existing records with check-in time
        const { data: existingRecords } = await supabase
          .from('attendance')
          .select('id, employee_id')
          .eq('date', dateStr)
          .in('employee_id', selectedEmployees);

        if (existingRecords && existingRecords.length > 0) {
          const updates = existingRecords.map(record => ({
            id: record.id,
            check_in: `${dateStr}T${checkInTime}:00`,
            status: 'present'
          }));

          for (const update of updates) {
            const { error } = await supabase
              .from('attendance')
              .update({ check_in: update.check_in, status: update.status })
              .eq('id', update.id);
            if (error) throw error;
          }

          return { 
            action: 'checked in',
            processed: existingRecords.length, 
            skipped: selectedEmployees.length - existingRecords.length 
          };
        }

        return { action: 'checked in', processed: 0, skipped: selectedEmployees.length };
      } else if (bulkAction === 'check_out') {
        // Update existing records with check-out time
        const { data: existingRecords } = await supabase
          .from('attendance')
          .select('id, employee_id')
          .eq('date', dateStr)
          .in('employee_id', selectedEmployees);

        if (existingRecords && existingRecords.length > 0) {
          for (const record of existingRecords) {
            const { error } = await supabase
              .from('attendance')
              .update({ check_out: `${dateStr}T${checkOutTime}:00` })
              .eq('id', record.id);
            if (error) throw error;
          }

          return { 
            action: 'checked out',
            processed: existingRecords.length, 
            skipped: selectedEmployees.length - existingRecords.length 
          };
        }

        return { action: 'checked out', processed: 0, skipped: selectedEmployees.length };
      }
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      queryClient.invalidateQueries({ queryKey: ['attendance-stats'] });
      if (result) {
        toast.success(`${result.action} for ${result.processed} employees. ${result.skipped} employees skipped.`);
      }
      onComplete();
    },
    onError: (error: Error) => {
      toast.error("Failed to process bulk operation: " + error.message);
    }
  });

  const getActionButtonText = () => {
    if (bulkMarkAttendance.isPending) return 'Processing...';
    switch (bulkAction) {
      case 'mark_present': return 'Mark All as Present';
      case 'check_in': return 'Bulk Check In';
      case 'check_out': return 'Bulk Check Out';
      default: return 'Process';
    }
  };

  return (
    <Card className="border-primary/20 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckSquare className="h-5 w-5 text-primary" />
            Bulk Operations
          </div>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </CardTitle>
        <CardDescription>
          Bulk operations for {selectedEmployees.length} selected employees on {format(selectedDate, 'EEEE, MMM d, yyyy')}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Action Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Select Action</Label>
            <RadioGroup 
              value={bulkAction} 
              onValueChange={(value: 'check_in' | 'check_out' | 'mark_present') => setBulkAction(value)}
              className="grid grid-cols-1 gap-3"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="mark_present" id="mark_present" />
                <Label htmlFor="mark_present" className="text-sm">Mark as Present (with check-in)</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="check_in" id="check_in" />
                <Label htmlFor="check_in" className="text-sm">Update Check-in Time</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="check_out" id="check_out" />
                <Label htmlFor="check_out" className="text-sm">Update Check-out Time</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Time Input */}
          {(bulkAction === 'mark_present' || bulkAction === 'check_in') && (
            <div>
              <Label htmlFor="bulk-check-in" className="text-sm font-medium">Check-in Time</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  type="time"
                  id="bulk-check-in"
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-input rounded-md text-sm"
                />
              </div>
            </div>
          )}

          {bulkAction === 'check_out' && (
            <div>
              <Label htmlFor="bulk-check-out" className="text-sm font-medium">Check-out Time</Label>
              <div className="relative">
                <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <input
                  type="time"
                  id="bulk-check-out"
                  value={checkOutTime}
                  onChange={(e) => setCheckOutTime(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-input rounded-md text-sm"
                />
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={() => bulkMarkAttendance.mutate()}
              disabled={bulkMarkAttendance.isPending}
              className="flex-1"
            >
              {getActionButtonText()}
            </Button>
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Main Page Component
export default function AttendancePage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedEmployee, setSelectedEmployee] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [bulkMode, setBulkMode] = useState<boolean>(false);

  // Fetch branches
  const { data: branches } = useQuery<Branch[]>({
    queryKey: ['branches'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('branches')
        .select('id, name, location')
        .eq('is_active', true)
        .order('name');
      
      if (error) throw error;
      return data;
    }
  });

  // Fetch employees with branch filtering and search
  const { data: employees, isLoading: employeesLoading } = useQuery({
    queryKey: ['employees', selectedBranch, searchTerm],
    queryFn: async () => {
      let query = supabase
        .from('employees')
        .select('*, departments!employees_department_id_fkey(name), positions!employees_position_id_fkey(title)')
        .eq('status', 'active')
        .order('first_name');

      // Filter by search term
      if (searchTerm.trim()) {
        query = query.or(`first_name.ilike.%${searchTerm.trim()}%,last_name.ilike.%${searchTerm.trim()}%`);
      }

      let employeeData = [];
      
      if (selectedBranch && selectedBranch !== 'all') {
        // Get employees for specific branch
        const { data: branchEmployees } = await supabase
          .from('branch_employees')
          .select('employee_id')
          .eq('branch_id', selectedBranch);
        
        if (branchEmployees && branchEmployees.length > 0) {
          const employeeIds = branchEmployees.map(be => be.employee_id);
          const { data, error } = await query.in('id', employeeIds);
          if (error) throw error;
          employeeData = data || [];
        }
      } else {
        // Get all employees
        const { data, error } = await query;
        if (error) throw error;
        employeeData = data || [];
      }
      
      return employeeData;
    }
  });

  // Fetch attendance for selected date
  const { data: attendanceData, refetch: refetchAttendance } = useQuery({
    queryKey: ['attendance', selectedDate, selectedBranch],
    queryFn: async () => {
      let query = supabase
        .from('attendance')
        .select('*, employees!inner(first_name, last_name, photo_url)')
        .eq('date', format(selectedDate, 'yyyy-MM-dd'));

      if (selectedBranch && selectedBranch !== 'all') {
        const { data: branchEmployees } = await supabase
          .from('branch_employees')
          .select('employee_id')
          .eq('branch_id', selectedBranch);
        
        if (branchEmployees && branchEmployees.length > 0) {
          const employeeIds = branchEmployees.map(be => be.employee_id);
          query = query.in('employee_id', employeeIds);
        } else {
          return [];
        }
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    }
  });

  const handleAttendanceSubmit = () => {
    refetchAttendance();
    setSelectedEmployee(null);
  };

  const getAttendanceForEmployee = (employeeId: string) => {
    return attendanceData?.find(att => att.employee_id === employeeId);
  };

  const handleToggleSelect = (employeeId: string) => {
    setSelectedEmployees(prev => 
      prev.includes(employeeId) 
        ? prev.filter(id => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  const handleSelectAll = () => {
    if (employees) {
      const unselectedEmployees = employees.filter(emp => 
        !selectedEmployees.includes(emp.id) && !getAttendanceForEmployee(emp.id)
      );
      
      if (unselectedEmployees.length > 0) {
        setSelectedEmployees(prev => [
          ...prev, 
          ...unselectedEmployees.map(emp => emp.id)
        ]);
      } else {
        setSelectedEmployees([]);
      }
    }
  };

  const handleBulkComplete = () => {
    setSelectedEmployees([]);
    setBulkMode(false);
    refetchAttendance();
  };

  const filteredEmployees = useMemo(() => {
    if (!employees) return [];
    return employees;
  }, [employees]);

  const unselectedEmployeesCount = filteredEmployees.filter(emp => 
    !selectedEmployees.includes(emp.id) && !getAttendanceForEmployee(emp.id)
  ).length;

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Employee Attendance
          </h1>
          <p className="text-muted-foreground text-lg">
            Track daily attendance and monitor performance
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters & Bulk Operations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Branch Filter */}
              <div className="flex-1">
                <Label htmlFor="branch-filter" className="text-sm font-medium">Branch</Label>
                <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Branches</SelectItem>
                    {branches?.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.name} - {branch.location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Search Filter */}
              <div className="flex-1">
                <Label htmlFor="search" className="text-sm font-medium">Search Employee</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="search"
                    placeholder="Search by name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Bulk Operations */}
              <div className="flex flex-col gap-2">
                <Label className="text-sm font-medium">Bulk Operations</Label>
                <div className="flex gap-2">
                  <Button
                    variant={bulkMode ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setBulkMode(!bulkMode);
                      setSelectedEmployees([]);
                    }}
                  >
                    <CheckSquare className="h-4 w-4 mr-1" />
                    {bulkMode ? 'Exit Bulk' : 'Bulk Mode'}
                  </Button>
                  {bulkMode && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAll}
                    >
                      {unselectedEmployeesCount > 0 ? 'Select All' : 'Deselect All'}
                    </Button>
                  )}
                </div>
                {bulkMode && selectedEmployees.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {selectedEmployees.length} selected
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Top Stats */}
        <AttendanceStats selectedDate={selectedDate} selectedBranch={selectedBranch} />

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column - Calendar & Form */}
          <div className="lg:col-span-1 space-y-6">
            {/* Calendar Card */}
            <Card className="p-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarDays className="h-5 w-5" />
                  Select Date
                </CardTitle>
                <CardDescription>
                  Choose a date to view or record attendance
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    if (date) {
                      setSelectedDate(date);
                      setSelectedEmployee(null);
                      setSelectedEmployees([]);
                      setBulkMode(false);
                    }
                  }}
                  className="rounded-md border"
                />
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <p className="text-sm font-medium">Selected Date</p>
                  <p className="text-lg font-semibold text-primary">
                    {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Attendance Form */}
            {selectedEmployee && !bulkMode && (
              <AttendanceForm
                employeeId={selectedEmployee}
                date={selectedDate}
                onSubmit={handleAttendanceSubmit}
                onCancel={() => setSelectedEmployee(null)}
              />
            )}

            {/* Bulk Operations Form */}
            {bulkMode && selectedEmployees.length > 0 && (
              <BulkOperations
                selectedEmployees={selectedEmployees}
                selectedDate={selectedDate}
                onComplete={handleBulkComplete}
                onCancel={() => {
                  setSelectedEmployees([]);
                  setBulkMode(false);
                }}
              />
            )}

            {/* Top Performers */}
            <TopPerformers />
          </div>

          {/* Right Column - Employee Grid */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Employee Attendance - {format(selectedDate, 'MMM d, yyyy')}
                  {selectedBranch !== 'all' && branches && (
                    <Badge variant="outline" className="ml-2">
                      {branches.find(b => b.id === selectedBranch)?.name}
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>
                  {bulkMode 
                    ? 'Select employees to mark attendance in bulk'
                    : 'Click on an employee card or button to mark their attendance'
                  }
                  {searchTerm && (
                    <span className="block mt-1 text-primary">
                      Showing results for: "{searchTerm}"
                    </span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {employeesLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
                    ))}
                  </div>
                ) : filteredEmployees && filteredEmployees.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredEmployees.map((employee) => (
                      <EmployeeCard
                        key={employee.id}
                        employee={employee}
                        attendance={getAttendanceForEmployee(employee.id)}
                        onMarkAttendance={() => setSelectedEmployee(employee.id)}
                        selectedDate={selectedDate}
                        isSelected={selectedEmployees.includes(employee.id)}
                        onToggleSelect={handleToggleSelect}
                        showSelection={bulkMode}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">
                      {searchTerm ? `No employees found matching "${searchTerm}"` : 'No employees found'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}