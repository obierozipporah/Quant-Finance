
import React from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell, Calendar, FileText } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface NotificationItem {
  id: string
  type: string
  message: string
  created_at: string
  read: boolean
}

interface BirthdayNotification {
  id: string
  first_name: string
  last_name: string
  date_of_birth: string
  photo_url?: string
  departments?: { name: string }
  daysUntil: number
}

interface NotificationDrawerProps {
  notifications: NotificationItem[]
  birthdayNotifications: BirthdayNotification[]
  unreadCount: number
}

export function NotificationDrawer({ 
  notifications, 
  birthdayNotifications, 
  unreadCount 
}: NotificationDrawerProps) {
  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'leave_request':
        return <FileText className="h-4 w-4" />
      case 'birthday':
        return <Calendar className="h-4 w-4" />
      default:
        return <Bell className="h-4 w-4" />
    }
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0" variant="destructive">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[540px]">
        <SheetHeader>
          <SheetTitle>Notifications</SheetTitle>
          <SheetDescription>
            Stay updated with the latest activities and alerts
          </SheetDescription>
        </SheetHeader>
        
        <div className="mt-6 space-y-6">
          {/* Birthday Notifications */}
          {birthdayNotifications.length > 0 && (
            <div>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Upcoming Birthdays
              </h3>
              <div className="space-y-3">
                {birthdayNotifications.map((birthday) => (
                  <div key={birthday.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={birthday.photo_url} />
                      <AvatarFallback>
                        {birthday.first_name.charAt(0)}
                        {birthday.last_name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {birthday.first_name} {birthday.last_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {birthday.departments?.name}
                      </p>
                    </div>
                    <Badge variant={birthday.daysUntil === 0 ? "default" : "outline"}>
                      {birthday.daysUntil === 0 ? "Today!" : `${birthday.daysUntil}d`}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* General Notifications */}
          {notifications.length > 0 && (
            <div>
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Bell className="h-4 w-4" />
                Recent Activity
              </h3>
              <div className="space-y-3">
                {notifications.map((notification) => (
                  <div key={notification.id} className="flex items-start space-x-3 p-3 border rounded-lg">
                    <div className="mt-1">
                      {getNotificationIcon(notification.type)}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm">{notification.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(notification.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="h-2 w-2 rounded-full bg-blue-500 mt-2" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {notifications.length === 0 && birthdayNotifications.length === 0 && (
            <div className="text-center text-muted-foreground py-8">
              <Bell className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No notifications</p>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
