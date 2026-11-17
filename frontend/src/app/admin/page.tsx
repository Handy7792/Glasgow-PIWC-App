"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Shield,
  SearchIcon,
  PlusIcon,
  MoreHorizontalIcon,
  PencilIcon,
  TrashIcon,
  Building2,
  Key,
  Users,
  Activity,
  ArrowRight,
  ShieldCheck,
  Church as ChurchIcon,
} from "lucide-react";

type Admin = {
  _id: string;
  name: string;
  email: string;
  role: string;
};

interface ChurchSummary {
  _id: string;
  name: string;
  slug: string;
  city?: string;
  country?: string;
  logo_url?: string;
  isActive: boolean;
  isDefault?: boolean;
  admin_user?: {
    name: string;
    email: string;
  };
}

export default function PlatformAdminPage() {
  const { user, loading, setActiveChurch } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState("overview");
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [churches, setChurches] = useState<ChurchSummary[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Modals state for admin user management
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null);
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });

  // Guard: Only SUPER_ADMIN can access /admin
  useEffect(() => {
    if (!loading && user) {
      if (user?.role?.toUpperCase() !== "SUPER_ADMIN") {
        toast.error("Restricted to Platform Super Administrators");
        router.push("/church/dashboard");
      }
    }
  }, [user, loading, router]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [adminRes, churchRes] = await Promise.all([
        apiFetch("/admin"),
        apiFetch("/churches?limit=50"),
      ]);
      if (adminRes?.data) setAdmins(adminRes.data);
      if (churchRes?.data) setChurches(churchRes.data);
    } catch (err: any) {
      toast.error(err.message || "Failed to load platform data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredAdmins = admins.filter(
    admin =>
      admin.name.toLowerCase().includes(search.toLowerCase()) ||
      admin.email.toLowerCase().includes(search.toLowerCase())
  );

  const handleVisitChurch = (church: ChurchSummary, tab = "") => {
    setActiveChurch({
      _id: church._id,
      name: church.name,
      slug: church.slug,
      logo_url: church.logo_url,
      city: church.city,
      country: church.country,
      isDefault: church.isDefault,
    });
    toast.success(`Managing ${church.name}`);
    const slugOrId = church.slug || church._id;
    const url = tab ? `/admin/churches/${slugOrId}?tab=${tab}` : `/admin/churches/${slugOrId}`;
    router.push(url);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await apiFetch("/admin", {
        method: "POST",
        body: JSON.stringify(formData),
      });
      toast.success("Platform admin created successfully");
      setIsAddOpen(false);
      setFormData({ name: "", email: "", password: "" });
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Failed to create admin");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAdmin) return;
    setIsLoading(true);
    try {
      await apiFetch(`/admin/${selectedAdmin._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          ...(formData.password ? { password: formData.password } : {}),
        }),
      });
      toast.success("Admin updated successfully");
      setIsEditOpen(false);
      setSelectedAdmin(null);
      setFormData({ name: "", email: "", password: "" });
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Failed to update admin");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSubmit = async () => {
    if (!selectedAdmin) return;
    setIsLoading(true);
    try {
      await apiFetch(`/admin/${selectedAdmin._id}`, {
        method: "DELETE",
      });
      toast.success("Admin removed successfully");
      setIsDeleteOpen(false);
      setSelectedAdmin(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete admin");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Platform Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
              <Shield className="size-5" />
            </div>
            <h2 className="text-3xl font-bold tracking-tight">Platform Administration</h2>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            Master control portal for multi-church directory, platform administrators, and global integrations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" asChild>
            <Link href="/admin/churches" className="flex items-center gap-2">
              <Building2 className="size-4" /> Churches Directory
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/admin/api-keys" className="flex items-center gap-2">
              <Key className="size-4" /> API Keys Oversight
            </Link>
          </Button>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Registered Churches</CardTitle>
            <Building2 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{churches.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active Assemblies: {churches.filter(c => c.isActive).length}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Admins</CardTitle>
            <ShieldCheck className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{admins.length}</div>
            <p className="text-xs text-muted-foreground mt-1">Platform-level accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Default Assembly</CardTitle>
            <Badge className="bg-blue-600 text-white text-[10px]">Primary</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-base font-bold truncate">PIWC Stoneyburn</div>
            <p className="text-xs text-muted-foreground mt-1">Default fallback church</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Activity className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">Operational</div>
            <p className="text-xs text-muted-foreground mt-1">All services online</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="overview" className="gap-2">
            <Building2 className="w-4 h-4" /> Churches ({churches.length})
          </TabsTrigger>
          <TabsTrigger value="admins" className="gap-2">
            <Shield className="w-4 h-4" /> System Admins ({admins.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: CHURCHES OVERVIEW */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Churches on Platform</CardTitle>
                <CardDescription>
                  Summary of registered assemblies and their primary contact details.
                </CardDescription>
              </div>
              <Button asChild size="sm">
                <Link href="/admin/churches" className="flex items-center gap-1.5">
                  View Full Directory <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Church</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Admin User</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {churches.slice(0, 10).map((church) => (
                      <TableRow
                        key={church._id}
                        className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors"
                        onClick={() => handleVisitChurch(church)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="size-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border">
                              {church.logo_url ? (
                                <img src={church.logo_url} alt={church.name} className="size-8 rounded-lg object-cover" />
                              ) : (
                                <ChurchIcon className="size-4" />
                              )}
                            </div>
                            <span className="font-semibold text-sm">
                              {church.name}
                              {church.isDefault && (
                                <Badge className="ml-1.5 bg-blue-600 text-white text-[10px] py-0 px-1.5">Default</Badge>
                              )}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-xs bg-muted px-2 py-0.5 rounded font-mono">
                            {church.slug}
                          </code>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {church.city ? `${church.city}, ${church.country || "UK"}` : "Unspecified"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {church.admin_user ? (
                            <span>{church.admin_user.name} ({church.admin_user.email})</span>
                          ) : (
                            <span className="text-muted-foreground italic">None</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={church.isActive ? "default" : "secondary"} className={church.isActive ? "bg-emerald-600 text-white" : ""}>
                            {church.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <Button
                            size="sm"
                            variant="default"
                            className="h-7 text-xs bg-primary hover:bg-primary/90 text-white flex items-center gap-1 shadow-xs"
                            onClick={() => handleVisitChurch(church)}
                          >
                            <span>Visit &amp; Manage</span>
                            <ArrowRight className="size-3" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 2: SYSTEM ADMINS */}
        <TabsContent value="admins" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Platform Administrators</CardTitle>
                <CardDescription>
                  Manage master platform admin credentials with full cross-church authority.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-64">
                  <SearchIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search admins..."
                    className="pl-8"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <Button
                  onClick={() => {
                    setFormData({ name: "", email: "", password: "" });
                    setIsAddOpen(true);
                  }}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold"
                >
                  <PlusIcon className="mr-2 h-4 w-4" /> Add Admin
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAdmins.map((admin) => (
                      <TableRow key={admin._id}>
                        <TableCell className="font-medium">{admin.name}</TableCell>
                        <TableCell>{admin.email}</TableCell>
                        <TableCell>
                          <Badge variant={admin.role === "SUPER_ADMIN" ? "default" : "secondary"}>
                            {admin.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-8 w-8 p-0">
                                <MoreHorizontalIcon className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => {
                                  setSelectedAdmin(admin);
                                  setFormData({ name: admin.name, email: admin.email, password: "" });
                                  setIsEditOpen(true);
                                }}
                              >
                                <PencilIcon className="mr-2 h-4 w-4" /> Edit
                              </DropdownMenuItem>
                              {admin.role !== "SUPER_ADMIN" && (
                                <DropdownMenuItem
                                  className="text-red-600"
                                  onClick={() => {
                                    setSelectedAdmin(admin);
                                    setIsDeleteOpen(true);
                                  }}
                                >
                                  <TrashIcon className="mr-2 h-4 w-4" /> Delete
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Admin Dialog */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Platform Admin</DialogTitle>
            <DialogDescription>
              Create a new administrator with platform access.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : "Create Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Admin Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Administrator</DialogTitle>
            <DialogDescription>
              Update administrator credentials. Leave password blank to keep current password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit}>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="edit-password">New Password (optional)</Label>
                <Input
                  id="edit-password"
                  type="password"
                  placeholder="Leave blank to keep current"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : "Update Admin"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Administrator</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedAdmin?.name}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteSubmit} disabled={isLoading}>
              {isLoading ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
