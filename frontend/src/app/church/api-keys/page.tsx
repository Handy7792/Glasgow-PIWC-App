"use client";

import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Key,
  Plus,
  Copy,
  Check,
  MoreHorizontal,
  RefreshCw,
  Trash2,
  Edit,
  ShieldAlert,
  Search,
  ExternalLink,
  Activity,
  Layers,
  Sparkles,
} from "lucide-react";

interface ApiKeyItem {
  _id: string;
  name: string;
  prefix: string;
  church?: {
    _id: string;
    name: string;
    slug: string;
    logo_url?: string;
  };
  scopes: string[];
  isActive: boolean;
  usageCount: number;
  lastUsedAt?: string;
  expiresAt?: string;
  createdAt: string;
}

interface ApiEndpointItem {
  _id: string;
  category: string;
  name: string;
  endpoint: string;
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  isPublicApi: boolean;
  description?: string;
}

const CATEGORY_OPTIONS = [
  "Sermons",
  "Sermon Categories",
  "Events",
  "Devotionals",
  "Bible",
  "Prayer",
  "Community",
  "Watch Live",
  "Church Info",
  "Legal",
];

export default function ApiKeysPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const [activeTab, setActiveTab] = useState("keys");
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [catalog, setCatalog] = useState<ApiEndpointItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Search & Filters
  const [catalogSearch, setCatalogSearch] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("ALL");

  // Create Key Dialog state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [allScopesChecked, setAllScopesChecked] = useState(true);
  const [selectedScopes, setSelectedScopes] = useState<string[]>([]);
  const [expiryDays, setExpiryDays] = useState<string>("never");
  const [creating, setCreating] = useState(false);

  // Reveal Key Dialog state
  const [revealKey, setRevealKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Edit Key Dialog state
  const [editingKey, setEditingKey] = useState<ApiKeyItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editScopes, setEditScopes] = useState<string[]>([]);
  const [editAllScopes, setEditAllScopes] = useState(false);
  const [updating, setUpdating] = useState(false);

  // Delete Dialog state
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

  // Handle Create API Key
  const handleCreate = async () => {
    if (!createName.trim()) {
      toast.error("Please enter a name for the API key");
      return;
    }

    try {
      setCreating(true);
      const scopes = allScopesChecked ? ["*"] : selectedScopes;

      let expiresAt: string | null = null;
      if (expiryDays !== "never") {
        const d = new Date();
        d.setDate(d.getDate() + parseInt(expiryDays));
        expiresAt = d.toISOString();
      }

      const res = await apiFetch("/api-keys", {
        method: "POST",
        body: JSON.stringify({
          name: createName.trim(),
          scopes,
          expiresAt,
        }),
      });

      if (res?.success) {
        toast.success("API key generated successfully!");
        setIsCreateOpen(false);
        setRevealKey(res.data.rawKey);
        setCreateName("");
        setAllScopesChecked(true);
        setSelectedScopes([]);
        setExpiryDays("never");
        fetchKeys();
      } else {
        toast.error(res?.message || "Failed to create API key");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to create API key");
    } finally {
      setCreating(false);
    }
  };

  // Handle Toggle Key Active Status
  const handleToggleActive = async (key: ApiKeyItem) => {
    try {
      const res = await apiFetch(`/api-keys/${key._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !key.isActive }),
      });
      if (res?.success) {
        toast.success(`Key ${!key.isActive ? "activated" : "deactivated"}`);
        setKeys(prev =>
          prev.map(k => (k._id === key._id ? { ...k, isActive: !k.isActive } : k))
        );
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to update status");
    }
  };

  // Handle Regenerate Key
  const handleRegenerate = async (id: string) => {
    try {
      const res = await apiFetch(`/api-keys/${id}/regenerate`, {
        method: "POST",
      });
      if (res?.success) {
        toast.success("API key regenerated with a new secret!");
        setRevealKey(res.data.rawKey);
        fetchKeys();
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to regenerate API key");
    }
  };

  // Handle Open Edit Modal
  const openEdit = (key: ApiKeyItem) => {
    setEditingKey(key);
    setEditName(key.name);
    if (key.scopes.includes("*")) {
      setEditAllScopes(true);
      setEditScopes([]);
    } else {
      setEditAllScopes(false);
      setEditScopes(key.scopes);
    }
  };

  // Handle Save Edit
  const handleSaveEdit = async () => {
    if (!editingKey) return;
    try {
      setUpdating(true);
      const scopes = editAllScopes ? ["*"] : editScopes;
      const res = await apiFetch(`/api-keys/${editingKey._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editName.trim(),
          scopes,
        }),
      });
      if (res?.success) {
        toast.success("API key updated successfully");
        setEditingKey(null);
        fetchKeys();
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to update API key");
    } finally {
      setUpdating(false);
    }
  };

  // Handle Delete Key
  const handleDelete = async () => {
    if (!deletingKey) return;
    try {
      setDeleting(true);
      const res = await apiFetch(`/api-keys/${deletingKey._id}`, {
        method: "DELETE",
      });
      if (res?.success) {
        toast.success("API key permanently revoked");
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

  // Helper copy text
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
    toast.success("Copied to clipboard!");
  };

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
            <Key className="w-8 h-8 text-primary" /> API Keys & Integrations
          </h2>
          <p className="text-muted-foreground mt-1">
            Generate and manage API keys for n8n, Make, and AI automations, and configure granular access controls.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isSuperAdmin ? (
            <Badge variant="outline" className="border-blue-300 text-blue-700 bg-blue-50 py-1 px-3 text-xs">
              Super Admin View: Oversight of all churches (Revocation authority)
            </Badge>
          ) : (
            <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" /> Create API Key
            </Button>
          )}
        </div>
      </div>

      {/* Tabs Layout */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="keys" className="gap-2">
            <Key className="w-4 h-4" /> API Keys ({keys.length})
          </TabsTrigger>
          <TabsTrigger value="catalog" className="gap-2">
            <Layers className="w-4 h-4" /> API Catalog & Controls ({catalog.length})
          </TabsTrigger>
        </TabsList>

        {/* ──────────────────────── TAB 1: API KEYS ──────────────────────── */}
        <TabsContent value="keys" className="space-y-6">
          {/* Summary Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total API Keys</CardTitle>
                <Key className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{keys.length}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Active in production or integrations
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
                  Requests served via API keys
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Keys Table Card */}
          <Card>
            <CardHeader>
              <CardTitle>Your API Keys</CardTitle>
              <CardDescription>
                API keys authorize external services (like n8n, Make, or Zapier) to call your church backend APIs securely.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="p-8 text-center text-muted-foreground">Loading API keys...</div>
              ) : keys.length === 0 ? (
                <div className="p-12 text-center space-y-3">
                  <Key className="w-12 h-12 mx-auto text-muted-foreground opacity-50" />
                  <p className="font-medium text-lg">No API keys created yet</p>
                  <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                    Generate an API key to connect n8n, Make, or custom automation workflows to your Church App.
                  </p>
                  <Button onClick={() => setIsCreateOpen(true)} className="mt-2">
                    <Plus className="w-4 h-4 mr-2" /> Create First Key
                  </Button>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {isSuperAdmin && <TableHead>Church</TableHead>}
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
                      {keys.map(key => (
                        <TableRow key={key._id}>
                          {isSuperAdmin && (
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="font-semibold text-xs text-blue-700 bg-blue-50/60 border-blue-200">
                                  {key.church?.name || "PIWC Stoneyburn"}
                                </Badge>
                              </div>
                            </TableCell>
                          )}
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
                            {isSuperAdmin ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setDeletingKey(key)}
                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 text-xs h-8"
                              >
                                <Trash2 className="w-3.5 h-3.5 mr-1" /> Revoke Key
                              </Button>
                            ) : (
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="w-4 h-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => openEdit(key)}>
                                    <Edit className="w-4 h-4 mr-2" /> Edit Details
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleRegenerate(key._id)}>
                                    <RefreshCw className="w-4 h-4 mr-2" /> Regenerate Secret
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setDeletingKey(key)}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Trash2 className="w-4 h-4 mr-2" /> Revoke Key
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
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
                  <CardTitle>API Catalog & Access Control</CardTitle>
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
                  className="text-xs h-7"
                >
                  All ({catalog.length})
                </Button>
                {CATEGORY_OPTIONS.map(cat => {
                  const count = catalog.filter(c => c.category === cat).length;
                  if (count === 0) return null;
                  return (
                    <Button
                      key={cat}
                      size="sm"
                      variant={selectedCategoryFilter === cat ? "default" : "outline"}
                      onClick={() => setSelectedCategoryFilter(cat)}
                      className="text-xs h-7"
                    >
                      {cat} ({count})
                    </Button>
                  );
                })}
              </div>
            </CardHeader>
            <CardContent>
              {catalogLoading ? (
                <div className="p-8 text-center text-muted-foreground">Loading catalog...</div>
              ) : Object.keys(groupedCatalog).length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  No endpoints matched your search criteria.
                </div>
              ) : (
                <div className="space-y-6">
                  {Object.entries(groupedCatalog).map(([category, endpoints]) => (
                    <div key={category} className="space-y-2">
                      <div className="flex items-center justify-between border-b pb-2">
                        <h3 className="font-semibold text-lg flex items-center gap-2">
                          <Layers className="w-4 h-4 text-primary" /> {category}
                          <Badge variant="outline" className="text-xs font-normal">
                            {endpoints.filter(e => e.isPublicApi).length}/{endpoints.length} Enabled
                          </Badge>
                        </h3>
                      </div>

                      <div className="rounded-md border">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-20">Method</TableHead>
                              <TableHead className="w-[320px]">Endpoint Path</TableHead>
                              <TableHead>Purpose & Description</TableHead>
                              <TableHead className="text-right w-36">API Access</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {endpoints.map(ep => (
                              <TableRow key={ep._id}>
                                <TableCell>{getMethodBadge(ep.method)}</TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <code className="text-xs font-mono bg-muted px-2 py-1 rounded">
                                      {ep.endpoint}
                                    </code>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-6 w-6 text-muted-foreground hover:text-foreground"
                                      onClick={() => copyToClipboard(ep.endpoint)}
                                      title="Copy path"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </Button>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="font-medium text-sm">{ep.name}</div>
                                  {ep.description && (
                                    <div className="text-xs text-muted-foreground">
                                      {ep.description}
                                    </div>
                                  )}
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <Switch
                                      checked={ep.isPublicApi}
                                      onCheckedChange={() => handleToggleCatalogAccess(ep)}
                                    />
                                    <span
                                      className={`text-xs w-16 text-left ${
                                        ep.isPublicApi
                                          ? "text-emerald-600 font-medium"
                                          : "text-muted-foreground"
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

      {/* ──────────────────────── DIALOG: CREATE KEY ──────────────────────── */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New API Key</DialogTitle>
            <DialogDescription>
              Assign a recognizable name and select which categories this key can access.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="key-name">Key Name</Label>
              <Input
                id="key-name"
                placeholder="e.g. n8n Automation, Zapier Sync, Mobile AI Agent"
                value={createName}
                onChange={e => setCreateName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Scope Permissions</Label>
              <div className="flex items-center space-x-2 pb-2 border-b">
                <Checkbox
                  id="scope-all"
                  checked={allScopesChecked}
                  onCheckedChange={checked => {
                    setAllScopesChecked(!!checked);
                    if (checked) setSelectedScopes([]);
                  }}
                />
                <label
                  htmlFor="scope-all"
                  className="text-sm font-semibold leading-none cursor-pointer"
                >
                  Full Access to All Allowed Categories (*)
                </label>
              </div>

              {!allScopesChecked && (
                <div className="grid grid-cols-2 gap-2 pt-1 max-h-48 overflow-y-auto pr-1">
                  {CATEGORY_OPTIONS.map(cat => {
                    const isChecked = selectedScopes.includes(cat);
                    return (
                      <div key={cat} className="flex items-center space-x-2">
                        <Checkbox
                          id={`cat-${cat}`}
                          checked={isChecked}
                          onCheckedChange={checked => {
                            if (checked) {
                              setSelectedScopes(prev => [...prev, cat]);
                            } else {
                              setSelectedScopes(prev => prev.filter(s => s !== cat));
                            }
                          }}
                        />
                        <label
                          htmlFor={`cat-${cat}`}
                          className="text-xs leading-none cursor-pointer"
                        >
                          {cat}
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="expiry">Key Expiry</Label>
              <select
                id="expiry"
                value={expiryDays}
                onChange={e => setExpiryDays(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              >
                <option value="never">Never Expires (Recommended for ongoing automations)</option>
                <option value="30">Expires in 30 Days</option>
                <option value="90">Expires in 90 Days</option>
                <option value="365">Expires in 1 Year</option>
              </select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={creating}>
              {creating ? "Generating..." : "Generate Key"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ──────────────────────── DIALOG: REVEAL KEY (SHOW ONCE) ──────────────────────── */}
      <Dialog open={!!revealKey} onOpenChange={() => setRevealKey(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <Key className="w-5 h-5" /> API Key Created
            </DialogTitle>
            <DialogDescription className="text-amber-600 font-medium flex items-center gap-1.5 pt-1">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              Make sure to copy your API key now. You will not be able to see it again!
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>Your Secret API Key</Label>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={revealKey || ""}
                  className="font-mono text-xs bg-muted"
                />
                <Button
                  size="icon"
                  onClick={() => revealKey && copyToClipboard(revealKey)}
                >
                  {copiedKey ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-1 bg-muted/60 p-3 rounded-md text-xs font-mono space-y-2">
              <div className="font-semibold text-muted-foreground font-sans">
                How to use in n8n / Make / cURL:
              </div>
              <div className="text-muted-foreground">
                Pass this header with your HTTP requests:
              </div>
              <code className="block bg-background p-2 rounded border select-all">
                X-API-Key: {revealKey}
              </code>
              <div className="text-muted-foreground pt-1">Or via Authorization header:</div>
              <code className="block bg-background p-2 rounded border select-all">
                Authorization: ApiKey {revealKey}
              </code>
            </div>
          </div>

          <DialogFooter>
            <Button onClick={() => setRevealKey(null)} className="w-full">
              I Have Safely Saved My Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ──────────────────────── DIALOG: EDIT KEY ──────────────────────── */}
      <Dialog open={!!editingKey} onOpenChange={() => setEditingKey(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit API Key</DialogTitle>
            <DialogDescription>Update the name and allowed scopes for this key.</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Key Name</Label>
              <Input
                value={editName}
                onChange={e => setEditName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Scope Permissions</Label>
              <div className="flex items-center space-x-2 pb-2 border-b">
                <Checkbox
                  id="edit-scope-all"
                  checked={editAllScopes}
                  onCheckedChange={checked => {
                    setEditAllScopes(!!checked);
                    if (checked) setEditScopes([]);
                  }}
                />
                <label
                  htmlFor="edit-scope-all"
                  className="text-sm font-semibold leading-none cursor-pointer"
                >
                  Full Access to All Allowed Categories (*)
                </label>
              </div>

              {!editAllScopes && (
                <div className="grid grid-cols-2 gap-2 pt-1 max-h-48 overflow-y-auto pr-1">
                  {CATEGORY_OPTIONS.map(cat => {
                    const isChecked = editScopes.includes(cat);
                    return (
                      <div key={cat} className="flex items-center space-x-2">
                        <Checkbox
                          id={`edit-cat-${cat}`}
                          checked={isChecked}
                          onCheckedChange={checked => {
                            if (checked) {
                              setEditScopes(prev => [...prev, cat]);
                            } else {
                              setEditScopes(prev => prev.filter(s => s !== cat));
                            }
                          }}
                        />
                        <label
                          htmlFor={`edit-cat-${cat}`}
                          className="text-xs leading-none cursor-pointer"
                        >
                          {cat}
                        </label>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingKey(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={updating}>
              {updating ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ──────────────────────── DIALOG: DELETE CONFIRMATION ──────────────────────── */}
      <Dialog open={!!deletingKey} onOpenChange={() => setDeletingKey(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" /> Revoke API Key?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to revoke <strong>{deletingKey?.name}</strong>? Any automations (n8n, Make, scripts) using this key will immediately be blocked. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingKey(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Revoking..." : "Revoke & Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
