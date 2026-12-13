"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { apiFetch } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Building2,
  ArrowLeft,
  Shield,
  Clock,
  MapPin,
  Mail,
  Phone,
  Globe,
  Key,
  Mic,
  Gift,
  CalendarDays,
  BookOpen,
  HandHeart,
  Users,
  Check,
  Pencil,
  Trash2,
  ExternalLink,
  AlertTriangle,
  Search,
  RefreshCw,
  Power,
  Info,
  Calendar,
  Plus,
} from "lucide-react"
import { isGoogleMapsLink, MAPS_LINK_ERROR } from "@/lib/maps-link"

interface ChurchDetail {
  _id: string
  name: string
  slug: string
  city?: string
  country?: string
  address?: string
  logo_url?: string
  cover_image_url?: string
  sunday_service_time?: string
  contact_email?: string
  contact_phone?: string
  website?: string
  mission_statement?: string
  vision_statement?: string
  isActive: boolean
  isDefault?: boolean
  createdAt: string
  updatedAt?: string
  admin_user?: {
    _id: string
    name: string
    email: string
    role: string
  }
}

interface ApiKeyItem {
  _id: string
  name: string
  prefix: string
  scopes: string[]
  isActive: boolean
  createdAt: string
  expiresAt: string | null
  createdBy?: {
    name: string
    email: string
  }
}

interface EventCategoryItem {
  id: string
  label: string
  color?: string | null
}

