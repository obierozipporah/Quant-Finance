"use client"

import {
  IconDots,
  IconFolder,
  IconBriefcase,         // Job Application Portal
  IconListCheck,
           // Application Tracking
  IconUserPlus,
  IconFileText,          // New Hire Onboarding
  IconShare3,
  IconHexagons,
  IconTrash,
  IconNews,
  IconChevronDown,
  IconChevronRight,
  type Icon,
} from "@tabler/icons-react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"; // Add this import if not already present
import { useState } from "react"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"

export function NavDocuments({
  items,
}: {
  items: {
    name: string
    url: string
    icon: Icon
  }[]
}) {
  const { isMobile } = useSidebar()
  const [isAIAnalyticsExpanded, setIsAIAnalyticsExpanded] = useState(false)

  return (
    <>
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel className="text-sm font-semibold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent" >Recruitment and Onboarding</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.name}>
            <SidebarMenuButton asChild>
              <a href={item.url}>
                <item.icon />
                <span>{item.name}</span>
              </a>
            </SidebarMenuButton>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuAction
                  showOnHover
                  className="data-[state=open]:bg-accent rounded-sm"
                >
                  <IconDots />
                  <span className="sr-only">More</span>
                </SidebarMenuAction>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className="w-24 rounded-lg"
                side={isMobile ? "bottom" : "right"}
                align={isMobile ? "end" : "start"}
              >
                <DropdownMenuItem>
                  <IconFolder />
                  <span>Open</span>
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <IconShare3 />
                  <span>Share</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive">
                  <IconTrash />
                  <span>Delete</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        ))}
        <SidebarMenuItem>
          <SidebarMenuButton asChild className="text-sidebar-foreground/70">
            <Link href="/recruitment/application_portal">
              <IconBriefcase className="text-sidebar-foreground/70" />
              <span>Job Application Portal</span>
            </Link>
          </SidebarMenuButton>
          <SidebarMenuButton asChild className="text-sidebar-foreground/70">
            <Link href="/recruitment/application_tracking">
              <IconListCheck className="text-sidebar-foreground/70" />
              <span>Application Tracking</span>
            </Link>
          </SidebarMenuButton>
          <SidebarMenuButton asChild className="text-sidebar-foreground/70">
            <Link href="/recruitment/onboarding">
              <IconUserPlus className="text-sidebar-foreground/70" />
              <span>New Hire Onboarding</span>
            </Link>
          </SidebarMenuButton>
          <SidebarMenuButton asChild className="text-sidebar-foreground/70">
            <Link href="/recruitment/reports">
              <IconNews  className="text-sidebar-foreground/70" />
              <span>Staff Induction Records</span>
            </Link>
          </SidebarMenuButton>
          <SidebarMenuButton className="text-sidebar-foreground/70">
            <IconDots className="text-sidebar-foreground/70" />
            <span>More</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>

    {/* Documents group */}
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel className="text-sm font-semibold bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent">
        Documents
      </SidebarGroupLabel>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton asChild>
            <Link href="/gen_reports">
              <IconFileText className="text-sidebar-foreground/70" />
              <span>Reports</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton 
            onClick={() => setIsAIAnalyticsExpanded(!isAIAnalyticsExpanded)}
            className="text-sidebar-foreground/70 cursor-pointer"
          >
            <IconHexagons className="text-sidebar-foreground/70" />
            <span>
              Attrition&nbsp;
              <Badge
                className="ml-0.5 px-1 py-0.2 rounded-full text-xs font-semibold bg-amber-400 text-amber-900"
                variant="secondary"
                style={{ verticalAlign: "middle" }}
              >
                pro plan
              </Badge>
              <span className="block text-xs text-sidebar-foreground/60 font-normal">
                risk analytics
              </span>
            </span>
            {isAIAnalyticsExpanded ? (
              <IconChevronDown className="ml-auto h-4 w-4" />
            ) : (
              <IconChevronRight className="ml-auto h-4 w-4" />
            )}
          </SidebarMenuButton>
          
          {isAIAnalyticsExpanded && (
            <div className="ml-6 mt-1 space-y-1">
              <SidebarMenuButton asChild className="text-sidebar-foreground/60 text-sm">
                <Link href="/ai_analytics">
                  <span>Organization Risk</span>
                </Link>
              </SidebarMenuButton>
              <SidebarMenuButton asChild className="text-sidebar-foreground/60 text-sm">
                <Link href="/ai_analytics/t2">
                  <span>Branch-Level Insights</span>
                </Link>
              </SidebarMenuButton>
            </div>
          )}
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
    </>
  )
}
