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
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
  Trash2,
  AlertTriangle,
  CheckCircle2,
  EyeOff,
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
  { label: "Overview & Details", tab: "overview", icon: LayoutDashboard },
  { label: "Sermons", tab: "sermons", icon: Mic },
  { label: "Gives & Funds", tab: "giving", icon: Gift },
  { label: "Prayer Wall", tab: "prayer", icon: HandHeart },
  { label: "Community", tab: "community", icon: Users },
  { label: "Events", tab: "events", icon: CalendarDays },
  { label: "Devotionals", tab: "devotionals", icon: BookOpen },
  { label: "API & Keys", tab: "api-keys", icon: Key },
  { label: "Sunday Service Time", tab: "service-time", icon: Clock },
]

export default function ChurchesAdminPage() {
  const router = useRouter()
  const { user, activeChurch, setActiveChurch, exitChurchMode, loading: authLoading } = useAuth()
  const [churches, setChurches] = useState<ChurchItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  // Add Church Dialog state
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false)
  const [addFormData, setAddFormData] = useState({
    churchName: "",
    city: "",
    country: "",
    address: "",
    adminName: "",
    email: "",
    password: "",
    phone: "",
    sunday_service_time: "10:00 AM – 12:30 PM",
  })

  // Delete Church Dialog state
  const [churchToDelete, setChurchToDelete] = useState<ChurchItem | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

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

  const handleCreateChurch = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      setIsSubmittingAdd(true)
      const res = await apiFetch("/churches/register", {
        method: "POST",
        body: JSON.stringify(addFormData),
      })
      if (res?.success) {
        toast.success(`Assembly "${addFormData.churchName}" registered successfully`)
        setIsAddOpen(false)
        setAddFormData({
          churchName: "",
          city: "",
          country: "",
          address: "",
          adminName: "",
          email: "",
          password: "",
          phone: "",
          sunday_service_time: "10:00 AM – 12:30 PM",
        })
        fetchChurches()
      } else {
        toast.error(res?.message || "Failed to register church")
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to register church")
    } finally {
      setIsSubmittingAdd(false)
    }
  }

  // Self-registered churches start pending and appear in the app once approved
  const handleSetActive = async (church: ChurchItem, isActive: boolean) => {
    try {
      const res = await apiFetch(`/churches/${church._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      })
      if (res?.success) {
        toast.success(isActive ? `"${church.name}" is approved and now shows in the app` : `"${church.name}" is hidden from the app`)
        fetchChurches()
      } else {
        toast.error(res?.message || "Failed to update church")
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update church")
    }
  }

  const handleDeleteChurch = async () => {
    if (!churchToDelete) return
    try {
      setIsDeleting(true)
      const res = await apiFetch(`/churches/${churchToDelete._id}`, {
        method: "DELETE",
      })
      if (res?.success) {
        toast.success(`Assembly "${churchToDelete.name}" deleted successfully`)
        setChurchToDelete(null)
        fetchChurches()
      } else {
        toast.error(res?.message || "Failed to delete assembly")
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete assembly")
    } finally {
      setIsDeleting(false)
    }
  }

  const handleVisitChurch = (church: ChurchItem, tab = "") => {
    const slugOrId = church.slug || church._id;
    setActiveChurch({
      _id: church._id,
      name: church.name,
      slug: church.slug,
      logo_url: church.logo_url,
      city: church.city,
      country: church.country,
      isDefault: church.isDefault,
      contact_email: church.contact_email,
    });
    toast.success(`Managing ${church.name}`);
    const url = tab ? `/admin/churches/${slugOrId}?tab=${tab}` : `/admin/churches/${slugOrId}`;
    router.push(url);
  };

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

        <Button
          onClick={() => setIsAddOpen(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white shadow-xs"
        >
          <Plus className="size-4" />
          <span>Register New Assembly</span>
        </Button>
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
              onClick={() => router.push(`/admin/churches/${activeChurch.slug || activeChurch._id}`)}
            >
              <LayoutDashboard className="size-3.5" />
              <span>Manage in Admin Console</span>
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
                        onClick={() => handleVisitChurch(church)}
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
                            {church.isActive ? "Active" : "Pending approval"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1.5">
                            {!church.isActive && (
                              <Button
                                size="sm"
                                className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white flex items-center gap-1.5"
                                onClick={() => handleSetActive(church, true)}
                              >
                                <CheckCircle2 className="size-3.5" />
                                <span>Approve</span>
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="default"
                              className="h-8 text-xs bg-primary hover:bg-primary/90 text-white flex items-center gap-1.5 shadow-xs"
                              onClick={() => handleVisitChurch(church)}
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
                                    key={action.tab}
                                    className="flex items-center gap-2 text-xs cursor-pointer py-1.5"
                                    onClick={() => handleVisitChurch(church, action.tab)}
                                  >
                                    <action.icon className="size-3.5 text-muted-foreground shrink-0" />
                                    <span>{action.label}</span>
                                  </DropdownMenuItem>
                                ))}

                                {!church.isDefault && church.isActive && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="flex items-center gap-2 text-xs cursor-pointer py-1.5"
                                      onClick={() => handleSetActive(church, false)}
                                    >
                                      <EyeOff className="size-3.5 text-muted-foreground" />
                                      <span>Hide from the app</span>
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {!church.isDefault && (
                                  <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      className="text-destructive focus:text-destructive flex items-center gap-2 text-xs cursor-pointer py-1.5"
                                      onClick={() => setChurchToDelete(church)}
                                    >
                                      <Trash2 className="size-3.5" />
                                      <span>Delete Assembly</span>
                                    </DropdownMenuItem>
                                  </>
                                )}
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

      {/* Register New Church Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="size-5 text-primary" /> Register New Church Assembly
            </DialogTitle>
            <DialogDescription className="text-xs">
              Create a new church on the platform along with its primary church administrator credential.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateChurch} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Church Name *</Label>
              <Input
                value={addFormData.churchName}
                onChange={e => setAddFormData({ ...addFormData, churchName: e.target.value })}
                placeholder="e.g. Grace Fellowship"
                required
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">City</Label>
                <Input
                  value={addFormData.city}
                  onChange={e => setAddFormData({ ...addFormData, city: e.target.value })}
                  placeholder="e.g. Ouagadougou"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Country</Label>
                <Input
                  value={addFormData.country}
                  onChange={e => setAddFormData({ ...addFormData, country: e.target.value })}
                  placeholder="e.g. Burkina Faso"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Address</Label>
              <Input
                value={addFormData.address}
                onChange={e => setAddFormData({ ...addFormData, address: e.target.value })}
                placeholder="e.g. 123 Kingdom Avenue"
                className="text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Sunday Service Time</Label>
              <Input
                value={addFormData.sunday_service_time}
                onChange={e => setAddFormData({ ...addFormData, sunday_service_time: e.target.value })}
                placeholder="e.g. 10:00 AM – 12:30 PM"
                className="text-xs"
              />
            </div>

            <div className="border-t pt-3 mt-3">
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Church Administrator Account
              </h4>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Administrator Full Name *</Label>
                  <Input
                    value={addFormData.adminName}
                    onChange={e => setAddFormData({ ...addFormData, adminName: e.target.value })}
                    placeholder="e.g. Pastor John Doe"
                    required
                    className="text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Admin Email *</Label>
                    <Input
                      type="email"
                      value={addFormData.email}
                      onChange={e => setAddFormData({ ...addFormData, email: e.target.value })}
                      placeholder="admin@church.org"
                      required
                      className="text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Temporary Password *</Label>
                    <Input
                      type="password"
                      value={addFormData.password}
                      onChange={e => setAddFormData({ ...addFormData, password: e.target.value })}
                      placeholder="Min 8 characters"
                      required
                      minLength={8}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Contact Phone</Label>
                  <Input
                    value={addFormData.phone}
                    onChange={e => setAddFormData({ ...addFormData, phone: e.target.value })}
                    placeholder="e.g. +226 70 12 34 56"
                    className="text-xs"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSubmittingAdd}>
                {isSubmittingAdd ? "Registering Assembly..." : "Register Church"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Church Confirmation Dialog */}
      <Dialog open={!!churchToDelete} onOpenChange={open => !open && setChurchToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" /> Delete Assembly
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete &quot;{churchToDelete?.name}&quot;? All associated church settings, sermons, events, and records will be affected. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="pt-2">
            <Button variant="outline" size="sm" onClick={() => setChurchToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" disabled={isDeleting} onClick={handleDeleteChurch}>
              {isDeleting ? "Deleting Assembly..." : "Permanently Delete Assembly"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
