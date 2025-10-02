import { useState, useEffect } from "react";
import { supabase } from "@/utils/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface Attendance {
  id: string;
  date: string;
  status: string;
  check_in?: string;
  check_out?: string;
  reason?: string;
}

interface AttendanceSectionProps {
  employeeId: string;
}

export const AttendanceSection = ({ employeeId }: AttendanceSectionProps) => {
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAttendance();
  }, [employeeId]);

  const fetchAttendance = async () => {
    try {
      const { data, error } = await supabase
        .from('attendance')
        .select('*')
        .eq('employee_id', employeeId)
        .order('date', { ascending: false })
        .limit(30);

      if (error) throw error;
      setAttendance(data || []);
    } catch (error) {
      console.error('Error fetching attendance:', error);
      toast.error('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return 'bg-green-100 text-green-800';
      case 'absent': return 'bg-red-100 text-red-800';
      case 'late': return 'bg-orange-100 text-orange-800';
      case 'half_day': return 'bg-blue-100 text-blue-800';
      case 'on_leave': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <div className="animate-pulse">Loading attendance...</div>;
  }

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Attendance History</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {attendance.map((record) => (
          <Card key={record.id}>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="text-base">
                  {new Date(record.date).toLocaleDateString()}
                </CardTitle>
                <Badge className={getStatusColor(record.status)}>
                  {record.status.replace('_', ' ')}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                {record.check_in && (
                  <div>Check-in: {new Date(record.check_in).toLocaleTimeString()}</div>
                )}
                {record.check_out && (
                  <div>Check-out: {new Date(record.check_out).toLocaleTimeString()}</div>
                )}
                {record.reason && (
                  <div className="text-muted-foreground">Reason: {record.reason}</div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};