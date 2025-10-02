
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Clock, TrendingUp } from 'lucide-react';
import { supabase } from "@/utils/supabase/client";
import { toast } from "sonner";

interface LeaveBalance {
  id: string;
  balance_days: number;
  year: number;
  leave_types: {
    name: string;
    max_days: number;
  };
}

interface LeaveStats {
  total_used: number;
  pending_requests: number;
  approved_this_year: number;
}

export const LeaveBalanceCard = () => {
  const [leaveBalances, setLeaveBalances] = useState<LeaveBalance[]>([]);
  const [leaveStats, setLeaveStats] = useState<LeaveStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchLeaveData();
  }, []);

  const fetchLeaveData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!employee) return;

      const currentYear = new Date().getFullYear();

      // Fetch leave balances
      const { data: balances, error: balanceError } = await supabase
        .from('leave_balances')
        .select(`
          id,
          balance_days,
          year,
          leave_types (name, max_days)
        `)
        .eq('employee_id', employee.id)
        .eq('year', currentYear);

      if (balanceError) throw balanceError;

      // Fetch leave statistics
      const { data: requests, error: requestError } = await supabase
        .from('leave_requests')
        .select('status, start_date, end_date')
        .eq('employee_id', employee.id)
        .gte('start_date', `${currentYear}-01-01`)
        .lte('end_date', `${currentYear}-12-31`);

      if (requestError) throw requestError;

      // Calculate statistics
      const stats = {
        total_used: 0,
        pending_requests: 0,
        approved_this_year: 0,
      };

      requests?.forEach((request) => {
        const days = calculateLeaveDays(request.start_date, request.end_date);
        
        if (request.status === 'approved') {
          stats.approved_this_year += days;
          stats.total_used += days;
        } else if (request.status === 'pending') {
          stats.pending_requests += days;
        }
      });

      setLeaveBalances(
        (balances || []).map((balance) => ({
          ...balance,
          leave_types: Array.isArray(balance.leave_types)
            ? balance.leave_types[0]
            : balance.leave_types,
        })) as LeaveBalance[]
      );
      setLeaveStats(stats);
    } catch (error) {
      console.error('Error fetching leave data:', error);
      toast.error('Failed to load leave balance information');
    } finally {
      setIsLoading(false);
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
          <div className="animate-pulse flex space-x-4 w-full">
            <div className="rounded-full bg-muted h-12 w-12"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalAvailable = leaveBalances.reduce((sum, balance) => sum + balance.balance_days, 0);
  const totalAllocation = leaveBalances.reduce((sum, balance) => sum + balance.leave_types.max_days, 0);
  const usagePercentage = totalAllocation > 0 ? ((totalAllocation - totalAvailable) / totalAllocation) * 100 : 0;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Overview Card */}
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <CalendarDays className="h-5 w-5" />
            <span>Leave Balance Overview</span>
          </CardTitle>
          <CardDescription>
            Your leave balance for {new Date().getFullYear()}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Total Usage</span>
              <span className="text-sm text-muted-foreground">
                {totalAllocation - totalAvailable} of {totalAllocation} days used
              </span>
            </div>
            <Progress value={usagePercentage} className="w-full" />
          </div>
          
          <div className="grid grid-cols-3 gap-4 pt-2">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{totalAvailable}</p>
              <p className="text-xs text-muted-foreground">Available</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-600">{leaveStats?.pending_requests || 0}</p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">{leaveStats?.approved_this_year || 0}</p>
              <p className="text-xs text-muted-foreground">Used</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center space-x-2">
            <TrendingUp className="h-4 w-4" />
            <span>This Year</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{leaveStats?.approved_this_year || 0}</div>
          <p className="text-xs text-muted-foreground">Days taken</p>
          <Badge variant="secondary" className="mt-2">
            {usagePercentage.toFixed(0)}% used
          </Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center space-x-2">
            <Clock className="h-4 w-4" />
            <span>Pending</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{leaveStats?.pending_requests || 0}</div>
          <p className="text-xs text-muted-foreground">Days pending</p>
          <Badge variant="outline" className="mt-2">
            Awaiting approval
          </Badge>
        </CardContent>
      </Card>

      {/* Detailed Balance Breakdown */}
      {leaveBalances.length > 0 && (
        <Card className="md:col-span-2 lg:col-span-4">
          <CardHeader>
            <CardTitle>Leave Type Breakdown</CardTitle>
            <CardDescription>
              Detailed breakdown by leave type
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {leaveBalances.map((balance) => {
                const used = balance.leave_types.max_days - balance.balance_days;
                const percentage = (used / balance.leave_types.max_days) * 100;
                
                return (
                  <div key={balance.id} className="p-3 border rounded-lg space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{balance.leave_types.name}</span>
                      <Badge variant="outline">
                        {balance.balance_days} left
                      </Badge>
                    </div>
                    <Progress value={percentage} className="w-full h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{used} used</span>
                      <span>{balance.leave_types.max_days} total</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
