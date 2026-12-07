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
  Mic,
  Gift,
  HandHeart,
  Users,
  CalendarDays,
  BookOpen,
  Book,
  Tv,
  Landmark,
  Clock,
  Phone,
  Key,
} from "lucide-react"
import { useAuth } from "@/lib/auth-context"

// Navigation items for Church Content (the 13 church-level pages)
const churchAdminNav = [
  {
    title: "Dashboard",
    url: "/church/dashboard",
    icon: <LayoutDashboard />,
  },
  {
    title: "Sermons",
    url: "/church/sermons",
    icon: <Mic />,
  },
  {
    title: "Gives",
    url: "/church/giving",
    icon: <Gift />,
  },
  {
    title: "Prayer",
    url: "/church/prayer",
    icon: <HandHeart />,
  },
  {
    title: "Community",
    url: "/church/community",
    icon: <Users />,
  },
  {
    title: "Event",
    url: "/church/events",
    icon: <CalendarDays />,
  },
  {
    title: "Devotionals",
    url: "/church/devotionals",
    icon: <BookOpen />,
  },
  {
    title: "Bible",
    url: "/church/bible",
    icon: <Book />,
  },
  {
    title: "Watch Live",
    url: "/church/watch-live",
    icon: <Tv />,
  },
  {
    title: "History and core Values",
    url: "/church/history",
    icon: <Landmark />,
  },
  {
    title: "Contact & Mission",
    url: "/church/contact-mission",
    icon: <Phone />,
  },
  {
    title: "API & Keys",
    url: "/church/api-keys",
    icon: <Key />,
  },
  {
    title: "Sunday Service Time",
    url: "/church/sunday-service",
    icon: <Clock />,
  },
]

const fallbackUser = {
  name: "Administrator",
  email: "admin@church.org",
  avatar: "/logo.png",
  role: "CHURCH_ADMIN",
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user, activeChurch } = useAuth()
  const activeUser = user || fallbackUser

  // This site is only for church admins (the super admin has its own site),
  // so the header always shows the admin's own church.
  const church = (activeUser as any)?.church || activeChurch
  const churchName = church?.name || "Church Portal"
  const churchLogo = church?.logo_url || "/logo.png"

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href="/church/dashboard" className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg p-1 flex items-center justify-center shrink-0 overflow-hidden border bg-blue-50 border-slate-200">
                  <img src={churchLogo} alt={churchName} className="size-full object-contain" />
                </div>
                <div className="flex flex-col min-w-0 text-left">
                  <span className="text-sm font-semibold truncate leading-tight text-slate-900">{churchName}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                    Church Admin Panel
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={churchAdminNav} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={activeUser as any} />
      </SidebarFooter>
    </Sidebar>
  )
}
