"use client"

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"
import { toast } from "sonner"
import { ArrowRight, Check, Globe, Loader2, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

type Status = "pending" | "approved" | "rejected" | "cancelled"
type RequestType = "change" | "all_access"

type ChurchRequest = {
  _id: string
  type: RequestType
  status: Status
  reason?: string
  reviewNote?: string
  createdAt: string
  reviewedAt?: string | null
  user?: { _id: string; name?: string; email?: string; role?: string } | null
  fromChurch?: { name: string; city?: string } | null
  toChurch?: { name: string; city?: string } | null
  reviewedBy?: { name?: string; email?: string } | null
}

const STATUS_TABS: { value: Status; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
]

const TYPE_FILTERS: { value: "" | RequestType; label: string }[] = [
  { value: "", label: "All types" },
  { value: "change", label: "Change church" },
  { value: "all_access", label: "All churches" },
]

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—"

const churchLabel = (c?: { name: string; city?: string } | null) =>
  c ? (c.city ? `${c.name} (${c.city})` : c.name) : "Not chosen"

export default function ChurchRequestsPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const [status, setStatus] = useState<Status>("pending")
  const [type, setType] = useState<"" | RequestType>("")
  const [requests, setRequests] = useState<ChurchRequest[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reviewing, setReviewing] = useState<{ request: ChurchRequest; action: "approve" | "reject" } | null>(null)
  const [note, setNote] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!authLoading && user && user.role !== "SUPER_ADMIN") {
      toast.error("Access denied: church requests are reviewed by the Platform Super Administrator.")
      router.replace("/church/dashboard")
    }
  }, [user, authLoading, router])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ status, limit: "100" })
      if (type) params.set("type", type)
      const res = await apiFetch(`/church-requests?${params}`, { cache: "no-store" })
      setRequests(res.data || [])
      setPendingCount(res.meta?.pendingCount ?? 0)
    } catch (err: any) {
      toast.error(err.message || "Failed to load church requests")
    } finally {
      setLoading(false)
    }
  }, [status, type])

  useEffect(() => {
    load()
  }, [load])

  const openReview = (request: ChurchRequest, action: "approve" | "reject") => {
    setNote("")
    setReviewing({ request, action })
  }

  const submitReview = async () => {
    if (!reviewing) return
    setSaving(true)
    try {
      const res = await apiFetch(`/church-requests/${reviewing.request._id}`, {
        method: "PATCH",
        body: JSON.stringify({ action: reviewing.action, note: note.trim() || undefined }),
      })
      toast.success(res.message || "Saved")
      setReviewing(null)
      load()
    } catch (err: any) {
      toast.error(err.message || "Failed to save")
    } finally {
      setSaving(false)
    }
  }

  const describe = (r: ChurchRequest) =>
    r.type === "change" ? (
      <div className="flex flex-wrap items-center gap-1.5 text-sm">
        <span className="text-muted-foreground">{churchLabel(r.fromChurch)}</span>
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-medium">{churchLabel(r.toChurch)}</span>
      </div>
    ) : (
      <div className="flex items-center gap-1.5 text-sm font-medium">
        <Globe className="h-3.5 w-3.5 text-amber-600" /> Access to all churches
        {r.fromChurch && <span className="font-normal text-muted-foreground">· now in {churchLabel(r.fromChurch)}</span>}
      </div>
    )

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Church Requests</h2>
          <p className="text-sm text-muted-foreground">
            Members choose their church once. Approve here when they ask to move church or to see all churches.
          </p>
        </div>
        {pendingCount > 0 && (
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100">
            {pendingCount} waiting
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border bg-muted/40 p-1">
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setStatus(t.value)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                status === t.value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              {t.value === "pending" && pendingCount > 0 ? ` (${pendingCount})` : ""}
            </button>
          ))}
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "" | RequestType)}
          className="h-9 rounded-md border bg-background px-3 text-sm"
        >
          {TYPE_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{STATUS_TABS.find((t) => t.value === status)?.label} requests</CardTitle>
          <CardDescription>
            {status === "pending"
              ? "The member gets a notification on their phone when you decide."
              : "Requests that have already been handled."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : requests.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No requests here.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Request</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>{status === "pending" ? "Sent" : "Decided"}</TableHead>
                  <TableHead className="text-right">{status === "pending" ? "Action" : "By"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r._id}>
                    <TableCell>
                      <div className="font-medium">{r.user?.name || "Deleted account"}</div>
                      <div className="text-xs text-muted-foreground">{r.user?.email || ""}</div>
                    </TableCell>
                    <TableCell>{describe(r)}</TableCell>
                    <TableCell className="max-w-[260px]">
                      <p className="text-sm whitespace-pre-wrap break-words">{r.reason || <span className="text-muted-foreground">—</span>}</p>
                      {r.reviewNote && (
                        <p className="mt-1 text-xs text-muted-foreground">Note: {r.reviewNote}</p>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {formatDate(status === "pending" ? r.createdAt : r.reviewedAt || r.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {status === "pending" ? (
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" onClick={() => openReview(r, "reject")}>
                            <X className="mr-1 h-4 w-4" /> Decline
                          </Button>
                          <Button size="sm" onClick={() => openReview(r, "approve")} disabled={!r.user}>
                            <Check className="mr-1 h-4 w-4" /> Approve
                          </Button>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground">{r.reviewedBy?.name || r.reviewedBy?.email || "—"}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!reviewing} onOpenChange={(open) => !open && setReviewing(null)}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{reviewing?.action === "approve" ? "Approve request" : "Decline request"}</DialogTitle>
            <DialogDescription>
              {reviewing &&
                (reviewing.request.type === "change"
                  ? reviewing.action === "approve"
                    ? `${reviewing.request.user?.name || "This member"} will move from ${churchLabel(reviewing.request.fromChurch)} to ${churchLabel(reviewing.request.toChurch)}.`
                    : `${reviewing.request.user?.name || "This member"} will stay in ${churchLabel(reviewing.request.fromChurch)}.`
                  : reviewing.action === "approve"
                    ? `${reviewing.request.user?.name || "This member"} will be able to switch between all churches.`
                    : `${reviewing.request.user?.name || "This member"} will stay in their own church only.`)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="review-note">
              Note to the member {reviewing?.action === "reject" ? "(shown in their notification)" : "(optional)"}
            </Label>
            <Textarea
              id="review-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={reviewing?.action === "reject" ? "e.g. Please speak to your church secretary first." : ""}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button
              onClick={submitReview}
              disabled={saving}
              variant={reviewing?.action === "reject" ? "destructive" : "default"}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {reviewing?.action === "approve" ? "Approve" : "Decline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
