"use client"

import * as React from "react"
import Link from "next/link"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { 
  LayoutDashboard, 
  Shield, 
  Film, 
  Mic, 
  Gift, 
  HandHeart, 
  Users, 
  CalendarDays, 
  BookOpen, 
  Book, 
  Tv, 
  Landmark,
  Settings2,
  User,
  Bell,
  Clock,
  Phone,
  FileText,
  MessageSquare,
  Key,
  Building2
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"

// Navigation items for Church Admins (managing their specific local church)
const churchAdminNav = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: <LayoutDashboard />,
  },
  {
    title: "Sermons",
    url: "/sermons",
    icon: <Mic />,
  },
  {
    title: "Gives",
    url: "/giving",
    icon: <Gift />,
  },
  {
    title: "Prayer",
    url: "/prayer",
    icon: <HandHeart />,
  },
  {
    title: "Community",
    url: "/community",
    icon: <Users />,
  },
  {
    title: "Event",
    url: "/events",
    icon: <CalendarDays />,
  },
  {
    title: "Devotionals",
    url: "/devotionals",
    icon: <BookOpen />,
  },
  {
    title: "Bible",
    url: "/bible",
    icon: <Book />,
  },
  {
    title: "Watch Live",
    url: "/watch-live",
    icon: <Tv />,
  },
  {
    title: "History and core Values",
    url: "/history",
    icon: <Landmark />,
  },
  {
    title: "Contact & Mission",
    url: "/contact-mission",
    icon: <Phone />,
  },
  {
    title: "API & Keys",
    url: "/api-keys",
    icon: <Key />,
  },
  {
    title: "Sunday Service Time",
    url: "/sunday-service",
    icon: <Clock />,
  },
]

// Navigation items for Platform Super Admins (managing all churches and platform operations)
const superAdminNav = [
  {
    title: "Platform Administration",
    url: "/admin",
    icon: <Shield />,
  },
  {
    title: "All Churches",
    url: "/churches",
    icon: <Building2 />,
  },
  {
    title: "All API Keys",
    url: "/api-keys",
    icon: <Key />,
  },
  {
    title: "Platform Users",
    url: "/users",
    icon: <User />,
  },
  {
    title: "Media Library",
    url: "/media",
    icon: <Film />,
  },
  {
    title: "Legal Documents",
    url: "/legal",
    icon: <FileText />,
  },
  {
    title: "Notifications",
    url: "/notifications",
    icon: <Bell />,
  },
  {
    title: "Feedback & Reports",
    url: "/feedback",
    icon: <MessageSquare />,
  },
]

const fallbackUser = {
  name: "Administrator",
  email: "admin@church.org",
  avatar: "/logo.png",
  role: "CHURCH_ADMIN",
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, loading } = useAuth()

  // Use the authenticated user, fallback to default if loading
  const activeUser = user || fallbackUser
  const isSuperAdmin = activeUser.role === "SUPER_ADMIN"

  const churchName = isSuperAdmin 
    ? "Platform Administration" 
    : (activeUser as any)?.church?.name || "Church Portal"
  const churchLogo = isSuperAdmin
    ? "/logo.png"
    : (activeUser as any)?.church?.logo_url || "/logo.png"

  const navItems = isSuperAdmin ? superAdminNav : churchAdminNav

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href={isSuperAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-2.5">
                <div className={`size-8 rounded-lg p-1 flex items-center justify-center shrink-0 overflow-hidden border ${isSuperAdmin ? 'bg-amber-500/10 border-amber-500/30 text-amber-600' : 'bg-blue-50 border-slate-200'}`}>
                  {isSuperAdmin ? (
                    <Shield className="size-5" />
                  ) : (
                    <img src={churchLogo} alt={churchName} className="size-full object-contain" />
                  )}
                </div>
                <div className="flex flex-col min-w-0 text-left">
                  <span className="text-sm font-semibold truncate leading-tight text-slate-900">{churchName}</span>
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${isSuperAdmin ? 'text-amber-600' : 'text-blue-600'}`}>
                    {isSuperAdmin ? "Super Admin Panel" : "Church Admin Panel"}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navItems} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={activeUser as any} />
      </SidebarFooter>
    </Sidebar>
  )
}
