
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Calendar, Clock, FileText, Trash2, Eye, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";

interface LeaveRequest {
  id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  created_at: string;
  reviewed_at: string | null;
  review_notes: string | null;
  leave_types: {
    name: string;
  };
  reviewed_by_employee?: {
    first_name: string;
    last_name: string;
  };
}

export const LeaveRequestHistory = () => {
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const fetchLeaveRequests = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!employee) return;

      const { data, error } = await supabase
        .from('leave_requests')
        .select(`
          id,
          start_date,
          end_date,
          reason,
          status,
          created_at,
          reviewed_at,
          review_notes,
          leave_types (name),
          reviewed_by_employee:employees!leave_requests_reviewed_by_fkey (
            first_name,
            last_name
          )
        `)
        .eq('employee_id', employee.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setLeaveRequests(
        (data || []).map((item: any) => ({
          ...item,
          leave_types: Array.isArray(item.leave_types) ? item.leave_types[0] : item.leave_types,
          reviewed_by_employee: Array.isArray(item.reviewed_by_employee) ? item.reviewed_by_employee[0] : item.reviewed_by_employee,
        }))
      );
    } catch (error) {
      console.error('Error fetching leave requests:', error);
      toast.error('Failed to load leave requests');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    try {
      const { error } = await supabase
        .from('leave_requests')
        .delete()
        .eq('id', requestId);

      if (error) throw error;

      toast.success('Leave request deleted successfully');
      fetchLeaveRequests();
    } catch (error: any) {
      console.error('Error deleting leave request:', error);
      toast.error('Failed to delete leave request: ' + (error.message || 'Unknown error'));
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'rejected':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400';
    }
  };

  const calculateLeaveDays = (startDate: string, endDate: string): number => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const timeDiff = end.getTime() - start.getTime();
    return Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          <span>Loading your leave requests...</span>
        </CardContent>
      </Card>
    );
  }

  if (leaveRequests.length === 0) {
    return (
      <Card>
        <CardContent className="text-center p-6">
          <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Leave Requests</h3>
          <p className="text-muted-foreground">You haven&apos;t submitted any leave requests yet.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Your Leave Requests</h2>
        <span className="text-sm text-muted-foreground">
          {leaveRequests.length} request{leaveRequests.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="grid gap-4">
        {leaveRequests.map((request) => (
          <Card key={request.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <CardTitle className="text-lg flex items-center space-x-2">
                    <span>{request.leave_types.name}</span>
                    <Badge className={getStatusColor(request.status)}>
                      {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="flex items-center space-x-4">
                    <span className="flex items-center space-x-1">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {format(new Date(request.start_date), 'MMM dd, yyyy')} - {format(new Date(request.end_date), 'MMM dd, yyyy')}
                      </span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Clock className="h-4 w-4" />
                      <span>{calculateLeaveDays(request.start_date, request.end_date)} day{calculateLeaveDays(request.start_date, request.end_date) !== 1 ? 's' : ''}</span>
                    </span>
                  </CardDescription>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedRequest(request)}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Button>
                  {request.status === 'pending' && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="text-destructive hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Leave Request</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete this leave request? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteRequest(request.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Reason:</p>
                  <p className="text-sm">{request.reason}</p>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Submitted: {format(new Date(request.created_at), 'MMM dd, yyyy')}</span>
                  {request.reviewed_at && (
                    <span>Reviewed: {format(new Date(request.reviewed_at), 'MMM dd, yyyy')}</span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Request Detail Modal */}
      {selectedRequest && (
        <AlertDialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
          <AlertDialogContent className="max-w-2xl">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center space-x-2">
                <span>{selectedRequest.leave_types.name} Request</span>
                <Badge className={getStatusColor(selectedRequest.status)}>
                  {selectedRequest.status.charAt(0).toUpperCase() + selectedRequest.status.slice(1)}
                </Badge>
              </AlertDialogTitle>
            </AlertDialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Start Date</p>
                  <p>{format(new Date(selectedRequest.start_date), 'PPPP')}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">End Date</p>
                  <p>{format(new Date(selectedRequest.end_date), 'PPPP')}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Duration</p>
                <p>{calculateLeaveDays(selectedRequest.start_date, selectedRequest.end_date)} day{calculateLeaveDays(selectedRequest.start_date, selectedRequest.end_date) !== 1 ? 's' : ''}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Reason</p>
                <p className="whitespace-pre-wrap">{selectedRequest.reason}</p>
              </div>
              {selectedRequest.review_notes && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Review Notes</p>
                  <p className="whitespace-pre-wrap">{selectedRequest.review_notes}</p>
                </div>
              )}
              {selectedRequest.reviewed_by_employee && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Reviewed By</p>
                  <p>{selectedRequest.reviewed_by_employee.first_name} {selectedRequest.reviewed_by_employee.last_name}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4 text-sm text-muted-foreground">
                <div>
                  <p className="font-medium">Submitted</p>
                  <p>{format(new Date(selectedRequest.created_at), 'PPpp')}</p>
                </div>
                {selectedRequest.reviewed_at && (
                  <div>
                    <p className="font-medium">Reviewed</p>
                    <p>{format(new Date(selectedRequest.reviewed_at), 'PPpp')}</p>
                  </div>
                )}
              </div>
            </div>
            <AlertDialogFooter>
              <AlertDialogAction onClick={() => setSelectedRequest(null)}>
                Close
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
};

