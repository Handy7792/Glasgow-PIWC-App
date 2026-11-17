"use client"

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { CopyIcon, RefreshCw, Trash2, SmartphoneIcon, RefreshCcw } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { BibleMobilePreview } from "@/components/bible-mobile-preview"

export default function BibleAdminPage() {
  const [loading, setLoading] = useState(true)
  const [health, setHealth] = useState<any>(null)
  const [settings, setSettings] = useState<any>(null)
  const [cacheStats, setCacheStats] = useState<any>(null)
  const [testingConnection, setTestingConnection] = useState(false)
  const [clearingCache, setClearingCache] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [isMobilePreviewOpen, setIsMobilePreviewOpen] = useState(false)
  const [accessStatus, setAccessStatus] = useState<Record<number, 'loading' | true | false | null>>({})

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1'

  const fetchDashboardData = async () => {
    setLoading(true)
    try {
      const [healthRes, settingsRes, cacheRes] = await Promise.all([
        fetch(`${apiUrl}/bible/health`).then(res => res.json()).catch(() => ({ success: false })),
        fetch(`${apiUrl}/bible/settings`).then(res => res.json()).catch(() => ({ success: false })),
        fetch(`${apiUrl}/bible/cache-stats`).then(res => res.json()).catch(() => ({ success: false }))
      ])

      if (healthRes.success) setHealth(healthRes.data)
      if (settingsRes.success) setSettings(settingsRes.data)
      if (cacheRes.success) setCacheStats(cacheRes.data)
    } catch (error) {
      toast.error('Failed to load Bible module data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const handleTestConnection = async () => {
    setTestingConnection(true)
    try {
      const res = await fetch(`${apiUrl}/bible/health`).then(r => r.json())
      if (res.success) {
        setHealth(res.data)
        toast.success('Connection to YouVersion API successful')
      } else {
        toast.error('Connection failed: ' + res.message)
      }
    } catch (err) {
      toast.error('Connection test failed')
    } finally {
      setTestingConnection(false)
    }
  }

  const handleClearCache = async () => {
    if (!confirm('Are you sure you want to clear the Bible cache?')) return;
    
    setClearingCache(true)
    try {
      const res = await fetch(`${apiUrl}/bible/clear-cache`, { method: 'POST' }).then(r => r.json())
      if (res.success) {
        toast.success('Cache cleared successfully')
        fetchDashboardData()
      } else {
        toast.error('Failed to clear cache')
      }
    } catch (err) {
      toast.error('Failed to clear cache')
    } finally {
      setClearingCache(false)
    }
  }

  const handleSyncVersions = async () => {
    setSyncing(true)
    try {
      const res = await fetch(`${apiUrl}/bible/sync-versions`, { method: 'POST' }).then(r => r.json())
      if (res.success) {
        toast.success(res.message || 'Versions synced successfully')
        // Refresh dashboard data to show updated version list
        await fetchDashboardData()
      } else {
        toast.error('Sync failed: ' + (res.message || 'Unknown error'))
      }
    } catch (err) {
      toast.error('Failed to sync versions from YouVersion API')
    } finally {
      setSyncing(false)
    }
  }

  const handleVersionToggle = async (id: number, isActive: boolean) => {
    if (!settings) return;
    // Optimistically update UI immediately
    setSettings((prev: any) => ({
      ...prev,
      versions: prev.versions.map((v: any) => v.id === id ? { ...v, isActive } : v)
    }))

    try {
      // Send single-version patch — much safer than sending the whole array
      const res = await fetch(`${apiUrl}/bible/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ versionId: id, isActive })
      }).then(r => r.json())

      if (res.success) {
        setSettings(res.data)
        toast.success(isActive ? 'Version enabled' : 'Version disabled')
      }
    } catch (err) {
      toast.error('Failed to update version status')
      fetchDashboardData() // Revert on error
    }
  }


  const handleCheckAccess = async (versionId: number) => {
    setAccessStatus(prev => ({ ...prev, [versionId]: 'loading' }))
    try {
      const res = await fetch(`${apiUrl}/bible/versions/${versionId}/access`).then(r => r.json())
      if (res.success && res.data) {
        setAccessStatus(prev => ({ ...prev, [versionId]: res.data.hasAccess }))
      } else {
        setAccessStatus(prev => ({ ...prev, [versionId]: false }))
      }
    } catch (error) {
      setAccessStatus(prev => ({ ...prev, [versionId]: false }))
    }
  }

  const handleDefaultVersionChange = async (versionId: string) => {
    try {
      const res = await fetch(`${apiUrl}/bible/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultVersionId: parseInt(versionId) })
      }).then(r => r.json())

      if (res.success) {
        setSettings(res.data)
        toast.success('Default version updated')
      }
    } catch (err) {
      toast.error('Failed to update default version')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

  if (loading) return <div className="p-8">Loading Bible Module...</div>

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <div className="flex items-center gap-4">
          <h2 className="text-3xl font-bold tracking-tight">Bible Module</h2>
          <Button variant="outline" size="icon" onClick={() => setIsMobilePreviewOpen(true)} title="View Mobile App Visualization" className="rounded-full shrink-0">
            <SmartphoneIcon className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Section 1: API Connection Status */}
        <Card>
          <CardHeader>
            <CardTitle>API Connection Status</CardTitle>
            <CardDescription>YouVersion Platform API details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="font-semibold">Status:</span>
              {health?.status === 'Connected' ? (
                <Badge className="bg-green-500">Connected</Badge>
              ) : (
                <Badge variant="destructive">Disconnected</Badge>
              )}
            </div>
            <div className="text-sm">
              <span className="font-semibold">Live Versions:</span> {health?.live_versions_count ?? '—'}
            </div>
            <div className="text-sm">
              <span className="font-semibold">DB Versions:</span> {health?.db_versions_count ?? '—'}
            </div>
            <div className="text-sm">
              <span className="font-semibold">Active:</span> {health?.active_versions_count ?? '—'}
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="outline" onClick={handleTestConnection} disabled={testingConnection}>
              <RefreshCw className={`mr-2 h-4 w-4 ${testingConnection ? 'animate-spin' : ''}`} />
              Test Connection
            </Button>
          </CardFooter>
        </Card>

        {/* Section 4: Cache Management */}
        <Card>
          <CardHeader>
            <CardTitle>Cache Management</CardTitle>
            <CardDescription>Manage in-memory API cache</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm">
              <span className="font-semibold">Books Cached:</span> {cacheStats?.books || 0}
            </div>
            <div className="text-sm">
              <span className="font-semibold">Chapters Cached:</span> {cacheStats?.chapters || 0}
            </div>
            <div className="text-sm">
              <span className="font-semibold">Verses Cached:</span> {cacheStats?.verses || 0}
            </div>
            <div className="text-sm">
              <span className="font-semibold">Total Keys:</span> {cacheStats?.total || 0}
            </div>
          </CardContent>
          <CardFooter>
            <Button variant="destructive" onClick={handleClearCache} disabled={clearingCache}>
              <Trash2 className="mr-2 h-4 w-4" />
              Clear Bible Cache
            </Button>
          </CardFooter>
        </Card>

        {/* Section: App Developer Info */}
        <Card>
          <CardHeader>
            <CardTitle>App Developer Info</CardTitle>
            <CardDescription>API endpoints for the mobile app</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-sm p-3 bg-muted rounded-md flex justify-between items-center">
              <span className="truncate mr-2 font-mono">{apiUrl}/bible/versions</span>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(`${apiUrl}/bible/versions`)}>
                <CopyIcon className="h-4 w-4" />
              </Button>
            </div>
            <div className="text-sm p-3 bg-muted rounded-md flex justify-between items-center">
              <span className="truncate mr-2 font-mono">{apiUrl}/bible/books?version=111</span>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(`${apiUrl}/bible/books?version=111`)}>
                <CopyIcon className="h-4 w-4" />
              </Button>
            </div>
            <div className="text-sm p-3 bg-muted rounded-md flex justify-between items-center">
              <span className="truncate mr-2 font-mono">{apiUrl}/bible/books/GEN/chapters?version=111</span>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(`${apiUrl}/bible/books/GEN/chapters?version=111`)}>
                <CopyIcon className="h-4 w-4" />
              </Button>
            </div>
            <div className="text-sm p-3 bg-muted rounded-md flex justify-between items-center">
              <span className="truncate mr-2 font-mono">{apiUrl}/bible/books/GEN/chapters/1?version=111</span>
              <Button variant="ghost" size="sm" onClick={() => copyToClipboard(`${apiUrl}/bible/books/GEN/chapters/1?version=111`)}>
                <CopyIcon className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section 2: Supported Versions */}
      <Card className="w-full mb-4">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Supported Bible Versions</CardTitle>
              <CardDescription>
                Manage available translations for the mobile app.
                Versions are fetched live from YouVersion API — no code changes needed when new ones are added.
              </CardDescription>
            </div>
            <Button variant="outline" onClick={handleSyncVersions} disabled={syncing} className="shrink-0">
              <RefreshCcw className={`mr-2 h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
              {syncing ? 'Syncing...' : 'Sync Versions'}
            </Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Abbr</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Books</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead>Access</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {settings?.versions?.map((version: any) => (
                  <TableRow key={version.id}>
                    <TableCell className="font-medium">{version.name}</TableCell>
                    <TableCell>{version.abbreviation}</TableCell>
                    <TableCell>{version.id}</TableCell>
                    <TableCell>
                      {version.booksCount ? (
                        <Badge variant={version.booksCount === 66 ? 'outline' : 'secondary'} className="text-xs">
                          {version.booksCount}
                        </Badge>
                      ) : '—'}
                    </TableCell>
                    <TableCell>
                      <Checkbox 
                        checked={version.isActive} 
                        onCheckedChange={(checked) => handleVersionToggle(version.id, !!checked)}
                      />
                    </TableCell>
                    <TableCell>
                      {accessStatus[version.id] === 'loading' ? (
                        <Badge variant="outline" className="text-muted-foreground animate-pulse">Testing...</Badge>
                      ) : accessStatus[version.id] === true ? (
                        <Badge className="bg-green-500">Has Access</Badge>
                      ) : accessStatus[version.id] === false ? (
                        <Badge variant="destructive">No Access</Badge>
                      ) : (
                        <Button variant="outline" size="sm" onClick={() => handleCheckAccess(version.id)}>
                          Test
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Default Version Setting */}
          <Card>
            <CardHeader>
              <CardTitle>Default Version Setting</CardTitle>
              <CardDescription>The translation shown first to users</CardDescription>
            </CardHeader>
            <CardContent>
              {settings && (
                <Select value={settings.defaultVersionId?.toString()} onValueChange={handleDefaultVersionChange}>
                  <SelectTrigger className="w-[280px]">
                    <SelectValue placeholder="Select version" />
                  </SelectTrigger>
                  <SelectContent>
                    {settings.versions?.filter((v: any) => v.isActive).map((version: any) => (
                      <SelectItem key={version.id} value={version.id.toString()}>
                        {version.abbreviation} — {version.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </CardContent>
          </Card>

          {/* Sync Info Card */}
          <Card>
            <CardHeader>
              <CardTitle>How Dynamic Sync Works</CardTitle>
              <CardDescription>Zero-maintenance version management</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>📡 <strong>On first boot</strong> — Backend auto-fetches all available English Bible versions from YouVersion API and seeds the database.</p>
              <p>🔄 <strong>Sync Versions button</strong> — Re-fetches the live list. New versions are added automatically with Active = ON. Existing toggle states are preserved.</p>
              <p>📱 <strong>Mobile app</strong> — API endpoints are frozen. No app update needed ever.</p>
              <p>⏱ <strong>Cache</strong> — Version list is cached for 24h. Clear cache to force an immediate refresh.</p>
            </CardContent>
          </Card>
      </div>

      <Dialog open={isMobilePreviewOpen} onOpenChange={setIsMobilePreviewOpen}>
        <DialogContent className="sm:max-w-max bg-transparent border-none shadow-none p-0 flex justify-center [&>button]:hidden">
          <DialogTitle className="sr-only">Bible App Preview</DialogTitle>
          <BibleMobilePreview />
        </DialogContent>
      </Dialog>
    </div>
  )
}
