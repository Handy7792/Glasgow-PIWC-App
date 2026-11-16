"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import {
  Smartphone,
  Download,
  Mic,
  BookOpen,
  Calendar,
  HeartHandshake,
  Tv,
  Gift,
  ShieldCheck,
  ArrowRight,
  Church as ChurchIcon,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Clock,
  Sparkles,
} from "lucide-react"

interface ChurchItem {
  _id: string
  name: string
  slug: string
  city?: string
  country?: string
  logo_url?: string
  sunday_service_time?: string
  isDefault?: boolean
}

export default function LandingPage() {
  const { user } = useAuth()
  const [churches, setChurches] = useState<ChurchItem[]>([])
  const [loadingChurches, setLoadingChurches] = useState(true)

  useEffect(() => {
    const fetchChurches = async () => {
      try {
        const res = await apiFetch("/churches?limit=6")
        if (res.success && res.data) {
          setChurches(res.data)
        }
      } catch (e) {
        // Fallback default
        setChurches([
          {
            _id: "default",
            name: "PIWC Stoneyburn",
            slug: "piwc-stoneyburn",
            city: "Stoneyburn",
            country: "United Kingdom",
            sunday_service_time: "10:00 AM – 12:30 PM",
            isDefault: true,
          },
        ])
      } finally {
        setLoadingChurches(false)
      }
    }
    fetchChurches()
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* HEADER / NAVIGATION */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-sm">
              <ChurchIcon className="size-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block leading-tight">
                PIWC Stoneyburn
              </span>
              <span className="text-[11px] text-slate-500 font-medium tracking-wide uppercase">
                Church Platform
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#features" className="hover:text-blue-600 transition-colors">
              Features
            </a>
            <a href="#churches" className="hover:text-blue-600 transition-colors">
              Churches
            </a>
            <a href="#download" className="hover:text-blue-600 transition-colors">
              Get Mobile App
            </a>
            <a href="#about" className="hover:text-blue-600 transition-colors">
              About
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm">
                <Link href="/dashboard" className="flex items-center gap-2">
                  Go to Dashboard <ArrowRight className="size-4" />
                </Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild className="text-slate-700 hover:text-blue-600">
                  <Link href="/login">Admin Login</Link>
                </Button>
                <Button asChild className="bg-blue-600 hover:bg-blue-700 text-white font-medium shadow-sm">
                  <Link href="/register-church" className="flex items-center gap-1.5">
                    Register Church
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pt-16 pb-20 lg:pt-24 lg:pb-32 bg-gradient-to-b from-blue-50/50 via-white to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-100/80 text-blue-800 text-xs font-semibold tracking-wide border border-blue-200">
                <Sparkles className="size-3.5 text-blue-600" />
                <span>Next-Generation Church App & Platform</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-slate-950 tracking-tight leading-[1.12]">
                Connect, Engage & Grow Your{" "}
                <span className="text-blue-600 underline decoration-blue-200 underline-offset-8">
                  Church Family
                </span>{" "}
                Everywhere
              </h1>

              <p className="text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Experience powerful sermons, daily devotionals, event schedules, community prayers, and live services right from your pocket. Designed for believers and equipped with full administrative control for church leaders.
              </p>

              <div className="flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start pt-2">
                <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md h-12 px-6">
                  <a href="#download" className="flex items-center gap-2">
                    <Download className="size-4" /> Download Mobile App
                  </a>
                </Button>
                <Button asChild variant="outline" size="lg" className="h-12 px-6 border-slate-300 font-semibold hover:bg-slate-100">
                  <Link href="/register-church" className="flex items-center gap-2">
                    <ChurchIcon className="size-4 text-blue-600" /> Register Your Church
                  </Link>
                </Button>
              </div>

              {/* Trust highlights */}
              <div className="pt-6 border-t border-slate-200/80 grid grid-cols-3 gap-4 text-left">
                <div>
                  <p className="text-2xl font-bold text-slate-900">100%</p>
                  <p className="text-xs text-slate-500 font-medium">Free for Members</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">Instant</p>
                  <p className="text-xs text-slate-500 font-medium">Church Switcher</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">Automated</p>
                  <p className="text-xs text-slate-500 font-medium">API & n8n Ready</p>
                </div>
              </div>
            </div>

            {/* Hero App Mockup / Visual */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-sm rounded-[2.5rem] bg-slate-900 p-4 shadow-2xl ring-1 ring-slate-900/10">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 h-5 w-32 bg-slate-900 rounded-b-xl z-20"></div>
                <div className="overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-900 text-white p-6 aspect-[9/18] flex flex-col justify-between relative shadow-inner">
                  {/* Mock App Header */}
                  <div className="space-y-4 pt-4">
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-2">
                        <div className="size-7 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">
                          PS
                        </div>
                        <div>
                          <div className="text-xs font-bold leading-none">PIWC Stoneyburn</div>
                          <div className="text-[10px] text-white/70">Worship & Ministry</div>
                        </div>
                      </div>
                      <Badge className="bg-emerald-500 text-white border-0 text-[10px] px-2 py-0.5">
                        Active
                      </Badge>
                    </div>

                    {/* Today's Word */}
                    <div className="rounded-xl bg-white/10 p-4 backdrop-blur-md border border-white/10">
                      <div className="text-[10px] text-blue-200 font-semibold uppercase tracking-wider">
                        Today&apos;s Devotional
                      </div>
                      <div className="text-sm font-bold mt-1">Walking in Supernatural Grace</div>
                      <div className="text-xs text-white/80 mt-1 italic">
                        &quot;For by grace you have been saved through faith...&quot;
                      </div>
                    </div>

                    {/* Live Broadcast Card */}
                    <div className="rounded-xl bg-rose-600/30 p-3.5 backdrop-blur border border-rose-400/30 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="size-2.5 rounded-full bg-rose-500 animate-pulse"></span>
                        <div>
                          <div className="text-xs font-bold">Sunday Service</div>
                          <div className="text-[10px] text-white/80">10:00 AM – 12:30 PM</div>
                        </div>
                      </div>
                      <div className="text-xs font-semibold px-2.5 py-1 bg-white text-rose-600 rounded-lg">
                        Watch
                      </div>
                    </div>
                  </div>

                  {/* Mock Quick Navigation */}
                  <div className="grid grid-cols-4 gap-2 pt-4 border-t border-white/10 text-center">
                    <div className="flex flex-col items-center">
                      <div className="size-8 rounded-lg bg-white/15 flex items-center justify-center">
                        <Mic className="size-4" />
                      </div>
                      <span className="text-[9px] mt-1">Sermons</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="size-8 rounded-lg bg-white/15 flex items-center justify-center">
                        <Calendar className="size-4" />
                      </div>
                      <span className="text-[9px] mt-1">Events</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="size-8 rounded-lg bg-white/15 flex items-center justify-center">
                        <HeartHandshake className="size-4" />
                      </div>
                      <span className="text-[9px] mt-1">Prayer</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="size-8 rounded-lg bg-white/15 flex items-center justify-center">
                        <Gift className="size-4" />
                      </div>
                      <span className="text-[9px] mt-1">Give</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM FEATURES SECTION */}
      <section id="features" className="py-20 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-3 mb-16">
            <h2 className="text-xs font-bold text-blue-600 uppercase tracking-widest">
              What Churches Can Do
            </h2>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              A Complete Church Operating System
            </h3>
            <p className="text-slate-600 text-base">
              Everything your ministry needs to reach your congregation, build community, and automate ministry workflows.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
              <CardHeader>
                <div className="size-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-2">
                  <Mic className="size-6" />
                </div>
                <CardTitle className="text-lg font-bold">Audio & Video Sermons</CardTitle>
                <CardDescription>
                  Publish and organize messages by speaker and category. Believers can stream, download, and share life-changing messages.
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Feature 2 */}
            <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
              <CardHeader>
                <div className="size-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
                  <BookOpen className="size-6" />
                </div>
                <CardTitle className="text-lg font-bold">Daily Devotionals</CardTitle>
                <CardDescription>
                  Keep your church spiritually nurtured every morning with Scripture of the day, pastoral reflections, and guided prayers.
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Feature 3 */}
            <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
              <CardHeader>
                <div className="size-12 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center mb-2">
                  <Calendar className="size-6" />
                </div>
                <CardTitle className="text-lg font-bold">Event Calendar & 1-Tap RSVP</CardTitle>
                <CardDescription>
                  Keep members updated with upcoming worship nights, youth rallies, and conferences with calendar sync and push reminders.
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Feature 4 */}
            <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
              <CardHeader>
                <div className="size-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2">
                  <HeartHandshake className="size-6" />
                </div>
                <CardTitle className="text-lg font-bold">Community Prayer Wall</CardTitle>
                <CardDescription>
                  Members can post prayer needs anonymously or by name, and fellow believers can tap &quot;I Prayed&quot; to stand in agreement.
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Feature 5 */}
            <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
              <CardHeader>
                <div className="size-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-2">
                  <Tv className="size-6" />
                </div>
                <CardTitle className="text-lg font-bold">Live Stream Broadcast</CardTitle>
                <CardDescription>
                  Direct YouTube & live media integration. Members get instant push alerts the moment Sunday services go live.
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Feature 6 */}
            <Card className="border-slate-200 hover:border-blue-400 hover:shadow-md transition-all">
              <CardHeader>
                <div className="size-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                  <ShieldCheck className="size-6" />
                </div>
                <CardTitle className="text-lg font-bold">API Keys & Automations</CardTitle>
                <CardDescription>
                  Generate granular API keys for n8n, Make, or custom bots to auto-post sermons, sync donor data, or schedule reminders safely.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* CHURCH DIRECTORY PREVIEW */}
      <section id="churches" className="py-20 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <h2 className="text-xs font-bold text-blue-600 uppercase tracking-widest">
                Churches On The Platform
              </h2>
              <h3 className="text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
                Explore Participating Churches
              </h3>
            </div>
            <Button asChild variant="outline" className="mt-4 md:mt-0">
              <Link href="/register-church" className="flex items-center gap-2">
                Register Your Church <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {churches.map((church) => (
              <Card key={church._id} className="border-slate-200 hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start gap-4">
                    <div className="size-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg shrink-0">
                      {church.logo_url ? (
                        <img src={church.logo_url} alt={church.name} className="size-12 rounded-xl object-cover" />
                      ) : (
                        <ChurchIcon className="size-6" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-base text-slate-900 truncate">
                          {church.name}
                        </h4>
                        {church.isDefault && (
                          <Badge className="bg-blue-600 text-[10px] text-white">Default</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                        <MapPin className="size-3.5 text-slate-400 shrink-0" />
                        <span>{church.city || "Scotland"}, {church.country || "UK"}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                        <Clock className="size-3.5 text-slate-400 shrink-0" />
                        <span>{church.sunday_service_time || "10:00 AM Service"}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* APP DOWNLOAD SECTION */}
      <section id="download" className="py-24 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <Badge className="bg-blue-500/20 text-blue-300 border-blue-400/30 text-xs px-3 py-1 mb-4">
            Available on iOS & Android
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight max-w-2xl mx-auto">
            Get the Church Mobile App Today
          </h2>
          <p className="text-slate-300 text-base max-w-xl mx-auto mt-4">
            Download our unified app, select your church (or switch anytime from the top bar), and stay connected with your local body of Christ.
          </p>

          <div className="flex flex-wrap justify-center gap-4 mt-8">
            {/* Google Play Button */}
            <a
              href="#playstore"
              className="inline-flex items-center gap-3 bg-white text-slate-900 hover:bg-slate-100 font-semibold px-6 py-3 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <Smartphone className="size-6 text-blue-600" />
              <div className="text-left">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 leading-none">Get it on</div>
                <div className="text-sm font-bold">Google Play Store</div>
              </div>
            </a>

            {/* Apple App Store Button */}
            <a
              href="#appstore"
              className="inline-flex items-center gap-3 bg-white text-slate-900 hover:bg-slate-100 font-semibold px-6 py-3 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <Smartphone className="size-6 text-slate-900" />
              <div className="text-left">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 leading-none">Download on the</div>
                <div className="text-sm font-bold">Apple App Store</div>
              </div>
            </a>

            {/* Direct APK Button */}
            <a
              href="/app-debug.apk"
              download
              className="inline-flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg transition-transform hover:-translate-y-0.5 border border-blue-400/30"
            >
              <Download className="size-6" />
              <div className="text-left">
                <div className="text-[10px] uppercase tracking-wider text-blue-200 leading-none">Direct Install</div>
                <div className="text-sm font-bold">Download Android APK</div>
              </div>
            </a>
          </div>

          <div className="mt-8 flex items-center justify-center gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-400" /> Works on Android 8.0+ & iOS 14+
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-400" /> Zero Cost / Ad-Free
            </span>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-slate-950 text-slate-400 py-12 border-t border-slate-800 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="size-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold">
              <ChurchIcon className="size-4" />
            </div>
            <span className="font-bold text-white tracking-tight">PIWC Stoneyburn Church Platform</span>
          </div>

          <div className="flex gap-6 text-xs items-center">
            <Link href="/share/legal" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/share/legal" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/login" className="hover:text-white transition-colors">Church Admin Login</Link>
            <Link href="/register-church" className="hover:text-white transition-colors">Register Church</Link>
            <Link href="/admin/login" className="text-amber-400 hover:text-amber-300 transition-colors flex items-center gap-1 font-medium">
              <ShieldCheck className="size-3.5" /> Super Admin
            </Link>
          </div>

          <div className="text-xs text-slate-500">
            © {new Date().getFullYear()} PIWC Stoneyburn & Church Platform. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  )
}
