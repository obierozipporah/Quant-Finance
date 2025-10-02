"use client";
import { Loggo } from "@/components/loggo";

import Link from "next/link";
import * as React from "react";
import {
  
  IconChartBar,
  IconBarrierBlock,
  
  IconFolder,
  
  IconReport,
  
  IconUsers,
  IconAddressBook,
  IconSchool,
  IconMoneybagMinus,
  
  IconUserShield,
  IconBuilding,
  IconCalendarOff,
  IconDeviceWatchStar,
  IconCalendarCheck,
  IconMessage2,
  IconLogout,
} from "@tabler/icons-react";
import { useRouter,} from "next/navigation";
import { NavDocuments } from "@/components/nav-documents";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";


import { supabase } from "@/utils/supabase/client";
import { useEffect, useState } from "react";

// Define a type for your user data
interface UserData {
  user: {
    name: string;
    email: string;
    avatar: string;
  };
  navMain: Array<{
    title: string;
    url: string;
    icon: React.FC<any>;
  }>;
  navClouds: Array<any>;
  navSecondary: Array<any>;
  documents: Array<any>;
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const router = useRouter();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        // Get the current session
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error || !session) {
          throw error || new Error("No session found");
        }

        // Get the user's profile data
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();

        if (profileError) throw profileError;

        // Get the employee data if available
        let employeeData = null;
        const { data: employee, error: employeeError } = await supabase
          .from("employees")
          .select("*")
          .eq("user_id", session.user.id)
          .single();

        if (!employeeError && employee) {
          employeeData = employee;
        }

        // Construct the user data object
        const userData: UserData = {
          user: {
            name:
              profile.full_name ||
              employeeData?.first_name + " " + employeeData?.last_name ||
              session.user.email?.split("@")[0] ||
              "User",
            email: session.user.email || "No email",
            avatar: profile.avatar_url || "/avatars/default.jpg",
          },
          navMain: [
            {
              title: "Dashboard",
              url: `/dashboard/admin`,
              icon: IconFolder,
            },
            {
              title: "Personal Information",
              url: `/personal_info`,
              icon: IconAddressBook,
            },
            {
              title: "Admin",
              url: `/admin`,
              icon: IconUserShield,
            },
            {
              title: "Departments",
              url: `/departments`,
              icon: IconBuilding,
            },
            {
              title: "Employees",
              url: "/employees/t2",
              icon: IconUsers,
            },
             {
              title: "Organization Structure",
              url: "/org_structure",
              icon: IconBarrierBlock,
            },
            {
              title: "Performance",
              url: "/ind_perf",
              icon: IconChartBar,
            },
             {
              title: "Evaluation",
              url: "/performance/t2",
              icon: IconDeviceWatchStar,
            },
            {
              title: "Leave",
              url: "/leave",
              icon: IconCalendarOff,
            },
            {
              title: "Attendance",
              url: "/attendance/t2",
              icon: IconCalendarCheck,
            },
            {
              title: "Training",
              url: "/training",
              icon: IconSchool,
            },
            {
              title: "Payroll",
              url: "/reports",
              icon: IconReport,
            },
            {
              title: "Offsets",
              url: "/deductions",
              icon: IconMoneybagMinus,
            },
          ],
          navClouds: [
            // ... (keep your existing navClouds data)
          ],
          navSecondary: [
             {
              title: "StepUp Assistant",
              url: "/chat",
              icon: IconMessage2,
             
            },
            
            {
              title: "Sign Out",
              url: "/auth/signin",
              icon: IconLogout,
              onClick: async () => {
                await supabase.auth.signOut();
                router.push("/auth/signin");
              },
            },
          ],
          documents: [
            // ... (keep your existing documents data)
          ],
        };

        setUserData(userData);
      } catch (error) {
        console.error("Error fetching user data:", error);
        // Redirect to login if not authenticated
        router.push("/auth/signin");
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [router]);

  if (loading || !userData) {
    return (
      <Sidebar {...props}>
        <SidebarHeader>{/* Loading state */}</SidebarHeader>
        <SidebarContent>{/* Loading state */}</SidebarContent>
      </Sidebar>
    );
  }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <Link
          href="#"
          aria-label="home"
          className="h-20,w-11 flex items-center space-x-2"
        >
          <Loggo />
        </Link>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            ></SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={userData.navMain} />
        <NavDocuments items={userData.documents} />
        <NavSecondary items={userData.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData.user} />
      </SidebarFooter>
    </Sidebar>
  );
}

