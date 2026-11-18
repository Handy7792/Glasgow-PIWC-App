"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Key,
  Copy,
  Check,
  Trash2,
  Search,
  Activity,
  Layers,
  Sparkles,
  ShieldAlert,
  Building2,
  Lock,
} from "lucide-react";

interface ApiKeyItem {
  _id: string;
  name: string;
  prefix: string;
  church?: {
    _id: string;
    name: string;
    slug: string;
  };
  createdBy?: {
    name: string;
    email: string;
    role: string;
  };
  scopes: string[];
  isActive: boolean;
  usageCount: number;
  lastUsedAt?: string;
  expiresAt?: string | null;
  createdAt: string;
}

interface ApiEndpointItem {
  _id: string;
  name: string;
  category: string;
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  endpoint: string;
  isPublicApi: boolean;
  requiredScope: string;
  description?: string;
}

export default function SuperAdminApiKeysPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("keys");
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [catalog, setCatalog] = useState<ApiEndpointItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Search & Filters
  const [catalogSearch, setCatalogSearch] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("ALL");
  const [churchSearchFilter, setChurchSearchFilter] = useState("");

  // Delete / Revoke Dialog state
  const [deletingKey, setDeletingKey] = useState<ApiKeyItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch API Keys
  const fetchKeys = async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api-keys");
      if (res?.success) {
        setKeys(res.data || []);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to load API keys");
    } finally {
      setLoading(false);
    }
  };

  // Fetch Catalog
  const fetchCatalog = async () => {
    try {
      setCatalogLoading(true);
      const res = await apiFetch("/api-keys/catalog");
      if (res?.success) {
        setCatalog(res.data || []);
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to load API catalog");
    } finally {
      setCatalogLoading(false);
    }
  };

  useEffect(() => {
    fetchKeys();
    fetchCatalog();
  }, []);

  // Handle Toggle Key Active Status
  const handleToggleActive = async (key: ApiKeyItem) => {
    try {
      const res = await apiFetch(`/api-keys/${key._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !key.isActive }),
      });
      if (res?.success) {
        toast.success(`API key ${!key.isActive ? "activated" : "disabled"}`);
        setKeys(prev =>
          prev.map(k => (k._id === key._id ? { ...k, isActive: !key.isActive } : k))
        );
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to toggle API key status");
    }
  };

  // Handle Remove / Delete Key
  const handleDelete = async () => {
    if (!deletingKey) return;
    try {
      setDeleting(true);
      const res = await apiFetch(`/api-keys/${deletingKey._id}`, {
        method: "DELETE",
      });
      if (res?.success) {
        toast.success("API key permanently removed and revoked");
        setDeletingKey(null);
        fetchKeys();
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to delete API key");
    } finally {
      setDeleting(false);
    }
  };

  // Handle Toggle Endpoint Access in Catalog
  const handleToggleCatalogAccess = async (endpoint: ApiEndpointItem) => {
    try {
      const nextState = !endpoint.isPublicApi;
      const res = await apiFetch(`/api-keys/catalog/${endpoint._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isPublicApi: nextState }),
      });
      if (res?.success) {
        toast.success(
          `${endpoint.method} ${endpoint.endpoint} is now ${nextState ? "Enabled" : "Disabled"} for API keys`
        );
        setCatalog(prev =>
          prev.map(item =>
            item._id === endpoint._id ? { ...item, isPublicApi: nextState } : item
          )
        );
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to update endpoint access");
    }
  };

  // Filter keys by church search
  const filteredKeys = keys.filter(k => {
    if (!churchSearchFilter.trim()) return true;
    const term = churchSearchFilter.toLowerCase();
    const churchName = k.church?.name?.toLowerCase() || "";
    const keyName = k.name?.toLowerCase() || "";
    const prefix = k.prefix?.toLowerCase() || "";
    return churchName.includes(term) || keyName.includes(term) || prefix.includes(term);
  });

  // Filter Catalog Items
  const filteredCatalog = catalog.filter(item => {
    const matchesSearch =
      item.endpoint.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      item.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      item.category.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(catalogSearch.toLowerCase()));

    const matchesCategory =
      selectedCategoryFilter === "ALL" || item.category === selectedCategoryFilter;

    return matchesSearch && matchesCategory;
  });

  // Group filtered catalog by category
  const groupedCatalog = filteredCatalog.reduce((acc, curr) => {
    acc[curr.category] = acc[curr.category] || [];
    acc[curr.category].push(curr);
    return acc;
  }, {} as Record<string, ApiEndpointItem[]>);

  // Method Badge styling
  const getMethodBadge = (method: string) => {
    switch (method) {
      case "GET":
        return <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-xs">GET</Badge>;
      case "POST":
        return <Badge className="bg-blue-600 hover:bg-blue-700 text-white font-mono text-xs">POST</Badge>;
      case "PATCH":
        return <Badge className="bg-amber-600 hover:bg-amber-700 text-white font-mono text-xs">PATCH</Badge>;
      case "PUT":
        return <Badge className="bg-purple-600 hover:bg-purple-700 text-white font-mono text-xs">PUT</Badge>;
      case "DELETE":
        return <Badge className="bg-rose-600 hover:bg-rose-700 text-white font-mono text-xs">DELETE</Badge>;
      default:
        return <Badge variant="outline">{method}</Badge>;
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Key className="w-8 h-8 text-primary" /> Platform API Keys Oversight
          </h2>
          <p className="text-muted-foreground mt-1">
            Global oversight of church-generated API keys. Super Admins can inspect active keys and remove or revoke access.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10 py-1.5 px-3 text-xs font-semibold flex items-center gap-1.5">
            <Lock className="size-3.5" />
            <span>Super Admin: Oversight &amp; Revocation (Creation restricted to Church Admins)</span>
          </Badge>
        </div>
      </div>

      {/* Tabs Layout */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="keys" className="gap-2">
            <Key className="w-4 h-4" /> API Keys ({keys.length})
          </TabsTrigger>
          <TabsTrigger value="catalog" className="gap-2">
            <Layers className="w-4 h-4" /> API Catalog &amp; Controls ({catalog.length})
          </TabsTrigger>
        </TabsList>

        {/* ──────────────────────── TAB 1: API KEYS ──────────────────────── */}
        <TabsContent value="keys" className="space-y-6">
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Church Keys</CardTitle>
                <Key className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{keys.length}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Active across registered church assemblies
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Keys</CardTitle>
                <Activity className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600">
                  {keys.filter(k => k.isActive).length}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Ready to accept automated requests
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total API Requests</CardTitle>
                <Sparkles className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {keys.reduce((sum, k) => sum + (k.usageCount || 0), 0)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Cumulative automation calls
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Search bar for keys */}
          <div className="flex items-center gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 absolute left-2.5 top-3 text-muted-foreground" />
              <Input
                placeholder="Filter by church, key name, or prefix..."
                value={churchSearchFilter}
                onChange={e => setChurchSearchFilter(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          {/* API Keys Table */}
          <Card>
            <CardHeader>
              <CardTitle>Registered Church API Keys</CardTitle>
              <CardDescription>
                Church administrators create and manage keys for their assemblies. You can inspect usage and permanently remove or revoke any key.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="p-8 text-center text-muted-foreground">Loading API keys...</div>
              ) : filteredKeys.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <Key className="w-12 h-12 mx-auto text-muted-foreground opacity-50" />
                  <p className="font-medium text-lg">No Church API Keys Found</p>
                  <p className="text-sm text-muted-foreground max-w-md mx-auto">
                    {churchSearchFilter
                      ? "No API keys match your filter. Try clearing the search."
                      : "No API keys have been generated by churches yet. When local church administrators generate keys from their portal, they will appear here for oversight."}
                  </p>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Church Assembly</TableHead>
                        <TableHead>Key Name</TableHead>
                        <TableHead>Key Prefix</TableHead>
                        <TableHead>Allowed Scopes</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Requests</TableHead>
                        <TableHead>Last Used</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredKeys.map(key => (
                        <TableRow key={key._id}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Building2 className="size-3.5 text-muted-foreground shrink-0" />
                              <Badge variant="outline" className="font-semibold text-xs text-blue-700 bg-blue-50/60 border-blue-200">
                                {key.church?.name || "Church Assembly"}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="font-semibold">{key.name}</TableCell>
                          <TableCell>
                            <code className="text-xs bg-muted px-2 py-1 rounded font-mono text-muted-foreground">
                              {key.prefix}
                            </code>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {key.scopes.includes("*") ? (
                                <Badge variant="secondary" className="text-xs">
                                  All Categories (*)
                                </Badge>
                              ) : (
                                key.scopes.map(scope => (
                                  <Badge key={scope} variant="outline" className="text-xs">
                                    {scope}
                                  </Badge>
                                ))
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Switch
                                checked={key.isActive}
                                onCheckedChange={() => handleToggleActive(key)}
                              />
                              <span className={`text-xs ${key.isActive ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
                                {key.isActive ? "Active" : "Disabled"}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs">{key.usageCount || 0}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {key.lastUsedAt
                              ? new Date(key.lastUsedAt).toLocaleString()
                              : "Never"}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setDeletingKey(key)}
                              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 text-xs h-8"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove Key
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ──────────────────────── TAB 2: API CATALOG ──────────────────────── */}
        <TabsContent value="catalog" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <CardTitle>API Catalog &amp; Access Control</CardTitle>
                  <CardDescription>
                    Browse all available church endpoints. Turn access ON or OFF for each individual endpoint to control what automations can do.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative w-64">
                    <Search className="w-4 h-4 absolute left-2.5 top-3 text-muted-foreground" />
                    <Input
                      placeholder="Search endpoints or paths..."
                      value={catalogSearch}
                      onChange={e => setCatalogSearch(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap gap-1.5 pt-3">
                <Button
                  size="sm"
                  variant={selectedCategoryFilter === "ALL" ? "default" : "outline"}
                  onClick={() => setSelectedCategoryFilter("ALL")}
                >
                  All Categories ({catalog.length})
                </Button>
                {Array.from(new Set(catalog.map(c => c.category))).map(cat => (
                  <Button
                    key={cat}
                    size="sm"
                    variant={selectedCategoryFilter === cat ? "default" : "outline"}
                    onClick={() => setSelectedCategoryFilter(cat)}
                  >
                    {cat} ({catalog.filter(c => c.category === cat).length})
                  </Button>
                ))}
              </div>
            </CardHeader>
            <CardContent>
              {catalogLoading ? (
                <div className="p-8 text-center text-muted-foreground">Loading catalog...</div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(groupedCatalog).map(([category, endpoints]) => (
                    <div key={category} className="space-y-3">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-base">{category}</h3>
                        <Badge variant="outline" className="text-xs">
                          {endpoints.length} endpoints
                        </Badge>
                      </div>

                      <div className="rounded-md border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-20">Method</TableHead>
                              <TableHead>Endpoint Path</TableHead>
                              <TableHead>Action / Name</TableHead>
                              <TableHead>Required Scope</TableHead>
                              <TableHead className="text-right">API Access</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {endpoints.map(ep => (
                              <TableRow key={ep._id}>
                                <TableCell>{getMethodBadge(ep.method)}</TableCell>
                                <TableCell>
                                  <code className="text-xs font-mono font-bold bg-muted px-2 py-1 rounded">
                                    {ep.endpoint}
                                  </code>
                                </TableCell>
                                <TableCell>
                                  <div className="font-medium text-sm">{ep.name}</div>
                                  {ep.description && (
                                    <div className="text-xs text-muted-foreground">{ep.description}</div>
                                  )}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs font-mono">
                                    {ep.requiredScope}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <Switch
                                      checked={ep.isPublicApi}
                                      onCheckedChange={() => handleToggleCatalogAccess(ep)}
                                    />
                                    <span
                                      className={`text-xs font-semibold ${
                                        ep.isPublicApi ? "text-emerald-600" : "text-muted-foreground"
                                      }`}
                                    >
                                      {ep.isPublicApi ? "Enabled" : "Disabled"}
                                    </span>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ──────────────────────── DIALOG: DELETE / REMOVE CONFIRMATION ──────────────────────── */}
      <Dialog open={!!deletingKey} onOpenChange={() => setDeletingKey(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Remove &amp; Revoke API Key?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently remove <strong>{deletingKey?.name}</strong> (for <strong>{deletingKey?.church?.name || "Church Assembly"}</strong>)? Automations using this key will immediately lose access. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingKey(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Removing..." : "Permanently Remove Key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
