"use client"

import { useState, useEffect } from "react"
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
  Church as ChurchIcon,
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  Building2,
  ExternalLink,
  Plus,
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

export default function ChurchesAdminPage() {
  const { user } = useAuth()
  const [churches, setChurches] = useState<ChurchItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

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
            Manage all churches registered on the platform, view their administrators, and monitor status.
          </p>
        </div>
      </div>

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
                Overview of church profiles and their contact info.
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
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredChurches.map(church => (
                    <TableRow key={church._id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="size-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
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
                            <span className="font-medium text-slate-900">{church.admin_user.name}</span>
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
