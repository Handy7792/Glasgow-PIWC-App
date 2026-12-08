"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import { apiFetch } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"
import {
  UsersIcon,
  MicIcon,
  CalendarDaysIcon,
  BookOpenIcon,
  HandHeartIcon,
  Users2Icon,
  GiftIcon,
  TrendingUpIcon,
  ArrowRightIcon,
  Church as ChurchIcon,
} from "lucide-react"

interface DashboardData {
  users: { total: number; newThisMonth: number }
  sermons: { total: number }
  events: { total: number; upcoming: number; totalRsvps: number }
  devotionals: { total: number; totalReads: number }
  prayer: { totalRequests: number; activeRequests: number; totalPrays: number }
  community: { totalGroups: number; activeGroups: number }
  giving: { totalThisYear: number; totalThisMonth: number }
  registrationChart: { date: string; count: number }[]
  recentUsers: { id: string; name: string; email: string; image: string; joinedAt: string }[]
}

export default function DashboardPage() {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === "SUPER_ADMIN"
  const [data, setData] = useState<DashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [pendingApproval, setPendingApproval] = useState(false)

  useEffect(() => {
    fetchDashboard()
  }, [])

  // A self-registered church stays out of the app until it is approved
  useEffect(() => {
    const churchId = typeof user?.church === "string" ? user.church : user?.church?._id
    if (isSuperAdmin || !churchId) return
    apiFetch(`/churches/${churchId}`)
      .then((res) => setPendingApproval(!!res?.success && res.data?.isActive === false))
      .catch(() => {})
  }, [user, isSuperAdmin])

  const fetchDashboard = async () => {
    try {
      setIsLoading(true)
      const res = await apiFetch("/admin/dashboard")
      if (res.success) setData(res.data)
    } catch (error) {
      toast.error("Failed to load dashboard data")
    } finally {
      setIsLoading(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex-1 space-y-6 p-8 pt-6">
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-9 w-[250px] mb-2" />
            <Skeleton className="h-5 w-[300px]" />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-[100px]" />
                <Skeleton className="h-8 w-8 rounded-lg" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-[60px] mb-1" />
                <Skeleton className="h-3 w-[120px]" />
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="lg:col-span-5">
            <CardHeader>
              <Skeleton className="h-6 w-[200px] mb-2" />
              <Skeleton className="h-4 w-[300px]" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-56 w-full" />
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <Skeleton className="h-6 w-[120px] mb-2" />
                <Skeleton className="h-4 w-[150px]" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <Skeleton className="h-9 w-9 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-4 w-[120px] mb-1" />
                      <Skeleton className="h-3 w-[150px]" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <p className="text-muted-foreground">Failed to load dashboard data.</p>
      </div>
    )
  }

  const statCards = [
    {
      title: "Total Users",
      value: data.users.total,
      subtitle: `+${data.users.newThisMonth} this month`,
      icon: UsersIcon,
      color: "text-blue-600",
      bg: "bg-blue-50",
      href: isSuperAdmin ? "/admin/users" : "/church/community",
    },
    {
      title: "Sermons",
      value: data.sermons.total,
      subtitle: "Total published",
      icon: MicIcon,
      color: "text-purple-600",
      bg: "bg-purple-50",
      href: "/church/sermons",
    },
    {
      title: "Events",
      value: data.events.total,
      subtitle: `${data.events.upcoming} upcoming`,
      icon: CalendarDaysIcon,
      color: "text-orange-600",
      bg: "bg-orange-50",
      href: "/church/events",
    },
    {
      title: "Devotionals",
      value: data.devotionals.total,
      subtitle: `${data.devotionals.totalReads} total reads`,
      icon: BookOpenIcon,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      href: "/church/devotionals",
    },
    {
      title: "Prayer Requests",
      value: data.prayer.activeRequests,
      subtitle: `${data.prayer.totalPrays} total prays`,
      icon: HandHeartIcon,
      color: "text-rose-600",
      bg: "bg-rose-50",
      href: "/church/prayer",
    },
    {
      title: "Community Groups",
      value: data.community.activeGroups,
      subtitle: `${data.community.totalGroups} total groups`,
      icon: Users2Icon,
      color: "text-teal-600",
      bg: "bg-teal-50",
      href: "/church/community",
    },
    {
      title: "Giving This Month",
      value: `£${data.giving.totalThisMonth.toFixed(2)}`,
      subtitle: `£${data.giving.totalThisYear.toFixed(2)} this year`,
      icon: GiftIcon,
      color: "text-amber-600",
      bg: "bg-amber-50",
      href: "/church/giving",
    },
    {
      title: "Event RSVPs",
      value: data.events.totalRsvps,
      subtitle: "Total RSVPs received",
      icon: TrendingUpIcon,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
      href: "/church/events",
    },
  ]

  const maxChartVal = Math.max(...data.registrationChart.map(d => d.count), 1)

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      {pendingApproval && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <p className="font-semibold">Your church is waiting for approval</p>
          <p className="mt-0.5">
            You can add sermons, devotionals and events now. Your church will appear in the app, and you can send
            notifications, once the platform team approves it.
          </p>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">
            {user?.role === "SUPER_ADMIN" ? "Platform Administration Overview" : "Overview of your church activity."}
          </p>
        </div>
      </div>

      {/* STAT CARDS */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, i) => (
          <Link key={i} href={card.href}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer group">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{card.title}</CardTitle>
                <div className={`p-2 rounded-lg ${card.bg}`}>
                  <card.icon className={`h-4 w-4 ${card.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{card.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{card.subtitle}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        {/* REGISTRATION CHART */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>User Registrations</CardTitle>
            <CardDescription>New app users over the last 30 days.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-56 flex items-end justify-between gap-[2px]">
              {data.registrationChart.map((item, i) => {
                const height = maxChartVal > 0 ? (item.count / maxChartVal) * 100 : 0
                return (
                  <div key={i} className="flex flex-col items-center gap-1 group relative flex-1">
                    <div className="absolute -top-8 bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity z-10 whitespace-nowrap pointer-events-none">
                      {item.count} user{item.count !== 1 ? "s" : ""}<br />{item.date}
                    </div>
                    <div
                      className="w-full bg-blue-500 rounded-t-sm min-h-[4px] hover:bg-blue-600 transition-colors"
                      style={{ height: `${Math.max(height, 2)}%` }}
                    />
                  </div>
                )
              })}
            </div>
            <div className="flex justify-between mt-2 text-[10px] text-muted-foreground">
              <span>{data.registrationChart[0]?.date.slice(5)}</span>
              <span>{data.registrationChart[data.registrationChart.length - 1]?.date.slice(5)}</span>
            </div>
          </CardContent>
        </Card>

        {/* RECENT USERS */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Users</CardTitle>
              <CardDescription>Newest app members.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href={isSuperAdmin ? "/admin/users" : "/church/community"}>
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.recentUsers.map((user) => (
                <div key={user.id} className="flex items-center gap-3">
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={user.image} alt={user.name} />
                    <AvatarFallback className="text-xs">
                      {user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    {new Date(user.joinedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </Badge>
                </div>
              ))}
              {data.recentUsers.length === 0 && (
                <div className="text-center text-muted-foreground text-sm py-4">
                  No users yet.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* QUICK LINKS */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Jump to frequently used pages.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <Button variant="outline" className="justify-start gap-2" asChild>
              <Link href="/church/sermons/add">
                <MicIcon className="h-4 w-4 text-purple-500" /> New Sermon
              </Link>
            </Button>
            <Button variant="outline" className="justify-start gap-2" asChild>
              <Link href="/church/events/new">
                <CalendarDaysIcon className="h-4 w-4 text-orange-500" /> New Event
              </Link>
            </Button>
            <Button variant="outline" className="justify-start gap-2" asChild>
              <Link href="/church/devotionals/new">
                <BookOpenIcon className="h-4 w-4 text-emerald-500" /> New Devotional
              </Link>
            </Button>
            <Button variant="outline" className="justify-start gap-2" asChild>
              <Link href="/church/prayer">
                <HandHeartIcon className="h-4 w-4 text-rose-500" /> View Prayers
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
