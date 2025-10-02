import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";
//our addditional imports
import { CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
// End our additional imports

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// interface for onleave notification
interface OnLeaveNotificationCardProps {
  employeeName: string;
  employeeRole: string;
  avatarUrl?: string;
  leaveType: "Annual" | "Sick" | "Emergency" | "Unpaid";
  startDate: string;
  endDate: string;
  daysTotal: number;
  status?: "Pending" | "Approved" | "Rejected";
}
// export interface OnLeaveNotification {

export function SectionCards() {
  const tempData = {
    males: 310,
    females: 210,
    averageAges: 33,
    growthRate: 4.5,
    staffPerDepartment: 177,
   
  };
  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <OnLeaveNotificationCard
  employeeName="Sarah Johnson"
  employeeRole="UX Designer"
  leaveType="Annual"
  startDate="Jun 15"
  endDate="Jun 18"
  daysTotal={4}
  status="Pending"
/>
  
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Males</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {tempData.males}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              +12.5%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Trending up this month <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Visitors for the last 6 months
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Females</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {tempData.females}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingDown />
              -20%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Down 20% this period <IconTrendingDown className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Acquisition needs attention
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Average Ages</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            33
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              +12.5%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Strong user retention <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">Engagement exceed targets</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Growth Rate</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            4.5%
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              +4.5%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Steady performance increase <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">Meets growth projections</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Number of Staff per Department</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {tempData.staffPerDepartment}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              +5.0%
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Data as of June 3rd 2025 <IconTrendingUp className="size-4" />
          </div>
          <div className="text-muted-foreground">
            Reflects current staffing across all Departments
          </div>
        </CardFooter>
      </Card>
    </div>

  );
}
 // Start of of onleave notification export function

export function OnLeaveNotificationCard({
  employeeName,
  employeeRole,
  avatarUrl,
  leaveType,
  startDate,
  endDate,
  daysTotal,
  status = "Pending",
}: OnLeaveNotificationCardProps) {
  return (
    <Card className="w-full max-w-md hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-start gap-4 pb-3">
        <Avatar className="mt-1">
          <AvatarImage src={avatarUrl} />
          <AvatarFallback>{employeeName.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="space-y-1">
          <CardTitle className="text-lg">{employeeName}</CardTitle>
          <CardDescription>{employeeRole}</CardDescription>
        </div>
        <Badge 
          variant={
            status === "Approved" ? "default" : 
            status === "Rejected" ? "destructive" : "secondary"
          }
          className="ml-auto"
        >
          {status}
        </Badge>
      </CardHeader>
      
      <CardContent className="grid gap-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Leave Type</span>
          <Badge variant={leaveType === "Sick" ? "destructive" : "outline"}>
            {leaveType}
          </Badge>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Dates</span>
          <span>{startDate} - {endDate}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Duration</span>
          <span>{daysTotal} day{daysTotal > 1 ? "s" : ""}</span>
        </div>
      </CardContent>

      <CardFooter className="flex justify-end gap-2 pt-3">
        <Button variant="outline" size="sm">
          Details
        </Button>
        {status === "Pending" && (
          <Button size="sm">Approve</Button>
        )}
      </CardFooter>
    </Card>
  );
}    

    //end of onleave notification export function
