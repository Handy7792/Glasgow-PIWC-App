"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
  ArrowLeftRight,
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
  Building2,
  ArrowLeft,
  ChevronsUpDown,
  Check,
  Church as ChurchIcon,
} from "lucide-react"
import { useAuth, ActiveChurch } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"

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

// Navigation items for Platform Super Admins (managing all churches and platform operations)
const superAdminNav = [
  {
    title: "Platform Administration",
    url: "/admin",
    icon: <Shield />,
  },
  {
    title: "All Churches",
    url: "/admin/churches",
    icon: <Building2 />,
  },
  {
    title: "All API Keys",
    url: "/admin/api-keys",
    icon: <Key />,
  },
  {
    title: "Platform Users",
    url: "/admin/users",
    icon: <User />,
  },
  {
    title: "Church Requests",
    url: "/admin/church-requests",
    icon: <ArrowLeftRight />,
  },
  {
    title: "Media Library",
    url: "/admin/media",
    icon: <Film />,
  },
  {
    title: "Legal Documents",
    url: "/admin/legal",
    icon: <FileText />,
  },
  {
    title: "Notifications",
    url: "/admin/notifications",
    icon: <Bell />,
  },
  {
    title: "Feedback & Reports",
    url: "/admin/feedback",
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
  const { user, activeChurch, setActiveChurch, exitChurchMode, loading, portal } = useAuth()
  const pathname = usePathname()
  const [churchList, setChurchList] = React.useState<ActiveChurch[]>([])

  const activeUser = user || fallbackUser
  const isSuperPath = pathname.startsWith("/admin")
  const isSuperAdmin = isSuperPath || portal === "super" || (activeUser.role === "SUPER_ADMIN" && portal !== "church")
  const isManagingChurch = !isSuperPath && isSuperAdmin && !!activeChurch

  // Fetch church list for quick switcher when super admin
  React.useEffect(() => {
    if (isSuperAdmin) {
      apiFetch("/churches?limit=50")
        .then(res => {
          if (res?.success && res.data) {
            setChurchList(res.data)
          }
        })
        .catch(() => { })
    }
  }, [isSuperAdmin])

  const churchName = isSuperPath
    ? "Platform Administration"
    : isManagingChurch
      ? activeChurch.name
      : isSuperAdmin
        ? "Platform Administration"
        : (activeUser as any)?.church?.name || "Church Portal"

  const churchLogo = isSuperPath
    ? "/logo.png"
    : isManagingChurch
      ? activeChurch.logo_url || "/logo.png"
      : isSuperAdmin
        ? "/logo.png"
        : (activeUser as any)?.church?.logo_url || "/logo.png"

  // Platform menu, or the church's menu while the super admin manages a church
  const navItems = isManagingChurch ? churchAdminNav : superAdminNav

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href={isSuperPath ? "/admin" : (isManagingChurch ? "/church/dashboard" : isSuperAdmin ? "/admin" : "/church/dashboard")} className="flex items-center gap-2.5">
                <div className={`size-8 rounded-lg p-1 flex items-center justify-center shrink-0 overflow-hidden border ${isSuperPath || (isSuperAdmin && !isManagingChurch)
                  ? 'bg-amber-500/10 border-amber-500/30 text-amber-600'
                  : isManagingChurch
                    ? 'bg-amber-500/20 border-amber-500/40 text-amber-700'
                    : 'bg-blue-50 border-slate-200'
                  }`}>
                  {isSuperPath || (isSuperAdmin && !isManagingChurch) ? (
                    <Shield className="size-5" />
                  ) : (
                    <img src={churchLogo} alt={churchName} className="size-full object-contain" />
                  )}
                </div>
                <div className="flex flex-col min-w-0 text-left">
                  <span className="text-sm font-semibold truncate leading-tight text-slate-900">{churchName}</span>
                  <span className={`text-[10px] font-semibold uppercase tracking-wider ${isSuperPath ? 'text-amber-600' : isManagingChurch ? 'text-amber-600' : isSuperAdmin ? 'text-amber-600' : 'text-blue-600'
                    }`}>
                    {isSuperPath ? "Super Admin Panel" : isManagingChurch ? "Managing Church" : isSuperAdmin ? "Super Admin Panel" : "Church Admin Panel"}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* Super Admin Church Impersonation Controls */}
        {isManagingChurch && (
          <div className="px-2 pt-1 pb-1 space-y-1.5">
            {/* Quick Switcher Dropdown */}
            {churchList.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-between text-xs h-7 px-2 font-normal border-amber-300 dark:border-amber-700 bg-amber-500/10 hover:bg-amber-500/20 text-slate-900 dark:text-slate-100"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <ChurchIcon className="size-3 text-amber-600 shrink-0" />
                      <span className="truncate">{activeChurch.name}</span>
                    </div>
                    <ChevronsUpDown className="size-3 text-muted-foreground shrink-0" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56 max-h-80 overflow-y-auto">
                  <DropdownMenuLabel className="text-xs text-muted-foreground">Switch Active Church</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {churchList.map(c => (
                    <DropdownMenuItem
                      key={c._id}
                      onClick={() => setActiveChurch(c)}
                      className="flex items-center justify-between text-xs cursor-pointer py-1.5"
                    >
                      <span className="truncate">{c.name}</span>
                      {activeChurch._id === c._id && <Check className="size-3.5 text-amber-600" />}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={exitChurchMode}
                    className="text-xs text-amber-700 dark:text-amber-400 font-semibold cursor-pointer py-1.5"
                  >
                    <ArrowLeft className="size-3.5 mr-2" />
                    Exit to Platform Admin
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={exitChurchMode}
              className="w-full text-[11px] flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-medium h-7 shadow-xs"
            >
              <ArrowLeft className="size-3" />
              <span>Back to Platform Admin</span>
            </Button>
          </div>
        )}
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
