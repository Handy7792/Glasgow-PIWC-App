"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  SearchIcon,
  Smartphone,
  Church,
  Shield,
  ShieldCheck,
  Building2,
  Trash2,
  ExternalLink,
  Users,
  RefreshCw,
  Mail,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Globe,
  Loader2,
} from "lucide-react";

type ChurchInfo = {
  _id: string;
  name: string;
  slug: string;
  logo_url?: string;
  city?: string;
  country?: string;
};

type UserItem = {
  _id: string;
  name: string;
  email: string;
  role: string;
  status?: string;
  verified?: boolean;
  image?: string;
  createdAt?: string;
  church?: ChurchInfo | null;
  allChurchesAccess?: boolean;
};

export default function UserManagementPage() {
  const router = useRouter();
  const { user: currentUser, loading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<"app_users" | "church_admins" | "super_admins">("app_users");
  const [users, setUsers] = useState<UserItem[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Church access dialog (which church a member is in, all-churches access)
  const [accessUser, setAccessUser] = useState<UserItem | null>(null);
  const [accessChurch, setAccessChurch] = useState("");
  const [accessAll, setAccessAll] = useState(false);
  const [churchOptions, setChurchOptions] = useState<ChurchInfo[]>([]);
  const [isSavingAccess, setIsSavingAccess] = useState(false);

  const openAccess = async (u: UserItem) => {
    setAccessUser(u);
    setAccessChurch(u.church?._id || "");
    setAccessAll(u.allChurchesAccess === true);
    if (churchOptions.length === 0) {
      try {
        const res = await apiFetch("/churches?isActive=true&limit=200");
        setChurchOptions(res.data || []);
      } catch {
        toast.error("Failed to load churches");
      }
    }
  };

  const saveAccess = async () => {
    if (!accessUser) return;
    setIsSavingAccess(true);
    try {
      const body: Record<string, unknown> = { allChurchesAccess: accessAll };
      if (accessChurch && accessChurch !== accessUser.church?._id) body.church = accessChurch;
      await apiFetch(`/church-requests/users/${accessUser._id}/access`, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      toast.success("Member updated");
      setAccessUser(null);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to update member");
    } finally {
      setIsSavingAccess(false);
    }
  };

  // Deletion modal state
  const [userToDelete, setUserToDelete] = useState<UserItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Guard: Super admin only
  useEffect(() => {
    if (!authLoading && currentUser && currentUser.role?.toUpperCase() !== "SUPER_ADMIN") {
      toast.error("Access denied: User management is restricted to Platform Super Administrators.");
      router.replace("/church/dashboard");
    }
  }, [currentUser, authLoading, router]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await apiFetch("/user", { cache: "no-store" });
      if (res.data) {
        setUsers(res.data);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load users");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // Filtered lists by role
  const appUsers = useMemo(() => {
    return users.filter((u) => u.role === "USER");
  }, [users]);

  const churchAdmins = useMemo(() => {
    return users.filter((u) => u.role === "CHURCH_ADMIN");
  }, [users]);

  const superAdmins = useMemo(() => {
    return users.filter((u) => u.role === "SUPER_ADMIN" || u.role === "ADMIN");
  }, [users]);

  // Current active list
  const currentList = useMemo(() => {
    let list: UserItem[] = [];
    if (activeTab === "app_users") list = appUsers;
    else if (activeTab === "church_admins") list = churchAdmins;
    else if (activeTab === "super_admins") list = superAdmins;

    if (!search.trim()) return list;

    const q = search.toLowerCase();
    return list.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.church?.name?.toLowerCase().includes(q) ||
        u.church?.city?.toLowerCase().includes(q) ||
        u.church?.country?.toLowerCase().includes(q)
    );
  }, [activeTab, appUsers, churchAdmins, superAdmins, search]);

  const handleDeleteUser = async () => {
    if (!userToDelete) return;
    setIsDeleting(true);
    try {
      await apiFetch(`/user/${userToDelete._id}`, { method: "DELETE" });
      toast.success(`User "${userToDelete.name || userToDelete.email}" deleted successfully`);
      setUserToDelete(null);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete user");
    } finally {
      setIsDeleting(false);
    }
  };

  const getInitials = (name?: string, email?: string) => {
    if (name) {
      const parts = name.trim().split(" ");
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    if (email) return email.slice(0, 2).toUpperCase();
    return "U";
  };

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">User Management</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Browse and manage mobile congregation members, church administrators, and platform super administrators.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchUsers}
            disabled={isLoading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Registered</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{users.length}</div>
            <p className="text-xs text-muted-foreground">Across all platform tiers</p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all ${
            activeTab === "app_users" ? "ring-2 ring-primary" : "hover:bg-muted/50"
          }`}
          onClick={() => setActiveTab("app_users")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">App Users</CardTitle>
            <Smartphone className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{appUsers.length}</div>
            <p className="text-xs text-muted-foreground">Mobile congregation believers</p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all ${
            activeTab === "church_admins" ? "ring-2 ring-primary" : "hover:bg-muted/50"
          }`}
          onClick={() => setActiveTab("church_admins")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Church Admins</CardTitle>
            <Church className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">{churchAdmins.length}</div>
            <p className="text-xs text-muted-foreground">Local assembly administrators</p>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all ${
            activeTab === "super_admins" ? "ring-2 ring-primary" : "hover:bg-muted/50"
          }`}
          onClick={() => setActiveTab("super_admins")}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Super Admins</CardTitle>
            <Shield className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{superAdmins.length}</div>
            <p className="text-xs text-muted-foreground">Global platform operators</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Section */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => {
          setActiveTab(val as any);
          setSearch("");
        }}
        className="space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
          <TabsList className="grid w-full sm:w-auto grid-cols-3 h-10">
            <TabsTrigger value="app_users" className="gap-2 px-4">
              <Smartphone className="h-4 w-4 text-emerald-600" />
              <span>App Users</span>
              <Badge variant="secondary" className="ml-1 text-xs">
                {appUsers.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="church_admins" className="gap-2 px-4">
              <Church className="h-4 w-4 text-indigo-600" />
              <span>Church Admins</span>
              <Badge variant="secondary" className="ml-1 text-xs">
                {churchAdmins.length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="super_admins" className="gap-2 px-4">
              <Shield className="h-4 w-4 text-purple-600" />
              <span>Super Admins</span>
              <Badge variant="secondary" className="ml-1 text-xs">
                {superAdmins.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          {/* Search Box */}
          <div className="relative w-full sm:w-80">
            <SearchIcon className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={
                activeTab === "app_users"
                  ? "Search app users..."
                  : activeTab === "church_admins"
                  ? "Search church admins or churches..."
                  : "Search super admins..."
              }
              className="pl-8 pr-12"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-2.5 text-xs text-muted-foreground hover:text-foreground font-medium"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: App Users */}
        <TabsContent value="app_users" className="space-y-4">
          <div className="rounded-md border bg-card">
            <div className="w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b bg-muted/40">
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Mobile User
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Email
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Associated Assembly
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Joined Date
                    </th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="h-32 text-center text-muted-foreground">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                        Loading mobile app users...
                      </td>
                    </tr>
                  ) : currentList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="h-32 text-center text-muted-foreground">
                        {search ? (
                          <span>No app users matching "{search}".</span>
                        ) : (
                          <span>No mobile app users registered yet.</span>
                        )}
                      </td>
                    </tr>
                  ) : (
                    currentList.map((user) => (
                      <tr
                        key={user._id}
                        className="border-b transition-colors hover:bg-muted/40"
                      >
                        <td className="p-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 font-semibold text-xs border border-emerald-200">
                              {getInitials(user.name, user.email)}
                            </div>
                            <div>
                              <div className="font-medium text-foreground flex items-center gap-1.5">
                                <span>{user.name || "App Member"}</span>
                                {user.verified && (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                )}
                              </div>
                              <span className="text-xs text-muted-foreground">
                                Mobile App Member
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 align-middle font-mono text-xs text-muted-foreground">
                          {user.email}
                        </td>
                        <td className="p-4 align-middle">
                          {user.church ? (
                            <div className="flex items-center gap-1.5">
                              <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="font-medium">{user.church.name}</span>
                              {user.church.city && (
                                <span className="text-xs text-muted-foreground">
                                  ({user.church.city})
                                </span>
                              )}
                            </div>
                          ) : (
                            <Badge variant="outline" className="text-xs text-muted-foreground">
                              Not chosen yet
                            </Badge>
                          )}
                          {user.allChurchesAccess && (
                            <Badge className="mt-1 gap-1 bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 text-[10px]">
                              <Globe className="h-3 w-3" /> All churches
                            </Badge>
                          )}
                        </td>
                        <td className="p-4 align-middle">
                          <Badge
                            variant={user.status === "delete" ? "destructive" : "secondary"}
                            className={
                              user.status === "delete"
                                ? ""
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }
                          >
                            {user.status === "delete" ? "Inactive" : "Active"}
                          </Badge>
                        </td>
                        <td className="p-4 align-middle text-xs text-muted-foreground">
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString(undefined, {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })
                            : "N/A"}
                        </td>
                        <td className="p-4 align-middle text-right whitespace-nowrap">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2"
                            title="Church and all-churches access"
                            onClick={() => openAccess(user)}
                          >
                            <Globe className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                            onClick={() => setUserToDelete(user)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Church Admins */}
        <TabsContent value="church_admins" className="space-y-4">
          <div className="rounded-md border bg-card">
            <div className="w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b bg-muted/40">
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Church Administrator
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Email
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Church Managed
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Appointed Date
                    </th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="h-32 text-center text-muted-foreground">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                        Loading church administrators...
                      </td>
                    </tr>
                  ) : currentList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="h-32 text-center text-muted-foreground">
                        {search ? (
                          <span>No church admins matching "{search}".</span>
                        ) : (
                          <span>No church administrators registered yet.</span>
                        )}
                      </td>
                    </tr>
                  ) : (
                    currentList.map((user) => (
                      <tr
                        key={user._id}
                        className="border-b transition-colors hover:bg-muted/40"
                      >
                        <td className="p-4 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700 font-semibold text-xs border border-indigo-200">
                              {getInitials(user.name, user.email)}
                            </div>
                            <div>
                              <div className="font-medium text-foreground flex items-center gap-1.5">
                                <span>{user.name || "Church Pastor / Leader"}</span>
                                <Badge
                                  variant="outline"
                                  className="text-[10px] py-0 px-1.5 bg-indigo-50 text-indigo-700 border-indigo-200"
                                >
                                  Church Admin
                                </Badge>
                              </div>
                              <span className="text-xs text-muted-foreground">
                                Assembly Operator
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 align-middle font-mono text-xs text-muted-foreground">
                          {user.email}
                        </td>
                        <td className="p-4 align-middle">
                          {user.church ? (
                            <Link
                              href={`/admin/churches/${user.church.slug || user.church._id}`}
                              className="group inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                            >
                              <Building2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                              <span>{user.church.name}</span>
                              {user.church.city && (
                                <span className="text-xs text-muted-foreground font-normal">
                                  • {user.church.city}
                                </span>
                              )}
                              <ExternalLink className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity ml-0.5" />
                            </Link>
                          ) : (
                            <Badge variant="outline" className="text-xs text-muted-foreground">
                              Unassigned Church
                            </Badge>
                          )}
                        </td>
                        <td className="p-4 align-middle">
                          <Badge
                            variant={user.status === "delete" ? "destructive" : "secondary"}
                            className={
                              user.status === "delete"
                                ? ""
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }
                          >
                            {user.status === "delete" ? "Inactive" : "Active"}
                          </Badge>
                        </td>
                        <td className="p-4 align-middle text-xs text-muted-foreground">
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString(undefined, {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })
                            : "N/A"}
                        </td>
                        <td className="p-4 align-middle text-right">
                          <div className="flex items-center justify-end gap-2">
                            {user.church && (
                              <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs gap-1.5"
                              >
                                <Link
                                  href={`/admin/churches/${user.church.slug || user.church._id}`}
                                >
                                  <span>Manage Church</span>
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                              onClick={() => setUserToDelete(user)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: Super Admins */}
        <TabsContent value="super_admins" className="space-y-4">
          <div className="rounded-md border bg-card">
            <div className="w-full overflow-auto">
              <table className="w-full caption-bottom text-sm">
                <thead className="[&_tr]:border-b bg-muted/40">
                  <tr className="border-b transition-colors hover:bg-muted/50">
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Platform Administrator
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Email
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Authority Level
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                      Created Date
                    </th>
                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="h-32 text-center text-muted-foreground">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-primary" />
                        Loading super administrators...
                      </td>
                    </tr>
                  ) : currentList.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="h-32 text-center text-muted-foreground">
                        {search ? (
                          <span>No super admins matching "{search}".</span>
                        ) : (
                          <span>No super administrators found.</span>
                        )}
                      </td>
                    </tr>
                  ) : (
                    currentList.map((user) => {
                      const isSelf = currentUser?._id === user._id || currentUser?.email === user.email;
                      const isRoot = user.email === "superadmin@platform.com";

                      return (
                        <tr
                          key={user._id}
                          className="border-b transition-colors hover:bg-muted/40"
                        >
                          <td className="p-4 align-middle">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-700 font-semibold text-xs border border-purple-200">
                                <Shield className="h-4 w-4" />
                              </div>
                              <div>
                                <div className="font-medium text-foreground flex items-center gap-1.5">
                                  <span>{user.name || "Platform Admin"}</span>
                                  {isSelf && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px] py-0 px-1.5 bg-blue-50 text-blue-700 border-blue-200"
                                    >
                                      You
                                    </Badge>
                                  )}
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  Multi-Tenant System Operator
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="p-4 align-middle font-mono text-xs text-muted-foreground">
                            {user.email}
                          </td>
                          <td className="p-4 align-middle">
                            <Badge
                              className={
                                user.role === "SUPER_ADMIN"
                                  ? "bg-purple-100 text-purple-800 border-purple-300 font-semibold"
                                  : "bg-blue-100 text-blue-800 border-blue-300"
                              }
                            >
                              <ShieldCheck className="h-3 w-3 mr-1" />
                              {user.role === "SUPER_ADMIN" ? "Super Admin" : "System Admin"}
                            </Badge>
                          </td>
                          <td className="p-4 align-middle">
                            <Badge
                              variant="secondary"
                              className="bg-emerald-50 text-emerald-700 border-emerald-200"
                            >
                              Active
                            </Badge>
                          </td>
                          <td className="p-4 align-middle text-xs text-muted-foreground">
                            {user.createdAt
                              ? new Date(user.createdAt).toLocaleDateString(undefined, {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })
                              : "N/A"}
                          </td>
                          <td className="p-4 align-middle text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                asChild
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs gap-1.5"
                              >
                                <Link href="/admin">
                                  <span>System Console</span>
                                  <ExternalLink className="h-3 w-3" />
                                </Link>
                              </Button>
                              {!isSelf && !isRoot && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10 h-8 px-2"
                                  onClick={() => setUserToDelete(user)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!accessUser} onOpenChange={(open) => !open && setAccessUser(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Church access</DialogTitle>
            <DialogDescription>
              {accessUser?.name || accessUser?.email} — choose their church, and whether they can switch between all churches in the app.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Church</label>
              <select
                value={accessChurch}
                onChange={(e) => setAccessChurch(e.target.value)}
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="" disabled>
                  Not chosen yet
                </option>
                {churchOptions.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.city ? `${c.name} (${c.city})` : c.name}
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-start gap-3 rounded-md border p-3 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4"
                checked={accessAll}
                onChange={(e) => setAccessAll(e.target.checked)}
              />
              <span>
                <span className="text-sm font-medium">Access to all churches</span>
                <span className="block text-xs text-muted-foreground">
                  They can switch to any church in the app without sending a request.
                </span>
              </span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAccessUser(null)} disabled={isSavingAccess}>
              Cancel
            </Button>
            <Button onClick={saveAccess} disabled={isSavingAccess}>
              {isSavingAccess && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!userToDelete} onOpenChange={(open) => !open && setUserToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              Confirm Delete User
            </DialogTitle>
            <DialogDescription className="pt-2">
              Are you sure you want to delete user account{" "}
              <strong className="text-foreground">
                {userToDelete?.name || userToDelete?.email}
              </strong>{" "}
              ({userToDelete?.email})?
              {userToDelete?.role === "CHURCH_ADMIN" && (
                <div className="mt-2 p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                  ⚠️ <strong>Warning:</strong> This user is the designated administrator of a church assembly. Deleting them will leave the church without an assigned admin login until a replacement is configured.
                </div>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button
              variant="outline"
              onClick={() => setUserToDelete(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteUser}
              disabled={isDeleting}
              className="gap-2"
            >
              {isDeleting ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Delete User
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