export default function ChurchDetailPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, setActiveChurch, loading: authLoading } = useAuth()

  const id = (params?.id as string) || ""
  const defaultTab = searchParams.get("tab") || "overview"

  const [church, setChurch] = useState<ChurchDetail | null>(null)
  const [activeTab, setActiveTab] = useState<string>(defaultTab)
  const [loading, setLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Sub-resource states
  const [sermons, setSermons] = useState<any[]>([])
  const [funds, setFunds] = useState<any[]>([])
  const [events, setEvents] = useState<any[]>([])
  const [eventCategories, setEventCategories] = useState<EventCategoryItem[]>([])
  const [devotionals, setDevotionals] = useState<any[]>([])
  const [prayers, setPrayers] = useState<any[]>([])
  const [communityGroups, setCommunityGroups] = useState<any[]>([])
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([])
  const [loadingResources, setLoadingResources] = useState(false)

  // Edit Church Profile state
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editFormData, setEditFormData] = useState({
    name: "",
    slug: "",
    city: "",
    country: "",
    address: "",
    contact_email: "",
    contact_phone: "",
    website: "",
    mission_statement: "",
    vision_statement: "",
    sunday_service_time: "",
    isActive: true,
  })
  const [isSavingEdit, setIsSavingEdit] = useState(false)

  // Delete Church modal state
  const [isDeleteChurchOpen, setIsDeleteChurchOpen] = useState(false)
  const [isDeletingChurch, setIsDeletingChurch] = useState(false)

  // Sunday service time quick save
  const [serviceTimeInput, setServiceTimeInput] = useState("")
  const [isSavingServiceTime, setIsSavingServiceTime] = useState(false)

  // Delete/Revoke API key modal state
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKeyItem | null>(null)
  const [isRevokingKey, setIsRevokingKey] = useState(false)

  // Sermon CRUD state
  const [isSermonModalOpen, setIsSermonModalOpen] = useState(false)
  const [editingSermon, setEditingSermon] = useState<any | null>(null)
  const [sermonToDelete, setSermonToDelete] = useState<any | null>(null)
  const [isSavingSermon, setIsSavingSermon] = useState(false)
  const [sermonForm, setSermonForm] = useState({
    title: "",
    speaker: "",
    date: new Date().toISOString().split("T")[0],
    duration_seconds: 2400,
    video_url: "",
    key_scripture: "",
    description: "",
  })

  // Fund CRUD state
  const [isFundModalOpen, setIsFundModalOpen] = useState(false)
  const [editingFund, setEditingFund] = useState<any | null>(null)
  const [fundToDelete, setFundToDelete] = useState<any | null>(null)
  const [isSavingFund, setIsSavingFund] = useState(false)
  const [fundForm, setFundForm] = useState({
    name: "",
    description: "",
    target_amount: 1000,
    isActive: true,
  })

  // Event CRUD state
  const [isEventModalOpen, setIsEventModalOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<any | null>(null)
  const [eventToDelete, setEventToDelete] = useState<any | null>(null)
  const [isSavingEvent, setIsSavingEvent] = useState(false)
  const [eventForm, setEventForm] = useState({
    title: "",
    categoryId: "",
    date: new Date().toISOString().split("T")[0],
    time: "10:00 AM",
    location: "",
    locationMapLink: "",
    description: "",
  })

  // Devotional CRUD state
  const [isDevotionalModalOpen, setIsDevotionalModalOpen] = useState(false)
  const [editingDevotional, setEditingDevotional] = useState<any | null>(null)
  const [devotionalToDelete, setDevotionalToDelete] = useState<any | null>(null)
  const [isSavingDevotional, setIsSavingDevotional] = useState(false)
  const [devotionalForm, setDevotionalForm] = useState({
    title: "",
    scriptureRef: "",
    scriptureQuote: "",
    reflection: "",
    prayer: "",
  })

  // Prayer CRUD state
  const [isPrayerModalOpen, setIsPrayerModalOpen] = useState(false)
  const [prayerToDelete, setPrayerToDelete] = useState<any | null>(null)
  const [isSavingPrayer, setIsSavingPrayer] = useState(false)
  const [prayerForm, setPrayerForm] = useState({
    author_name: "",
    content: "",
  })

  // Community Group CRUD state
  const [isCommunityModalOpen, setIsCommunityModalOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<any | null>(null)
  const [groupToDelete, setGroupToDelete] = useState<any | null>(null)
  const [isSavingGroup, setIsSavingGroup] = useState(false)
  const [groupForm, setGroupForm] = useState({
    title: "",
    description: "",
    joinLink: "https://chat.whatsapp.com/sample",
    platform: "whatsapp",
  })

  // Guard: Only SUPER_ADMIN allowed in /admin
  useEffect(() => {
    if (!authLoading && user && user.role !== "SUPER_ADMIN") {
      toast.error("Restricted to Platform Super Administrators")
      router.replace("/church/dashboard")
    }
  }, [user, authLoading, router])

  // Fetch church details
  const fetchChurch = async () => {
    if (!id) return
    try {
      setLoading(true)
      const res = await apiFetch(`/churches/${id}`)
      if (res?.success && res.data) {
        const c = res.data
        setChurch(c)
        setServiceTimeInput(c.sunday_service_time || "10:00 AM – 12:30 PM")
        setEditFormData({
          name: c.name || "",
          slug: c.slug || "",
          city: c.city || "",
          country: c.country || "",
          address: c.address || "",
          contact_email: c.contact_email || "",
          contact_phone: c.contact_phone || "",
          website: c.website || "",
          mission_statement: c.mission_statement || "",
          vision_statement: c.vision_statement || "",
          sunday_service_time: c.sunday_service_time || "",
          isActive: c.isActive !== false,
        })

        // Auto-forward active church cookie
        setActiveChurch({
          _id: c._id,
          name: c.name,
          slug: c.slug,
          logo_url: c.logo_url,
          city: c.city,
          country: c.country,
          isDefault: c.isDefault,
          contact_email: c.contact_email,
        })

        // Fetch sub-resources for this church
        fetchSubResources(c._id)
      } else {
        toast.error("Church not found")
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load church details")
    } finally {
      setLoading(false)
    }
  }

  const fetchSubResources = async (churchId: string) => {
    try {
      setLoadingResources(true)
      const headers = { "x-church-id": churchId }

      const [sermonsRes, fundsRes, eventsRes, categoriesRes, devotionalsRes, prayerRes, commRes, keysRes] =
        await Promise.allSettled([
          apiFetch("/sermons?limit=50", { headers }),
          apiFetch("/giving/funds", { headers }),
          apiFetch("/events?limit=50", { headers }),
          apiFetch("/events/categories"),
          apiFetch("/devotionals?limit=50", { headers }),
          apiFetch("/prayer/requests?limit=50", { headers }),
          apiFetch("/community", { headers }),
          apiFetch(`/api-keys?churchId=${churchId}`, { headers }),
        ])

      if (sermonsRes.status === "fulfilled" && sermonsRes.value?.data) {
        const sData = sermonsRes.value.data
        setSermons(Array.isArray(sData) ? sData : sData.data || [])
      }

      if (fundsRes.status === "fulfilled" && fundsRes.value?.data) {
        setFunds(Array.isArray(fundsRes.value.data) ? fundsRes.value.data : [])
      }

      if (eventsRes.status === "fulfilled" && eventsRes.value?.data) {
        const eData = eventsRes.value.data
        setEvents(Array.isArray(eData) ? eData : eData.events || [])
      }

      if (categoriesRes.status === "fulfilled" && categoriesRes.value?.data) {
        const cats = Array.isArray(categoriesRes.value.data)
          ? categoriesRes.value.data.filter((c: any) => c.id !== "all")
          : []
        setEventCategories(cats)
        if (cats.length > 0 && !eventForm.categoryId) {
          setEventForm(prev => ({ ...prev, categoryId: cats[0].id }))
        }
      }

      if (devotionalsRes.status === "fulfilled" && devotionalsRes.value?.data) {
        const dData = devotionalsRes.value.data
        setDevotionals(Array.isArray(dData) ? dData : dData.devotionals || [])
      }

      if (prayerRes.status === "fulfilled" && prayerRes.value?.data) {
        const pData = prayerRes.value.data
        setPrayers(Array.isArray(pData) ? pData : pData.requests || [])
      }

      if (commRes.status === "fulfilled" && commRes.value?.data) {
        const cData = commRes.value.data
        setCommunityGroups(Array.isArray(cData) ? cData : cData.groups || [])
      }

      if (keysRes.status === "fulfilled" && keysRes.value?.data) {
        setApiKeys(Array.isArray(keysRes.value.data) ? keysRes.value.data : [])
      }
    } catch (err: any) {
      console.error("Failed to load some church sub-resources", err)
    } finally {
      setLoadingResources(false)
    }
  }

  useEffect(() => {
    fetchChurch()
  }, [id])

  useEffect(() => {
    const tabParam = searchParams.get("tab")
    if (tabParam) {
      setActiveTab(tabParam)
    }
  }, [searchParams])

  // Toggle active status
  const handleToggleActive = async () => {
    if (!church) return
    const newStatus = !church.isActive
    try {
      const res = await apiFetch(`/churches/${church._id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: newStatus }),
      })
      if (res?.success) {
        toast.success(`Assembly marked as ${newStatus ? "Active" : "Inactive"}`)
        setChurch(prev => (prev ? { ...prev, isActive: newStatus } : null))
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update status")
    }
  }

  // Save Sunday Service Time
  const handleSaveSundayServiceTime = async () => {
    if (!church) return
    try {
      setIsSavingServiceTime(true)
      const res = await apiFetch(`/churches/${church._id}`, {
        method: "PATCH",
        body: JSON.stringify({ sunday_service_time: serviceTimeInput }),
      })
      if (res?.success) {
        toast.success("Sunday Service Time updated successfully")
        setChurch(prev => (prev ? { ...prev, sunday_service_time: serviceTimeInput } : null))
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update service time")
    } finally {
      setIsSavingServiceTime(false)
    }
  }

  // Save church edits
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!church) return
    try {
      setIsSavingEdit(true)
      const res = await apiFetch(`/churches/${church._id}`, {
        method: "PATCH",
        body: JSON.stringify(editFormData),
      })
      if (res?.success) {
        toast.success("Church details updated successfully")
        setIsEditOpen(false)
        fetchChurch()
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to update church")
    } finally {
      setIsSavingEdit(false)
    }
  }

  // Delete Church permanently
  const handleDeleteChurch = async () => {
    if (!church) return
    try {
      setIsDeletingChurch(true)
      const res = await apiFetch(`/churches/${church._id}`, {
        method: "DELETE",
      })
      if (res?.success) {
        toast.success(`Assembly "${church.name}" deleted successfully`)
        router.push("/admin/churches")
      } else {
        toast.error(res?.message || "Failed to delete assembly")
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to delete assembly")
    } finally {
      setIsDeletingChurch(false)
    }
  }

  // Revoke/Remove API Key
  const handleRevokeKey = async () => {
    if (!keyToRevoke) return
    try {
      setIsRevokingKey(true)
      const res = await apiFetch(`/api-keys/${keyToRevoke._id}`, {
        method: "DELETE",
      })
      if (res?.success) {
        toast.success("API key removed successfully")
        setApiKeys(prev => prev.filter(k => k._id !== keyToRevoke._id))
        setKeyToRevoke(null)
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to remove API key")
    } finally {
      setIsRevokingKey(false)
    }
  }

  // ===================== SERMON CRUD =====================
  const handleOpenAddSermon = () => {
    setEditingSermon(null)
    setSermonForm({
      title: "",
      speaker: "",
      date: new Date().toISOString().split("T")[0],
      duration_seconds: 2400,
      video_url: "",
      key_scripture: "",
      description: "",
    })
    setIsSermonModalOpen(true)
  }

  const handleOpenEditSermon = (sermon: any) => {
    setEditingSermon(sermon)
    setSermonForm({
      title: sermon.title || "",
      speaker: sermon.speaker || "",
      date: sermon.date ? new Date(sermon.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
      duration_seconds: sermon.duration_seconds || 2400,
      video_url: sermon.video_url || "",
      key_scripture: sermon.key_scripture || "",
      description: sermon.description || "",
    })
    setIsSermonModalOpen(true)
  }

  const handleSaveSermon = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!church) return
    try {
      setIsSavingSermon(true)
      const headers = { "x-church-id": church._id }
      const payload = {
        ...sermonForm,
        church: church._id,
      }

      if (editingSermon) {
        await apiFetch(`/sermons/${editingSermon._id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Sermon updated successfully")
      } else {
        await apiFetch("/sermons", {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Sermon created successfully")
      }
      setIsSermonModalOpen(false)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to save sermon")
    } finally {
      setIsSavingSermon(false)
    }
  }

  const handleDeleteSermon = async () => {
    if (!sermonToDelete || !church) return
    try {
      await apiFetch(`/sermons/${sermonToDelete._id}`, {
        method: "DELETE",
        headers: { "x-church-id": church._id },
      })
      toast.success("Sermon deleted successfully")
      setSermonToDelete(null)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete sermon")
    }
  }

  // ===================== GIVING FUND CRUD =====================
  const handleOpenAddFund = () => {
    setEditingFund(null)
    setFundForm({
      name: "",
      description: "",
      target_amount: 1000,
      isActive: true,
    })
    setIsFundModalOpen(true)
  }

  const handleOpenEditFund = (fund: any) => {
    setEditingFund(fund)
    setFundForm({
      name: fund.name || "",
      description: fund.description || "",
      target_amount: fund.target_amount || 0,
      isActive: fund.isActive !== false,
    })
    setIsFundModalOpen(true)
  }

  const handleSaveFund = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!church) return
    try {
      setIsSavingFund(true)
      const headers = { "x-church-id": church._id }
      const payload = {
        ...fundForm,
        church: church._id,
      }

      if (editingFund) {
        await apiFetch(`/giving/funds/${editingFund._id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Giving fund updated successfully")
      } else {
        await apiFetch("/giving/funds", {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Giving fund created successfully")
      }
      setIsFundModalOpen(false)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to save fund")
    } finally {
      setIsSavingFund(false)
    }
  }

  const handleDeleteFund = async () => {
    if (!fundToDelete || !church) return
    try {
      await apiFetch(`/giving/funds/${fundToDelete._id}`, {
        method: "DELETE",
        headers: { "x-church-id": church._id },
      })
      toast.success("Giving fund deleted successfully")
      setFundToDelete(null)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete fund")
    }
  }

  // ===================== EVENT CRUD =====================
  const handleOpenAddEvent = () => {
    setEditingEvent(null)
    setEventForm({
      title: "",
      categoryId: eventCategories.length > 0 ? eventCategories[0].id : "",
      date: new Date().toISOString().split("T")[0],
      time: "10:00 AM",
      location: church?.address || "Main Sanctuary",
      locationMapLink: "",
      description: "",
    })
    setIsEventModalOpen(true)
  }

  const handleOpenEditEvent = (evt: any) => {
    setEditingEvent(evt)
    setEventForm({
      title: evt.title || "",
      categoryId: evt.categoryId?._id || evt.categoryId || (eventCategories.length > 0 ? eventCategories[0].id : ""),
      date: evt.date ? new Date(evt.date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
      time: evt.time || "10:00 AM",
      location: evt.location || "",
      locationMapLink: evt.locationMapLink || "",
      description: evt.description || "",
    })
    setIsEventModalOpen(true)
  }

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!church) return
    const mapLink = eventForm.locationMapLink.trim()
    if (mapLink && !isGoogleMapsLink(mapLink)) {
      toast.error(MAPS_LINK_ERROR)
      return
    }
    try {
      setIsSavingEvent(true)
      const headers = { "x-church-id": church._id }
      const { locationMapLink: _mapLink, ...fields } = eventForm
      const payload = {
        ...fields,
        // An empty link on edit removes it from the event.
        ...(mapLink || editingEvent ? { locationMapLink: mapLink } : {}),
        church: church._id,
      }

      if (editingEvent) {
        await apiFetch(`/events/${editingEvent._id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Event updated successfully")
      } else {
        await apiFetch("/events", {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Event created successfully")
      }
      setIsEventModalOpen(false)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to save event")
    } finally {
      setIsSavingEvent(false)
    }
  }

  const handleDeleteEvent = async () => {
    if (!eventToDelete || !church) return
    try {
      await apiFetch(`/events/${eventToDelete._id}`, {
        method: "DELETE",
        headers: { "x-church-id": church._id },
      })
      toast.success("Event deleted successfully")
      setEventToDelete(null)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete event")
    }
  }

  // ===================== DEVOTIONAL CRUD =====================
  const handleOpenAddDevotional = () => {
    setEditingDevotional(null)
    setDevotionalForm({
      title: "",
      scriptureRef: "Psalm 23:1",
      scriptureQuote: "The Lord is my shepherd; I shall not want.",
      reflection: "",
      prayer: "",
    })
    setIsDevotionalModalOpen(true)
  }

  const handleOpenEditDevotional = (dev: any) => {
    setEditingDevotional(dev)
    setDevotionalForm({
      title: dev.title || "",
      scriptureRef: dev.scriptureRef || dev.scripture_reference || "",
      scriptureQuote: dev.scriptureQuote || dev.quote || "",
      reflection: dev.reflection || dev.content || "",
      prayer: dev.prayer || "",
    })
    setIsDevotionalModalOpen(true)
  }

  const handleSaveDevotional = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!church) return
    try {
      setIsSavingDevotional(true)
      const headers = { "x-church-id": church._id }
      const payload = {
        ...devotionalForm,
        church: church._id,
      }

      if (editingDevotional) {
        await apiFetch(`/devotionals/${editingDevotional._id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Devotional updated successfully")
      } else {
        await apiFetch("/devotionals", {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Devotional created successfully")
      }
      setIsDevotionalModalOpen(false)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to save devotional")
    } finally {
      setIsSavingDevotional(false)
    }
  }

  const handleDeleteDevotional = async () => {
    if (!devotionalToDelete || !church) return
    try {
      await apiFetch(`/devotionals/${devotionalToDelete._id}`, {
        method: "DELETE",
        headers: { "x-church-id": church._id },
      })
      toast.success("Devotional deleted successfully")
      setDevotionalToDelete(null)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete devotional")
    }
  }

  // ===================== PRAYER REQUEST CRUD =====================
  const handleOpenAddPrayer = () => {
    setPrayerForm({
      author_name: "Church Administrator",
      content: "",
    })
    setIsPrayerModalOpen(true)
  }

  const handleSavePrayer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!church) return
    try {
      setIsSavingPrayer(true)
      const headers = { "x-church-id": church._id }
      await apiFetch("/prayer/requests", {
        method: "POST",
        headers,
        body: JSON.stringify({
          ...prayerForm,
          church: church._id,
        }),
      })
      toast.success("Prayer request submitted")
      setIsPrayerModalOpen(false)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to submit prayer")
    } finally {
      setIsSavingPrayer(false)
    }
  }

  const handleDeletePrayer = async () => {
    if (!prayerToDelete || !church) return
    try {
      await apiFetch(`/prayer/requests/${prayerToDelete._id}`, {
        method: "DELETE",
        headers: { "x-church-id": church._id },
      })
      toast.success("Prayer request removed")
      setPrayerToDelete(null)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete prayer request")
    }
  }

  // ===================== COMMUNITY GROUP CRUD =====================
  const handleOpenAddCommunity = () => {
    setEditingGroup(null)
    setGroupForm({
      title: "",
      description: "",
      platform: "whatsapp",
      joinLink: "https://chat.whatsapp.com/sample",
    })
    setIsCommunityModalOpen(true)
  }

  const handleOpenEditCommunity = (grp: any) => {
    setEditingGroup(grp)
    setGroupForm({
      title: grp.title || grp.name || "",
      description: grp.description || "",
      platform: grp.platform || "whatsapp",
      joinLink: grp.joinLink || grp.link || "https://chat.whatsapp.com/sample",
    })
    setIsCommunityModalOpen(true)
  }

  const handleSaveCommunity = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!church) return
    try {
      setIsSavingGroup(true)
      const headers = { "x-church-id": church._id }
      const payload = {
        ...groupForm,
        church: church._id,
      }

      if (editingGroup) {
        await apiFetch(`/community/${editingGroup._id}`, {
          method: "PATCH",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Community group updated")
      } else {
        await apiFetch("/community", {
          method: "POST",
          headers,
          body: JSON.stringify(payload),
        })
        toast.success("Community group created")
      }
      setIsCommunityModalOpen(false)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to save community group")
    } finally {
      setIsSavingGroup(false)
    }
  }

  const handleDeleteCommunity = async () => {
    if (!groupToDelete || !church) return
    try {
      await apiFetch(`/community/${groupToDelete._id}`, {
        method: "DELETE",
        headers: { "x-church-id": church._id },
      })
      toast.success("Community group deleted")
      setGroupToDelete(null)
      fetchSubResources(church._id)
    } catch (err: any) {
      toast.error(err.message || "Failed to delete group")
    }
  }

  if (loading) {
    return (
      <div className="flex-1 p-8 flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-2">
          <RefreshCw className="size-6 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading church details...</p>
        </div>
      </div>
    )
  }

  if (!church) {
    return (
      <div className="flex-1 p-8 text-center space-y-4">
        <h2 className="text-2xl font-bold">Church Not Found</h2>
        <p className="text-muted-foreground text-sm">
          No church found matching ID or slug: <code className="font-mono bg-muted px-2 py-1 rounded">{id}</code>
        </p>
        <Button asChild variant="outline">
          <Link href="/admin/churches">
            <ArrowLeft className="size-4 mr-2" /> Back to Churches Directory
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Top Navigation & Breadcrumb */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button variant="ghost" size="sm" asChild className="h-8 px-2 text-xs">
            <Link href="/admin/churches" className="flex items-center gap-1.5">
              <ArrowLeft className="size-3.5" />
              <span>All Churches</span>
            </Link>
          </Button>
          <span>/</span>
          <span className="font-semibold text-slate-900 dark:text-slate-100">{church.name}</span>
          <Badge variant="outline" className="text-[10px] font-mono">
            {church.slug}
          </Badge>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs flex items-center gap-1.5"
            onClick={() => {
              setIsRefreshing(true)
              fetchChurch().finally(() => setIsRefreshing(false))
            }}
          >
            <RefreshCw className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs flex items-center gap-1.5"
            onClick={() => setIsEditOpen(true)}
          >
            <Pencil className="size-3.5" />
            <span>Edit Profile</span>
          </Button>
          {!church.isDefault && (
            <Button
              variant="destructive"
              size="sm"
              className="h-8 text-xs flex items-center gap-1.5"
              onClick={() => setIsDeleteChurchOpen(true)}
            >
              <Trash2 className="size-3.5" />
              <span>Delete Assembly</span>
            </Button>
          )}
        </div>
      </div>

      {/* Church Master Banner Card */}
      <Card className="border-amber-500/20 bg-linear-to-r from-slate-50 via-white to-amber-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-amber-950/10 shadow-xs">
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="size-16 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0 overflow-hidden border shadow-xs">
                {church.logo_url ? (
                  <img src={church.logo_url} alt={church.name} className="size-16 object-cover" />
                ) : (
                  <Building2 className="size-8" />
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                    {church.name}
                  </h1>
                  <Badge className="bg-muted text-muted-foreground font-mono text-xs">
                    /{church.slug}
                  </Badge>
                  {church.isDefault && (
                    <Badge className="bg-blue-600 text-white text-[10px]">Platform Default</Badge>
                  )}
                  <Badge
                    variant={church.isActive ? "default" : "secondary"}
                    className={church.isActive ? "bg-emerald-600 text-white" : ""}
                  >
                    {church.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {church.city && (
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5 text-slate-400" />
                      {church.city}, {church.country || "Burkina Faso"}
                    </span>
                  )}
                  {church.contact_email && (
                    <span className="flex items-center gap-1">
                      <Mail className="size-3.5 text-slate-400" />
                      {church.contact_email}
                    </span>
                  )}
                  {church.contact_phone && (
                    <span className="flex items-center gap-1">
                      <Phone className="size-3.5 text-slate-400" />
                      {church.contact_phone}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <Clock className="size-3.5 text-amber-500" />
                    <span>Sunday Service: <strong>{church.sunday_service_time || "10:00 AM – 12:30 PM"}</strong></span>
                  </span>
                </div>

                {church.admin_user && (
                  <div className="pt-1 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-200">Church Administrator:</span>
                    <span>{church.admin_user.name}</span>
                    <span className="text-muted-foreground">({church.admin_user.email})</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-row lg:flex-col items-center lg:items-end gap-2 shrink-0">
              <Button
                variant={church.isActive ? "outline" : "default"}
                size="sm"
                className={`h-8 text-xs flex items-center gap-1.5 ${
                  church.isActive ? "border-amber-300 dark:border-amber-700" : "bg-emerald-600 text-white"
                }`}
                onClick={handleToggleActive}
              >
                <Power className="size-3.5" />
                <span>{church.isActive ? "Deactivate Assembly" : "Activate Assembly"}</span>
              </Button>
              <div className="text-[11px] text-muted-foreground">
                Internal ID: <code className="font-mono text-[10px]">{church._id}</code>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1 rounded-xl">
          <TabsTrigger value="overview" className="gap-1.5 text-xs py-1.5 px-3">
            <Building2 className="size-3.5" /> Overview &amp; Info
          </TabsTrigger>
          <TabsTrigger value="sermons" className="gap-1.5 text-xs py-1.5 px-3">
            <Mic className="size-3.5" /> Sermons ({sermons.length})
          </TabsTrigger>
          <TabsTrigger value="giving" className="gap-1.5 text-xs py-1.5 px-3">
            <Gift className="size-3.5" /> Gives &amp; Funds ({funds.length})
          </TabsTrigger>
          <TabsTrigger value="events" className="gap-1.5 text-xs py-1.5 px-3">
            <CalendarDays className="size-3.5" /> Events ({events.length})
          </TabsTrigger>
          <TabsTrigger value="devotionals" className="gap-1.5 text-xs py-1.5 px-3">
            <BookOpen className="size-3.5" /> Devotionals ({devotionals.length})
          </TabsTrigger>
          <TabsTrigger value="prayer" className="gap-1.5 text-xs py-1.5 px-3">
            <HandHeart className="size-3.5" /> Prayer ({prayers.length})
          </TabsTrigger>
          <TabsTrigger value="community" className="gap-1.5 text-xs py-1.5 px-3">
            <Users className="size-3.5" /> Community ({communityGroups.length})
          </TabsTrigger>
          <TabsTrigger value="api-keys" className="gap-1.5 text-xs py-1.5 px-3">
            <Key className="size-3.5" /> API Keys ({apiKeys.length})
          </TabsTrigger>
          <TabsTrigger value="service-time" className="gap-1.5 text-xs py-1.5 px-3">
            <Clock className="size-3.5" /> Sunday Service Time
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: OVERVIEW & DETAILS */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Sermons</CardTitle>
                <Mic className="size-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{sermons.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Uploaded sermons</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Giving Funds</CardTitle>
                <Gift className="size-4 text-emerald-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{funds.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Active collection funds</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Events</CardTitle>
                <CalendarDays className="size-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{events.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Scheduled gatherings</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">API Keys</CardTitle>
                <Key className="size-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{apiKeys.length}</div>
                <p className="text-xs text-muted-foreground mt-1">Connected integrations</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Assembly Profile */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <div>
                  <CardTitle className="text-base font-semibold">Assembly Information</CardTitle>
                  <CardDescription className="text-xs">Location and contact specifics</CardDescription>
                </div>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setIsEditOpen(true)}>
                  <Pencil className="size-3 mr-1" /> Edit
                </Button>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="grid grid-cols-3 py-1 border-b">
                  <span className="text-muted-foreground font-medium">Church Name</span>
                  <span className="col-span-2 font-semibold text-slate-900 dark:text-slate-100">{church.name}</span>
                </div>
                <div className="grid grid-cols-3 py-1 border-b">
                  <span className="text-muted-foreground font-medium">Slug</span>
                  <span className="col-span-2 font-mono">{church.slug}</span>
                </div>
                <div className="grid grid-cols-3 py-1 border-b">
                  <span className="text-muted-foreground font-medium">Address</span>
                  <span className="col-span-2">{church.address || "Unspecified"}</span>
                </div>
                <div className="grid grid-cols-3 py-1 border-b">
                  <span className="text-muted-foreground font-medium">City &amp; Country</span>
                  <span className="col-span-2">
                    {church.city ? `${church.city}, ${church.country || "Burkina Faso"}` : "Unspecified"}
                  </span>
                </div>
                <div className="grid grid-cols-3 py-1 border-b">
                  <span className="text-muted-foreground font-medium">Contact Email</span>
                  <span className="col-span-2">{church.contact_email || "None"}</span>
                </div>
                <div className="grid grid-cols-3 py-1 border-b">
                  <span className="text-muted-foreground font-medium">Phone</span>
                  <span className="col-span-2">{church.contact_phone || "None"}</span>
                </div>
                <div className="grid grid-cols-3 py-1">
                  <span className="text-muted-foreground font-medium">Sunday Service</span>
                  <span className="col-span-2 font-semibold text-amber-600">
                    {church.sunday_service_time || "10:00 AM – 12:30 PM"}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Admin User & Mission Card */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold">Assigned Church Administrator</CardTitle>
                  <CardDescription className="text-xs">Primary administrator credential for this assembly</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {church.admin_user ? (
                    <div className="rounded-lg border p-3 bg-slate-50/50 dark:bg-slate-900/50 space-y-1.5">
                      <div className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                        {church.admin_user.name}
                      </div>
                      <div className="text-muted-foreground flex items-center gap-1.5">
                        <Mail className="size-3" />
                        <span>{church.admin_user.email}</span>
                      </div>
                      <div className="pt-1 flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px]">
                          {church.admin_user.role}
                        </Badge>
                        <Badge className="bg-emerald-600 text-white text-[10px]">
                          Account Verified
                        </Badge>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 text-center text-muted-foreground text-xs italic">
                      No administrator account assigned yet.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Sunday Service Quick Card */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Clock className="size-4 text-amber-500" /> Sunday Service Time
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Displayed to mobile app users and public directory
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex gap-2">
                    <Input
                      value={serviceTimeInput}
                      onChange={e => setServiceTimeInput(e.target.value)}
                      placeholder="e.g. 10:00 AM – 12:30 PM"
                      className="text-xs h-9"
                    />
                    <Button
                      size="sm"
                      className="h-9 text-xs shrink-0"
                      disabled={isSavingServiceTime || serviceTimeInput === church.sunday_service_time}
                      onClick={handleSaveSundayServiceTime}
                    >
                      {isSavingServiceTime ? "Saving..." : "Save Time"}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Danger Zone: Delete Church */}
              {!church.isDefault && (
                <Card className="border-destructive/30 bg-destructive/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold text-destructive flex items-center gap-2">
                      <AlertTriangle className="size-4" /> Danger Zone: Delete Assembly
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Permanently remove this church and purge its associated tenant configurations.
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="pt-2">
                    <Button
                      variant="destructive"
                      size="sm"
                      className="text-xs"
                      onClick={() => setIsDeleteChurchOpen(true)}
                    >
                      <Trash2 className="size-3.5 mr-1.5" />
                      Delete {church.name}
                    </Button>
                  </CardFooter>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: SERMONS (FULL CRUD) */}
        <TabsContent value="sermons" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-semibold">Church Sermons ({sermons.length})</CardTitle>
                <CardDescription className="text-xs">
                  Sermons uploaded and managed for {church.name}
                </CardDescription>
              </div>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleOpenAddSermon}>
                <Plus className="size-3.5" /> Add Sermon
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResources ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Loading sermons...</div>
              ) : sermons.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                  <p>No sermons recorded for {church.name} yet.</p>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleOpenAddSermon}>
                    <Plus className="size-3.5 mr-1" /> Create the first sermon
                  </Button>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Preacher / Speaker</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Scripture</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sermons.map((sermon, idx) => (
                        <TableRow key={sermon._id || idx}>
                          <TableCell className="font-medium text-xs">
                            <div className="flex items-center gap-1.5">
                              <Mic className="size-3 text-primary shrink-0" />
                              <span>{sermon.title || sermon.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {sermon.speaker || sermon.preacher || "Unspecified"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {sermon.date ? new Date(sermon.date).toLocaleDateString() : "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {sermon.key_scripture || sermon.series || "—"}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {sermon.duration_seconds ? `${Math.round(sermon.duration_seconds / 60)} mins` : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs px-2"
                                onClick={() => handleOpenEditSermon(sermon)}
                              >
                                <Pencil className="size-3" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                className="h-7 text-xs px-2"
                                onClick={() => setSermonToDelete(sermon)}
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            </div>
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

        {/* TAB 3: GIVES & FUNDS (FULL CRUD) */}
        <TabsContent value="giving" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-semibold">Giving Funds &amp; Offerings ({funds.length})</CardTitle>
                <CardDescription className="text-xs">
                  Designated giving funds created for {church.name}
                </CardDescription>
              </div>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleOpenAddFund}>
                <Plus className="size-3.5" /> Add Giving Fund
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResources ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Loading funds...</div>
              ) : funds.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                  <p>No giving funds configured for this assembly yet.</p>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleOpenAddFund}>
                    <Plus className="size-3.5 mr-1" /> Create First Fund
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {funds.map((fund, idx) => (
                    <Card key={fund._id || idx} className="border shadow-2xs">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-sm font-semibold">{fund.name || fund.title}</CardTitle>
                          <Badge variant={fund.isActive !== false ? "default" : "secondary"} className="text-[10px]">
                            {fund.isActive !== false ? "Active" : "Archived"}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="text-xs space-y-2">
                        <p className="text-muted-foreground line-clamp-2">
                          {fund.description || "General church offering and ministry support fund."}
                        </p>
                        {fund.target_amount && (
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            Target: ${fund.target_amount.toLocaleString()}
                          </div>
                        )}
                        <div className="flex items-center justify-end gap-1.5 pt-2 border-t">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs px-2.5"
                            onClick={() => handleOpenEditFund(fund)}
                          >
                            <Pencil className="size-3 mr-1" /> Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="h-7 text-xs px-2.5"
                            onClick={() => setFundToDelete(fund)}
                          >
                            <Trash2 className="size-3 mr-1" /> Delete
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 4: EVENTS (FULL CRUD) */}
        <TabsContent value="events" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-semibold">Assembly Events ({events.length})</CardTitle>
                <CardDescription className="text-xs">
                  Scheduled services, conferences, and community gatherings
                </CardDescription>
              </div>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleOpenAddEvent}>
                <Plus className="size-3.5" /> Add Event
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResources ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Loading events...</div>
              ) : events.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                  <p>No upcoming events registered for {church.name}.</p>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleOpenAddEvent}>
                    <Plus className="size-3.5 mr-1" /> Schedule First Event
                  </Button>
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Event Name</TableHead>
                        <TableHead>Date &amp; Time</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {events.map((evt, idx) => (
                        <TableRow key={evt._id || idx}>
                          <TableCell className="font-medium text-xs">
                            <div className="flex items-center gap-1.5">
                              <CalendarDays className="size-3.5 text-blue-600 shrink-0" />
                              <span>{evt.title || evt.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {evt.date ? new Date(evt.date).toLocaleDateString() : "—"}{" "}
                            {evt.time ? `at ${evt.time}` : ""}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {evt.location || church.address || "Main Sanctuary"}
                          </TableCell>
                          <TableCell className="text-xs">
                            <Badge variant="outline" className="text-[10px]">
                              {evt.categoryId?.label || "General"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs px-2"
                                onClick={() => handleOpenEditEvent(evt)}
                              >
                                <Pencil className="size-3" />
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                className="h-7 text-xs px-2"
                                onClick={() => setEventToDelete(evt)}
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            </div>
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

        {/* TAB 5: DEVOTIONALS (FULL CRUD) */}
        <TabsContent value="devotionals" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-semibold">Daily Devotionals ({devotionals.length})</CardTitle>
                <CardDescription className="text-xs">Spiritual readings and study guides</CardDescription>
              </div>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleOpenAddDevotional}>
                <Plus className="size-3.5" /> Add Devotional
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResources ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Loading devotionals...</div>
              ) : devotionals.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                  <p>No devotionals published for this assembly yet.</p>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleOpenAddDevotional}>
                    <Plus className="size-3.5 mr-1" /> Post First Devotional
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {devotionals.map((dev, idx) => (
                    <div key={dev._id || idx} className="p-3 border rounded-lg text-xs space-y-2 bg-slate-50/50 dark:bg-slate-900/50">
                      <div className="flex items-center justify-between">
                        <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <BookOpen className="size-4 text-primary" />
                          <span>{dev.title}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs px-2"
                            onClick={() => handleOpenEditDevotional(dev)}
                          >
                            <Pencil className="size-3" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="h-7 text-xs px-2"
                            onClick={() => setDevotionalToDelete(dev)}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                      <div className="text-muted-foreground italic">
                        {dev.scriptureRef || dev.scripture_reference}: &quot;{dev.scriptureQuote || dev.verse}&quot;
                      </div>
                      {dev.reflection && (
                        <p className="text-slate-700 dark:text-slate-300 line-clamp-2">
                          {dev.reflection}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 6: PRAYER (FULL CRUD) */}
        <TabsContent value="prayer" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-semibold">Prayer Wall ({prayers.length})</CardTitle>
                <CardDescription className="text-xs">Community prayer requests and petitions</CardDescription>
              </div>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleOpenAddPrayer}>
                <Plus className="size-3.5" /> Submit Prayer Request
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResources ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Loading prayers...</div>
              ) : prayers.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                  <p>No prayer requests submitted for this church yet.</p>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleOpenAddPrayer}>
                    <Plus className="size-3.5 mr-1" /> Add Prayer Request
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {prayers.map((prayer, idx) => (
                    <div key={prayer._id || idx} className="p-3 border rounded-lg text-xs space-y-1 flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                          <HandHeart className="size-3.5 text-primary" />
                          <span>{prayer.author_name || "Anonymous Member"}</span>
                        </div>
                        <p className="text-muted-foreground">{prayer.content || prayer.request}</p>
                      </div>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="h-7 text-xs px-2 shrink-0"
                        onClick={() => setPrayerToDelete(prayer)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 7: COMMUNITY (FULL CRUD) */}
        <TabsContent value="community" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-base font-semibold">Community Groups ({communityGroups.length})</CardTitle>
                <CardDescription className="text-xs">Fellowship small groups, ministries, and chat channels</CardDescription>
              </div>
              <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleOpenAddCommunity}>
                <Plus className="size-3.5" /> Add Group
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResources ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Loading community groups...</div>
              ) : communityGroups.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground space-y-2">
                  <p>No community groups configured for {church.name} yet.</p>
                  <Button variant="outline" size="sm" className="text-xs" onClick={handleOpenAddCommunity}>
                    <Plus className="size-3.5 mr-1" /> Add First Group
                  </Button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {communityGroups.map((grp, idx) => (
                    <div key={grp._id || idx} className="p-3 border rounded-lg text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="font-semibold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <Users className="size-3.5 text-primary" />
                          <span>{grp.title || grp.name}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] uppercase font-mono">
                          {grp.platform || "WhatsApp"}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground line-clamp-2">{grp.description || "Fellowship group"}</p>
                      <div className="flex items-center justify-between pt-2 border-t">
                        <a
                          href={grp.joinLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline flex items-center gap-1 text-[11px]"
                        >
                          <span>Join Link</span>
                          <ExternalLink className="size-3" />
                        </a>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 text-xs px-2"
                            onClick={() => handleOpenEditCommunity(grp)}
                          >
                            <Pencil className="size-3" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            className="h-6 text-xs px-2"
                            onClick={() => setGroupToDelete(grp)}
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 8: API & KEYS */}
        <TabsContent value="api-keys" className="space-y-4">
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
            <Info className="size-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                Tenant Security Policy: API Key Issuance
              </div>
              <p className="text-muted-foreground">
                In strict compliance with multi-tenant zero-trust isolation, church API keys can only be generated by the church administrator within their dedicated portal.
                Platform super administrators possess full audit visibility and revocation/removal authority over any compromised key.
              </p>
            </div>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Active API Keys for {church.name}</CardTitle>
                <CardDescription className="text-xs">
                  Keys used by mobile clients, websites, and external automation tools
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs flex items-center gap-1.5"
                onClick={() => fetchSubResources(church._id)}
              >
                <RefreshCw className="size-3.5" /> Refresh Keys
              </Button>
            </CardHeader>
            <CardContent>
              {loadingResources ? (
                <div className="py-8 text-center text-xs text-muted-foreground">Loading API keys...</div>
              ) : apiKeys.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No API keys registered for {church.name} yet.
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Key Name</TableHead>
                        <TableHead>Key Identifier</TableHead>
                        <TableHead>Scopes</TableHead>
                        <TableHead>Created Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {apiKeys.map(key => (
                        <TableRow key={key._id}>
                          <TableCell className="font-medium text-xs">
                            <div className="flex items-center gap-1.5">
                              <Key className="size-3.5 text-amber-500" />
                              <span>{key.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="text-[11px] font-mono bg-muted px-2 py-0.5 rounded">
                              {key.prefix}
                            </code>
                          </TableCell>
                          <TableCell className="text-xs">
                            <div className="flex flex-wrap gap-1">
                              {key.scopes && key.scopes.length > 0 ? (
                                key.scopes.map(s => (
                                  <Badge key={s} variant="outline" className="text-[9px] py-0">
                                    {s}
                                  </Badge>
                                ))
                              ) : (
                                <Badge variant="outline" className="text-[9px] py-0">all (*)</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {new Date(key.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={key.isActive ? "default" : "secondary"}
                              className={key.isActive ? "bg-emerald-600 text-white text-[10px]" : "text-[10px]"}
                            >
                              {key.isActive ? "Active" : "Revoked"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="destructive"
                              size="sm"
                              className="h-7 text-xs flex items-center gap-1"
                              onClick={() => setKeyToRevoke(key)}
                            >
                              <Trash2 className="size-3" />
                              <span>Remove Key</span>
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

        {/* TAB 9: SUNDAY SERVICE TIME */}
        <TabsContent value="service-time" className="space-y-4">
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Clock className="size-5 text-amber-500" /> Sunday Service Time Configuration
              </CardTitle>
              <CardDescription className="text-xs">
                Configure the primary Sunday worship and fellowship service schedule for {church.name}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="serviceTime" className="text-xs font-semibold">
                  Service Schedule String
                </Label>
                <Input
                  id="serviceTime"
                  value={serviceTimeInput}
                  onChange={e => setServiceTimeInput(e.target.value)}
                  placeholder="e.g. 10:00 AM – 12:30 PM"
                  className="text-sm h-10"
                />
                <p className="text-[11px] text-muted-foreground">
                  This string is broadcast to mobile application users selecting {church.name} in their assembly picker.
                </p>
              </div>

              <div className="rounded-lg border p-3 bg-muted/40 space-y-1 text-xs">
                <div className="font-semibold text-slate-900 dark:text-slate-100">Live Preview:</div>
                <div className="text-muted-foreground">
                  Sunday Service: <strong className="text-primary">{serviceTimeInput || "Not configured"}</strong>
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2 border-t pt-4">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() => setServiceTimeInput(church.sunday_service_time || "10:00 AM – 12:30 PM")}
              >
                Reset
              </Button>
              <Button
                size="sm"
                className="text-xs"
                disabled={isSavingServiceTime || serviceTimeInput === church.sunday_service_time}
                onClick={handleSaveSundayServiceTime}
              >
                {isSavingServiceTime ? "Saving..." : "Save Service Time"}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Church Profile Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Assembly Profile</DialogTitle>
            <DialogDescription className="text-xs">
              Update information, contact channels, and assembly status for {church.name}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Church Name</Label>
                <Input
                  value={editFormData.name}
                  onChange={e => setEditFormData({ ...editFormData, name: e.target.value })}
                  required
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Slug</Label>
                <Input
                  value={editFormData.slug}
                  onChange={e => setEditFormData({ ...editFormData, slug: e.target.value })}
                  required
                  className="text-xs font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">City</Label>
                <Input
                  value={editFormData.city}
                  onChange={e => setEditFormData({ ...editFormData, city: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Country</Label>
                <Input
                  value={editFormData.country}
                  onChange={e => setEditFormData({ ...editFormData, country: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Address</Label>
              <Input
                value={editFormData.address}
                onChange={e => setEditFormData({ ...editFormData, address: e.target.value })}
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Contact Email</Label>
                <Input
                  type="email"
                  value={editFormData.contact_email}
                  onChange={e => setEditFormData({ ...editFormData, contact_email: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Contact Phone</Label>
                <Input
                  value={editFormData.contact_phone}
                  onChange={e => setEditFormData({ ...editFormData, contact_phone: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Sunday Service Time</Label>
              <Input
                value={editFormData.sunday_service_time}
                onChange={e => setEditFormData({ ...editFormData, sunday_service_time: e.target.value })}
                placeholder="10:00 AM – 12:30 PM"
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <Label className="text-xs font-semibold">Active Status</Label>
                <p className="text-[11px] text-muted-foreground">
                  Inactive assemblies are hidden from the public mobile app selector
                </p>
              </div>
              <Button
                type="button"
                variant={editFormData.isActive ? "default" : "secondary"}
                size="sm"
                className={editFormData.isActive ? "bg-emerald-600 text-white text-xs h-7" : "text-xs h-7"}
                onClick={() => setEditFormData({ ...editFormData, isActive: !editFormData.isActive })}
              >
                {editFormData.isActive ? "Active" : "Inactive"}
              </Button>
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingEdit}>
                {isSavingEdit ? "Saving Changes..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Church Confirmation Dialog */}
      <Dialog open={isDeleteChurchOpen} onOpenChange={setIsDeleteChurchOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" /> Delete Assembly Permanently
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete &quot;{church.name}&quot;? All associated records, sermons, events, and configurations will be removed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsDeleteChurchOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" disabled={isDeletingChurch} onClick={handleDeleteChurch}>
              {isDeletingChurch ? "Deleting..." : "Permanently Delete Assembly"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* SERMON CREATE / EDIT DIALOG */}
      <Dialog open={isSermonModalOpen} onOpenChange={setIsSermonModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mic className="size-5 text-primary" /> {editingSermon ? "Edit Sermon" : "Add New Sermon"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Upload or update a sermon record for {church.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveSermon} className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Sermon Title *</Label>
              <Input
                value={sermonForm.title}
                onChange={e => setSermonForm({ ...sermonForm, title: e.target.value })}
                placeholder="e.g. Walking in Divine Favor"
                required
                className="text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Speaker / Preacher *</Label>
                <Input
                  value={sermonForm.speaker}
                  onChange={e => setSermonForm({ ...sermonForm, speaker: e.target.value })}
                  placeholder="e.g. Pastor John Doe"
                  required
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Date *</Label>
                <Input
                  type="date"
                  value={sermonForm.date}
                  onChange={e => setSermonForm({ ...sermonForm, date: e.target.value })}
                  required
                  className="text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Duration (seconds)</Label>
                <Input
                  type="number"
                  value={sermonForm.duration_seconds}
                  onChange={e => setSermonForm({ ...sermonForm, duration_seconds: Number(e.target.value) })}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Key Scripture</Label>
                <Input
                  value={sermonForm.key_scripture}
                  onChange={e => setSermonForm({ ...sermonForm, key_scripture: e.target.value })}
                  placeholder="e.g. Romans 8:28"
                  className="text-xs"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Video / Audio Stream URL</Label>
              <Input
                value={sermonForm.video_url}
                onChange={e => setSermonForm({ ...sermonForm, video_url: e.target.value })}
                placeholder="https://youtube.com/watch?v=..."
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description</Label>
              <Textarea
                value={sermonForm.description}
                onChange={e => setSermonForm({ ...sermonForm, description: e.target.value })}
                placeholder="Sermon summary and study notes"
                rows={3}
                className="text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsSermonModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingSermon}>
                {isSavingSermon ? "Saving..." : editingSermon ? "Update Sermon" : "Create Sermon"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE SERMON DIALOG */}
      <Dialog open={!!sermonToDelete} onOpenChange={open => !open && setSermonToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" /> Delete Sermon
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete &quot;{sermonToDelete?.title}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setSermonToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteSermon}>
              Delete Sermon
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* GIVING FUND CREATE / EDIT DIALOG */}
      <Dialog open={isFundModalOpen} onOpenChange={setIsFundModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="size-5 text-emerald-600" /> {editingFund ? "Edit Giving Fund" : "Add Giving Fund"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Manage designated offering fund for {church.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveFund} className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Fund Name *</Label>
              <Input
                value={fundForm.name}
                onChange={e => setFundForm({ ...fundForm, name: e.target.value })}
                placeholder="e.g. Building Fund"
                required
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description *</Label>
              <Textarea
                value={fundForm.description}
                onChange={e => setFundForm({ ...fundForm, description: e.target.value })}
                placeholder="Details on what this collection fund supports"
                required
                rows={2}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Target Amount ($)</Label>
              <Input
                type="number"
                value={fundForm.target_amount}
                onChange={e => setFundForm({ ...fundForm, target_amount: Number(e.target.value) })}
                className="text-xs"
              />
            </div>
            <div className="flex items-center justify-between p-2.5 border rounded-lg">
              <Label className="text-xs">Active Fund Status</Label>
              <Button
                type="button"
                variant={fundForm.isActive ? "default" : "secondary"}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setFundForm({ ...fundForm, isActive: !fundForm.isActive })}
              >
                {fundForm.isActive ? "Active" : "Archived"}
              </Button>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsFundModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingFund}>
                {isSavingFund ? "Saving..." : editingFund ? "Update Fund" : "Create Fund"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE FUND DIALOG */}
      <Dialog open={!!fundToDelete} onOpenChange={open => !open && setFundToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" /> Delete Giving Fund
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to remove &quot;{fundToDelete?.name}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setFundToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteFund}>
              Delete Fund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* EVENT CREATE / EDIT DIALOG */}
      <Dialog open={isEventModalOpen} onOpenChange={setIsEventModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="size-5 text-blue-600" /> {editingEvent ? "Edit Event" : "Add New Event"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Schedule or update an assembly event for {church.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEvent} className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Event Title *</Label>
              <Input
                value={eventForm.title}
                onChange={e => setEventForm({ ...eventForm, title: e.target.value })}
                placeholder="e.g. Youth Revival Conference"
                required
                className="text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Category *</Label>
                <select
                  value={eventForm.categoryId}
                  onChange={e => setEventForm({ ...eventForm, categoryId: e.target.value })}
                  required
                  className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {eventCategories.map(cat => (
                    <option key={cat.id} value={cat.id} className="dark:bg-slate-900">
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Date *</Label>
                <Input
                  type="date"
                  value={eventForm.date}
                  onChange={e => setEventForm({ ...eventForm, date: e.target.value })}
                  required
                  className="text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Time *</Label>
                <Input
                  value={eventForm.time}
                  onChange={e => setEventForm({ ...eventForm, time: e.target.value })}
                  placeholder="e.g. 10:00 AM"
                  required
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Location name *</Label>
                <Input
                  value={eventForm.location}
                  onChange={e => setEventForm({ ...eventForm, location: e.target.value })}
                  placeholder="Main Sanctuary"
                  required
                  className="text-xs"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Google Maps link</Label>
              <Input
                type="url"
                inputMode="url"
                value={eventForm.locationMapLink}
                onChange={e => setEventForm({ ...eventForm, locationMapLink: e.target.value })}
                placeholder="https://maps.app.goo.gl/..."
                className="text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Optional. In Google Maps, find the place, tap Share, copy the link and paste it here.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description *</Label>
              <Textarea
                value={eventForm.description}
                onChange={e => setEventForm({ ...eventForm, description: e.target.value })}
                placeholder="Details about this gathering"
                required
                rows={3}
                className="text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsEventModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingEvent}>
                {isSavingEvent ? "Saving..." : editingEvent ? "Update Event" : "Create Event"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE EVENT DIALOG */}
      <Dialog open={!!eventToDelete} onOpenChange={open => !open && setEventToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" /> Delete Event
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete &quot;{eventToDelete?.title}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEventToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteEvent}>
              Delete Event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DEVOTIONAL CREATE / EDIT DIALOG */}
      <Dialog open={isDevotionalModalOpen} onOpenChange={setIsDevotionalModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="size-5 text-primary" /> {editingDevotional ? "Edit Devotional" : "Add New Devotional"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Daily spiritual reading for {church.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveDevotional} className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Devotional Title *</Label>
              <Input
                value={devotionalForm.title}
                onChange={e => setDevotionalForm({ ...devotionalForm, title: e.target.value })}
                placeholder="e.g. Abiding Under The Shadow"
                required
                className="text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Scripture Reference *</Label>
                <Input
                  value={devotionalForm.scriptureRef}
                  onChange={e => setDevotionalForm({ ...devotionalForm, scriptureRef: e.target.value })}
                  placeholder="e.g. Psalm 91:1"
                  required
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Scripture Quote *</Label>
                <Input
                  value={devotionalForm.scriptureQuote}
                  onChange={e => setDevotionalForm({ ...devotionalForm, scriptureQuote: e.target.value })}
                  placeholder="e.g. He who dwells in the shelter..."
                  required
                  className="text-xs"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Reflection *</Label>
              <Textarea
                value={devotionalForm.reflection}
                onChange={e => setDevotionalForm({ ...devotionalForm, reflection: e.target.value })}
                placeholder="Spiritual reflection message"
                required
                rows={3}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Prayer Point *</Label>
              <Textarea
                value={devotionalForm.prayer}
                onChange={e => setDevotionalForm({ ...devotionalForm, prayer: e.target.value })}
                placeholder="Concluding prayer"
                required
                rows={2}
                className="text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsDevotionalModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingDevotional}>
                {isSavingDevotional ? "Saving..." : editingDevotional ? "Update Devotional" : "Create Devotional"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE DEVOTIONAL DIALOG */}
      <Dialog open={!!devotionalToDelete} onOpenChange={open => !open && setDevotionalToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" /> Delete Devotional
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete &quot;{devotionalToDelete?.title}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setDevotionalToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteDevotional}>
              Delete Devotional
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PRAYER CREATE DIALOG */}
      <Dialog open={isPrayerModalOpen} onOpenChange={setIsPrayerModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <HandHeart className="size-5 text-primary" /> Post Prayer Request
            </DialogTitle>
            <DialogDescription className="text-xs">
              Add a prayer request on behalf of a member for {church.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSavePrayer} className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Author / Member Name</Label>
              <Input
                value={prayerForm.author_name}
                onChange={e => setPrayerForm({ ...prayerForm, author_name: e.target.value })}
                placeholder="e.g. Sister Maria"
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Prayer Request * (min 10 characters)</Label>
              <Textarea
                value={prayerForm.content}
                onChange={e => setPrayerForm({ ...prayerForm, content: e.target.value })}
                placeholder="Please pray for healing and guidance..."
                required
                minLength={10}
                rows={3}
                className="text-xs"
              />
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsPrayerModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingPrayer}>
                {isSavingPrayer ? "Submitting..." : "Submit Prayer"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE PRAYER DIALOG */}
      <Dialog open={!!prayerToDelete} onOpenChange={open => !open && setPrayerToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" /> Remove Prayer Request
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to remove this prayer request?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPrayerToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeletePrayer}>
              Remove Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* COMMUNITY GROUP CREATE / EDIT DIALOG */}
      <Dialog open={isCommunityModalOpen} onOpenChange={setIsCommunityModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="size-5 text-primary" /> {editingGroup ? "Edit Community Group" : "Add Community Group"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure a fellowship or ministry group for {church.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCommunity} className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Group Title *</Label>
              <Input
                value={groupForm.title}
                onChange={e => setGroupForm({ ...groupForm, title: e.target.value })}
                placeholder="e.g. Men's Breakfast Fellowship"
                required
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Description *</Label>
              <Textarea
                value={groupForm.description}
                onChange={e => setGroupForm({ ...groupForm, description: e.target.value })}
                placeholder="Details on meetings and target audience"
                required
                rows={2}
                className="text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Platform *</Label>
                <select
                  value={groupForm.platform}
                  onChange={e => setGroupForm({ ...groupForm, platform: e.target.value })}
                  className="w-full h-9 rounded-md border border-input bg-transparent px-3 py-1 text-xs shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="whatsapp" className="dark:bg-slate-900">WhatsApp</option>
                  <option value="telegram" className="dark:bg-slate-900">Telegram</option>
                  <option value="facebook" className="dark:bg-slate-900">Facebook</option>
                  <option value="messenger" className="dark:bg-slate-900">Messenger</option>
                  <option value="other" className="dark:bg-slate-900">Other</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Join Link *</Label>
                <Input
                  value={groupForm.joinLink}
                  onChange={e => setGroupForm({ ...groupForm, joinLink: e.target.value })}
                  placeholder="https://chat.whatsapp.com/..."
                  required
                  className="text-xs"
                />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsCommunityModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={isSavingGroup}>
                {isSavingGroup ? "Saving..." : editingGroup ? "Update Group" : "Create Group"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* DELETE COMMUNITY DIALOG */}
      <Dialog open={!!groupToDelete} onOpenChange={open => !open && setGroupToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="size-5" /> Delete Community Group
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to delete &quot;{groupToDelete?.title || groupToDelete?.name}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setGroupToDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDeleteCommunity}>
              Delete Group
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke API Key Confirmation Dialog */}
      <Dialog open={!!keyToRevoke} onOpenChange={open => !open && setKeyToRevoke(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" /> Revoke Church API Key
            </DialogTitle>
            <DialogDescription className="text-xs">
              Are you sure you want to permanently revoke this API key? External clients and n8n automations using this key will immediately lose access.
            </DialogDescription>
          </DialogHeader>

          {keyToRevoke && (
            <div className="p-3 border rounded-lg bg-muted/40 text-xs space-y-1 my-2">
              <div className="font-semibold text-slate-900 dark:text-slate-100">{keyToRevoke.name}</div>
              <div className="font-mono text-muted-foreground">{keyToRevoke.prefix}</div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setKeyToRevoke(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" disabled={isRevokingKey} onClick={handleRevokeKey}>
              {isRevokingKey ? "Revoking..." : "Revoke Key Immediately"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
