"use client"
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, Clock, FileText } from 'lucide-react';
import { LeaveRequestForm } from '@/components/leave/LeaveRequestForm';
import { LeaveRequestHistory } from '@/components/leave/LeaveRequestHistory';
import { LeaveBalanceCard } from '@/components/leave/LeaveBalanceCard';

const Leave = () => {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleLeaveSubmitted = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-3">
          <CalendarDays className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Leave Management</h1>
            <p className="text-muted-foreground">Request time off and manage your leave balance</p>
          </div>
        </div>

        {/* Leave Balance Overview */}
        <LeaveBalanceCard key={refreshTrigger} />

        {/* Main Content */}
        <Tabs defaultValue="request" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
            <TabsTrigger value="request" className="flex items-center space-x-2">
              <FileText className="h-4 w-4" />
              <span>New Request</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center space-x-2">
              <Clock className="h-4 w-4" />
              <span>My Requests</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="request" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Submit Leave Request</CardTitle>
                <CardDescription>
                  Fill out the form below to request time off
                </CardDescription>
              </CardHeader>
              <CardContent>
                <LeaveRequestForm onSuccess={handleLeaveSubmitted} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <LeaveRequestHistory key={refreshTrigger} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Leave;
