"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { apiFetch } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Church as ChurchIcon,
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  Building2,
  ExternalLink,
  Plus,
  ArrowRight,
  MoreHorizontal,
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
  Phone,
  Key,
  Shield,
  Check,
} from "lucide-react"

interface ChurchItem {
  _id: string
  name: string
  slug: string
  city?: string
  country?: string
  address?: string
  logo_url?: string
  sunday_service_time?: string
  contact_email?: string
  contact_phone?: string
  admin_user?: {
    name: string
    email: string
  }
  isActive: boolean
  isDefault?: boolean
  createdAt: string
}

const churchActions = [
  { label: "Dashboard", path: "/church/dashboard", icon: LayoutDashboard },
  { label: "Sermons", path: "/church/sermons", icon: Mic },
  { label: "Gives", path: "/church/giving", icon: Gift },
  { label: "Prayer", path: "/church/prayer", icon: HandHeart },
  { label: "Community", path: "/church/community", icon: Users },
  { label: "Event", path: "/church/events", icon: CalendarDays },
  { label: "Devotionals", path: "/church/devotionals", icon: BookOpen },
  { label: "Bible", path: "/church/bible", icon: Book },
  { label: "Watch Live", path: "/church/watch-live", icon: Tv },
  { label: "History and core Values", path: "/church/history", icon: Landmark },
  { label: "Contact & Mission", path: "/church/contact-mission", icon: Phone },
  { label: "API & Keys", path: "/church/api-keys", icon: Key },
  { label: "Sunday Service Time", path: "/church/sunday-service", icon: Clock },
]

export default function ChurchesAdminPage() {
  const router = useRouter()
  const { user, activeChurch, setActiveChurch, exitChurchMode, loading: authLoading } = useAuth()
  const [churches, setChurches] = useState<ChurchItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    if (!authLoading && user && user.role !== "SUPER_ADMIN") {
      toast.error("Access denied: Church directory is restricted to Platform Super Administrators.")
      router.replace("/church/dashboard")
    }
  }, [user, authLoading, router])

  useEffect(() => {
    fetchChurches()
  }, [])

  const fetchChurches = async () => {
    try {
      setLoading(true)
      const res = await apiFetch("/churches?limit=100")
      if (res?.success && res.data) {
        setChurches(res.data)
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to load churches")
    } finally {
      setLoading(false)
    }
  }

  const handleVisitChurch = (church: ChurchItem, path = "/church/dashboard") => {
    setActiveChurch({
      _id: church._id,
      name: church.name,
      slug: church.slug,
      logo_url: church.logo_url,
      city: church.city,
      country: church.country,
      isDefault: church.isDefault,
      contact_email: church.contact_email,
    })
    toast.success(`Managing ${church.name}`)
    router.push(path)
  }

  const filteredChurches = churches.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.city && c.city.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (c.country && c.country.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (c.slug && c.slug.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Building2 className="w-8 h-8 text-primary" /> Multi-Church Directory
          </h2>
          <p className="text-muted-foreground mt-1">
            Click on any church to visit and manage its Dashboard, Sermons, Gives, Events, Devotionals, and content.
          </p>
        </div>
      </div>

      {/* Active Impersonation Banner if a church is currently selected */}
      {activeChurch && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
              <Shield className="size-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Currently Active:</span>
                <Badge className="bg-amber-500 text-slate-950 font-bold px-2 py-0.5">
                  {activeChurch.name}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                All church admin operations and content modifications are currently scoped to this church.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="default"
              className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-1.5"
              onClick={() => router.push("/church/dashboard")}
            >
              <LayoutDashboard className="size-3.5" />
              <span>Go to Dashboard</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 text-xs"
              onClick={exitChurchMode}
            >
              Exit to Platform View
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Churches</CardTitle>
            <ChurchIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{churches.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Registered assemblies</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Assemblies</CardTitle>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {churches.filter(c => c.isActive).length}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Live in mobile app picker</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Default Platform Church</CardTitle>
            <Badge className="bg-blue-600 text-white">Default</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold truncate">
              {churches.find(c => c.isDefault)?.name || "PIWC Stoneyburn"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Primary fallback church
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle>Registered Churches</CardTitle>
              <CardDescription>
                Select a church row or click &quot;Visit &amp; Manage&quot; to inspect and manage its church content.
              </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search churches..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              Loading churches...
            </div>
          ) : filteredChurches.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              No churches found matching your search.
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Church Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Admin User</TableHead>
                    <TableHead>Sunday Service</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredChurches.map(church => {
                    const isCurrentlyActive = activeChurch?._id === church._id
                    return (
                      <TableRow
                        key={church._id}
                        className={`cursor-pointer transition-colors ${
                          isCurrentlyActive
                            ? "bg-amber-500/10 hover:bg-amber-500/15"
                            : "hover:bg-slate-50 dark:hover:bg-slate-900/50"
                        }`}
                        onClick={() => handleVisitChurch(church, "/church/dashboard")}
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="size-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border">
                              {church.logo_url ? (
                                <img src={church.logo_url} alt={church.name} className="size-9 rounded-lg object-cover" />
                              ) : (
                                <ChurchIcon className="size-4" />
                              )}
                            </div>
                            <div>
                              <div className="font-semibold text-sm flex items-center gap-1.5">
                                {church.name}
                                {church.isDefault && (
                                  <Badge className="bg-blue-600 text-white text-[10px] py-0 px-1.5">Default</Badge>
                                )}
                                {isCurrentlyActive && (
                                  <Badge className="bg-amber-500 text-slate-950 text-[10px] py-0 px-1.5 font-bold">
                                    Active
                                  </Badge>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                                {church.contact_email || church.address || "No email listed"}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                            {church.slug}
                          </code>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {church.city ? `${church.city}, ${church.country || "UK"}` : "Unspecified"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {church.admin_user ? (
                            <div>
                              <span className="font-medium text-slate-900 dark:text-slate-100">{church.admin_user.name}</span>
                              <div className="text-muted-foreground">{church.admin_user.email}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic">None assigned</span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {church.sunday_service_time || "10:00 AM"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={church.isActive ? "default" : "secondary"}
                            className={church.isActive ? "bg-emerald-600 text-white" : ""}
                          >
                            {church.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="default"
                              className="h-8 text-xs bg-primary hover:bg-primary/90 text-white flex items-center gap-1.5 shadow-xs"
                              onClick={() => handleVisitChurch(church, "/church/dashboard")}
                            >
                              <span>Visit &amp; Manage</span>
                              <ArrowRight className="size-3.5" />
                            </Button>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="outline" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-56 max-h-96 overflow-y-auto">
                                <DropdownMenuLabel className="text-xs text-muted-foreground truncate">
                                  Jump to {church.name}
                                </DropdownMenuLabel>
                                <DropdownMenuSeparator />
                                {churchActions.map(action => (
                                  <DropdownMenuItem
                                    key={action.path}
                                    className="flex items-center gap-2 text-xs cursor-pointer py-1.5"
                                    onClick={() => handleVisitChurch(church, action.path)}
                                  >
                                    <action.icon className="size-3.5 text-muted-foreground shrink-0" />
                                    <span>{action.label}</span>
                                  </DropdownMenuItem>
                                ))}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
