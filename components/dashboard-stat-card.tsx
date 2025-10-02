
import React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LucideIcon } from "lucide-react"

interface DashboardStatCardProps {
  title: string
  value: string | number
  subtext: string
  change?: string
  icon: LucideIcon
  colorScheme?: string
}

const colorSchemes = [
  "bg-gradient-to-br from-blue-500/10 to-blue-600/20 border-blue-200 dark:border-blue-800",
  "bg-gradient-to-br from-green-500/10 to-green-600/20 border-green-200 dark:border-green-800", 
  "bg-gradient-to-br from-purple-500/10 to-purple-600/20 border-purple-200 dark:border-purple-800",
  "bg-gradient-to-br from-orange-500/10 to-orange-600/20 border-orange-200 dark:border-orange-800",
  "bg-gradient-to-br from-pink-500/10 to-pink-600/20 border-pink-200 dark:border-pink-800",
  "bg-gradient-to-br from-teal-500/10 to-teal-600/20 border-teal-200 dark:border-teal-800",
  "bg-gradient-to-br from-red-500/10 to-red-600/20 border-red-200 dark:border-red-800",
  "bg-gradient-to-br from-indigo-500/10 to-indigo-600/20 border-indigo-200 dark:border-indigo-800",
]

export function DashboardStatCard({ 
  title, 
  value, 
  subtext, 
  change, 
  icon: Icon, 
  colorScheme 
}: DashboardStatCardProps) {
  // Use provided colorScheme or random one
  const scheme = colorScheme || colorSchemes[Math.floor(Math.random() * colorSchemes.length)]
  
  return (
    <Card className={`hover:shadow-md transition-all duration-300 ${scheme}`}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{subtext}</p>
        {change && (
          <p className="text-xs text-green-600 mt-1">{change}</p>
        )}
      </CardContent>
    </Card>
  )
}
