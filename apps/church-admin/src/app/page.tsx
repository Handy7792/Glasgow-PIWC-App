"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import { useAuth } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"
import { GooglePlayIcon, AppleIcon } from "@church/ui"
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Gift,
  HeartHandshake,
  Mail,
  MapPin,
  Menu,
  Mic,
  Navigation,
  Tv,
  X,
} from "lucide-react"

// Same fonts as the app, loaded from Google Fonts in the root layout
const serif = { className: "font-['Cormorant_Garamond',Georgia,serif]" }
const sans = { className: "font-['Manrope',system-ui,sans-serif]" }

// Same colours as the app
const NAVY = "#0B1150"
const YELLOW = "#F5C518"

const PLAY_URL = "https://play.google.com/store/apps/details?id=com.piwc.stoneyburn&pcampaignid=web_share"
const APP_STORE_URL = "https://apps.apple.com/us/app/cop-uk-piwc-stoneyburn/id6790023737"

interface ChurchItem {
  _id: string
  name: string
  slug: string
  address?: string
  city?: string
  country?: string
  logo_url?: string
  contact_email?: string
  mission_statement?: string
  sunday_service_time?: string
  isDefault?: boolean
}

const FALLBACK_CHURCH: ChurchItem = {
  _id: "default",
  name: "PIWC Stoneyburn",
  slug: "piwc-stoneyburn",
  address: "71 Stoneyburn Street, EH47 8JT",
  city: "Stoneyburn",
  country: "United Kingdom",
  contact_email: "piwcstoneyburn@gmail.com",
  mission_statement: "To raise a church of disciples through preaching the Gospel of Jesus Christ.",
  sunday_service_time: "10:00 AM – 12:30 PM",
  isDefault: true,
}

const FEATURES = [
  {
    icon: BookOpen,
    title: "A verse for every morning",
    body: "Open the app to a new verse each day, with your church's devotionals underneath. Missed a few days? They're all still there, newest first.",
  },
  {
    icon: Mic,
    title: "Sunday's sermon, on Tuesday",
    body: "Catch up on any message you missed, listen on the bus, or send one to a friend who needs to hear it.",
  },
  {
    icon: Tv,
    title: "Join us live",
    body: "Can't make it in person? The app tells you the moment the service goes live, so you can join from wherever you are.",
  },
  {
    icon: HeartHandshake,
    title: "Pray for one another",
    body: "Share a prayer request, with your name or without, and let the church family know when you've prayed for theirs.",
  },
  {
    icon: Calendar,
    title: "Know what's coming up",
    body: "Services, youth nights and special events, with a reminder before they start and one tap to add them to your calendar.",
  },
  {
    icon: Gift,
    title: "Give with ease",
    body: "Tithes and offerings, safely, from your phone, whenever you're ready.",
  },
]

function mapsUrl(church: ChurchItem) {
  const q = [church.name, church.address, church.city].filter(Boolean).join(", ")
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

/** A small drawing of the app's home screen. */
function PhonePreview() {
  return (
    <div
      className="relative mx-auto w-[280px] sm:w-[300px] rounded-[2.6rem] p-2.5 shadow-[0_30px_60px_-20px_rgba(11,17,80,0.45)]"
      style={{ background: "#141a52" }}
      aria-hidden="true"
    >
      <div className="rounded-[2.1rem] overflow-hidden bg-[#F4F1EA]">
        <div className="relative px-5 pt-6 pb-24 text-white" style={{ background: NAVY }}>
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/5" />
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="" className="size-7 rounded-full bg-white p-0.5" />
            <div className="leading-tight">
              <p className="text-[11px] font-bold">PIWC Stoneyburn</p>
              <p className="text-[9px] text-white/60">The Church of Pentecost UK</p>
            </div>
          </div>
          <div className="mt-6 flex items-center justify-between gap-3">
            <div>
              <p className={`${serif.className} text-[26px] leading-none`}>Good morning,</p>
              <p className={`${serif.className} text-[26px] leading-tight italic`} style={{ color: YELLOW }}>
                Grace
              </p>
            </div>
            <div className="relative size-14 shrink-0 rounded-full" style={{ background: "rgba(11,17,80,0.7)" }}>
              <svg viewBox="0 0 36 36" className="size-14 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15" fill="none" stroke={YELLOW} strokeWidth="3" strokeDasharray={`${(3 / 7) * 94.2} 94.2`} strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
                <span className="text-[13px] font-bold">3/7</span>
                <span className="text-[7px] text-white/60">this week</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative -mt-16 px-4 space-y-3 pb-6">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <p className="text-[9px] font-bold tracking-widest text-slate-400">NEXT SERVICE</p>
            <p className="mt-1 text-[13px] font-bold" style={{ color: NAVY }}>Sunday Worship</p>
            <p className="text-[10px] text-slate-500">Sunday · 10:00 AM</p>
            <div className="mt-3 flex gap-2">
              <span className="rounded-full px-3 py-1 text-[9px] font-bold text-white" style={{ background: NAVY }}>Add to calendar</span>
              <span className="rounded-full border border-slate-200 px-3 py-1 text-[9px] font-bold text-slate-600">Directions</span>
            </div>
          </div>
          <div className="rounded-2xl p-4 text-white" style={{ background: NAVY }}>
            <p className="text-[9px] font-bold tracking-widest" style={{ color: YELLOW }}>VERSE OF THE DAY</p>
            <p className={`${serif.className} mt-2 text-[15px] leading-snug italic`}>
              &ldquo;Be strong and take heart, all you who hope in the Lord.&rdquo;
            </p>
            <p className="mt-2 text-[9px] text-white/60">Psalm 31:24 · NIVUK</p>
          </div>
          <div className="grid grid-cols-4 gap-2 pt-1">
            {["Give", "Prayer", "Bible", "Sermons"].map((l) => (
              <div key={l} className="flex flex-col items-center gap-1">
                <div className="size-9 rounded-xl bg-white shadow-sm" />
                <span className="text-[8px] font-semibold text-slate-500">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function StoreButtons({ dark = false }: { dark?: boolean }) {
  const cls = dark
    ? "bg-white text-slate-900 hover:bg-slate-100"
    : "text-white hover:opacity-90"
  const style = dark ? undefined : { background: NAVY }
  return (
    <div className="flex flex-wrap gap-3">
      <a href={PLAY_URL} target="_blank" rel="noopener noreferrer" style={style}
        className={`inline-flex items-center gap-3 rounded-xl px-5 py-3 font-semibold transition ${cls}`}>
        <GooglePlayIcon className="size-6 shrink-0" />
        <span className="text-left leading-tight">
          <span className={`block text-[10px] uppercase tracking-wider ${dark ? "text-slate-500" : "text-white/60"}`}>Get it on</span>
          <span className="block text-sm font-bold">Google Play</span>
        </span>
      </a>
      <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer" style={style}
        className={`inline-flex items-center gap-3 rounded-xl px-5 py-3 font-semibold transition ${cls}`}>
        <AppleIcon className="size-6 shrink-0" />
        <span className="text-left leading-tight">
          <span className={`block text-[10px] uppercase tracking-wider ${dark ? "text-slate-500" : "text-white/60"}`}>Download on the</span>
          <span className="block text-sm font-bold">App Store</span>
        </span>
      </a>
    </div>
  )
}

export default function LandingPage() {
  const { user, logout } = useAuth()
  const [churches, setChurches] = useState<ChurchItem[]>([])
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const fetchChurches = async () => {
      try {
        const res = await apiFetch("/churches?isActive=true&limit=12")
        if (res.success && Array.isArray(res.data) && res.data.length) {
          setChurches(res.data)
          return
        }
      } catch {
        // fall through to the built-in details
      }
      setChurches([FALLBACK_CHURCH])
    }
    fetchChurches()
  }, [])

  const home = churches.find((c) => c.isDefault) || churches[0] || FALLBACK_CHURCH
  const others = churches.filter((c) => c._id !== home._id)
  const signedIn = !!user && user.role !== "SUPER_ADMIN"

  const nav = [
    { href: "#visit", label: "Visit us" },
    { href: "#app", label: "The app" },
    ...(others.length ? [{ href: "#churches", label: "Our churches" }] : []),
    { href: "#leaders", label: "For church leaders" },
  ]

  return (
    <div className={`${sans.className} min-h-screen flex flex-col bg-[#FBF8F1] text-slate-800 selection:bg-[#F5C518] selection:text-[#0B1150]`}>
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-black/5 bg-[#FBF8F1]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="size-9" />
            <span className="leading-tight">
              <span className="block font-bold" style={{ color: NAVY }}>PIWC Stoneyburn</span>
              <span className="block text-[11px] text-slate-500">The Church of Pentecost UK</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="hover:text-[#0B1150]">{n.label}</a>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {signedIn ? (
              <>
                <Link href="/church/dashboard" className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-white" style={{ background: NAVY }}>
                  Dashboard <ArrowRight className="size-4" />
                </Link>
                <button onClick={logout} className="rounded-full px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-600">
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/church/login" className="rounded-full px-4 py-2 text-sm font-semibold text-slate-700 hover:text-[#0B1150]">
                  Church login
                </Link>
                <Link href="/register-church" className="rounded-full px-4 py-2 text-sm font-semibold text-white" style={{ background: NAVY }}>
                  Register church
                </Link>
              </>
            )}
          </div>

          <button className="p-2 md:hidden" onClick={() => setMenuOpen((o) => !o)} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen}>
            {menuOpen ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-black/5 px-5 pb-5 md:hidden">
            {nav.map((n) => (
              <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="block py-3 font-medium text-slate-700">
                {n.label}
              </a>
            ))}
            {signedIn ? (
              <Link href="/church/dashboard" className="mt-2 block rounded-xl py-3 text-center font-semibold text-white" style={{ background: NAVY }}>
                Go to dashboard
              </Link>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/church/login" className="block rounded-xl border border-slate-300 py-3 text-center font-semibold text-slate-700">
                  Church login
                </Link>
                <Link href="/register-church" className="block rounded-xl py-3 text-center font-semibold text-white" style={{ background: NAVY }}>
                  Register church
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-14 pb-20 lg:grid-cols-[1.15fr_1fr] lg:pt-20 lg:pb-28">
          <div>
            <p className="text-sm font-semibold" style={{ color: "#8a6d00" }}>
              Welcome to {home.name}
            </p>
            <h1 className={`${serif.className} mt-4 text-5xl leading-[1.02] sm:text-6xl lg:text-7xl`} style={{ color: NAVY }}>
              Church doesn&apos;t stop <em className="relative z-0 whitespace-nowrap">
                on Monday.
                <span className="absolute inset-x-0 -bottom-1 -z-10 h-3 rounded-full opacity-60" style={{ background: YELLOW }} />
              </em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              A verse to start each morning, last Sunday&apos;s sermon when you need it, and a family to pray with all week.
              Our church app keeps you close to {home.name}, wherever the week takes you.
            </p>
            <div className="mt-8">
              <StoreButtons />
            </div>
            <p className="mt-4 text-sm text-slate-500">Free to download. No adverts.</p>
          </div>

          <div className="relative">
            <div className="absolute left-1/2 top-1/2 -z-0 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: "radial-gradient(circle, rgba(245,197,24,0.35), transparent 65%)" }} />
            <div className="relative">
              <PhonePreview />
            </div>
          </div>
        </div>
      </section>

      {/* VISIT US */}
      <section id="visit" className="scroll-mt-16 text-white" style={{ background: NAVY }}>
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold" style={{ color: YELLOW }}>Visit us</p>
            <h2 className={`${serif.className} mt-3 text-4xl leading-tight sm:text-5xl`}>
              You&apos;re welcome here, just as you are.
            </h2>
            {home.mission_statement && (
              <blockquote className={`${serif.className} mt-8 border-l-2 pl-5 text-2xl italic leading-snug text-white/80`} style={{ borderColor: YELLOW }}>
                {home.mission_statement}
              </blockquote>
            )}
          </div>

          <div className="space-y-4 self-end">
            <div className="flex gap-4 rounded-2xl bg-white/5 p-5">
              <Clock className="mt-0.5 size-5 shrink-0" style={{ color: YELLOW }} />
              <div>
                <p className="font-semibold">Sunday worship</p>
                <p className="text-white/70">{home.sunday_service_time || "10:00 AM"}</p>
              </div>
            </div>
            {(home.address || home.city) && (
              <div className="flex gap-4 rounded-2xl bg-white/5 p-5">
                <MapPin className="mt-0.5 size-5 shrink-0" style={{ color: YELLOW }} />
                <div className="flex-1">
                  <p className="font-semibold">Where to find us</p>
                  <p className="text-white/70">
                    {[home.address, home.city].filter(Boolean).join(", ")}
                  </p>
                  <a href={mapsUrl(home)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold" style={{ color: YELLOW }}>
                    <Navigation className="size-4" /> Get directions
                  </a>
                </div>
              </div>
            )}
            {home.contact_email && (
              <div className="flex gap-4 rounded-2xl bg-white/5 p-5">
                <Mail className="mt-0.5 size-5 shrink-0" style={{ color: YELLOW }} />
                <div>
                  <p className="font-semibold">Questions? Say hello</p>
                  <a href={`mailto:${home.contact_email}`} className="text-white/70 underline-offset-4 hover:underline">
                    {home.contact_email}
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* THE APP */}
      <section id="app" className="scroll-mt-16">
        <div className="mx-auto max-w-6xl px-5 py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold" style={{ color: "#8a6d00" }}>The app</p>
            <h2 className={`${serif.className} mt-3 text-4xl leading-tight sm:text-5xl`} style={{ color: NAVY }}>
              Everything from Sunday, with you all week
            </h2>
          </div>

          <div className="mt-14 grid gap-x-12 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="border-t border-slate-300/70 pt-6">
                <f.icon className="size-6" style={{ color: NAVY }} strokeWidth={1.75} />
                <h3 className="mt-4 text-lg font-bold" style={{ color: NAVY }}>{f.title}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* OTHER CHURCHES (only shown once there is more than one) */}
      {others.length > 0 && (
        <section id="churches" className="scroll-mt-16 border-t border-black/5 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className={`${serif.className} text-4xl`} style={{ color: NAVY }}>Our churches</h2>
            <p className="mt-2 text-slate-600">One app for every church. Pick yours when you open it, and switch any time.</p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[home, ...others].map((c) => (
                <a key={c._id} href={mapsUrl(c)} target="_blank" rel="noopener noreferrer"
                  className="group flex items-start gap-4 rounded-2xl border border-slate-200 p-5 transition hover:border-slate-300 hover:shadow-sm">
                  <img src={c.logo_url || "/logo.png"} alt="" className="size-12 rounded-full object-cover" />
                  <div className="min-w-0">
                    <p className="truncate font-bold" style={{ color: NAVY }}>{c.name}</p>
                    {c.city && <p className="mt-1 text-sm text-slate-500">{c.city}</p>}
                    {c.sunday_service_time && <p className="text-sm text-slate-500">Sundays, {c.sunday_service_time}</p>}
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CHURCH LEADERS */}
      <section id="leaders" className="scroll-mt-16 px-5 pb-24">
        <div className="mx-auto grid max-w-6xl items-center gap-8 rounded-3xl border border-slate-200 bg-white p-8 sm:p-12 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p className="text-sm font-semibold" style={{ color: "#8a6d00" }}>For church leaders</p>
            <h2 className={`${serif.className} mt-3 text-3xl leading-tight sm:text-4xl`} style={{ color: NAVY }}>
              Run your church&apos;s app from any browser
            </h2>
            <p className="mt-4 max-w-xl leading-relaxed text-slate-600">
              Post sermons and devotionals, plan events, look after the prayer wall and send
              notifications to your members. Is your church part of The Church of Pentecost? Bring it onto the app too.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-stretch">
            {signedIn ? (
              <Link href="/church/dashboard" className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold text-white" style={{ background: NAVY }}>
                Go to your dashboard <ArrowRight className="size-4" />
              </Link>
            ) : (
              <>
                <Link href="/church/login" className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold text-white" style={{ background: NAVY }}>
                  Church admin login <ArrowRight className="size-4" />
                </Link>
                <Link href="/register-church" className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-6 py-3.5 font-semibold text-slate-700 hover:bg-slate-50">
                  Register your church
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* DOWNLOAD */}
      <section id="download" className="scroll-mt-16 relative overflow-hidden text-white" style={{ background: NAVY }}>
        <div className="absolute -right-24 -top-24 size-80 rounded-full bg-white/5" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-20 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 className={`${serif.className} text-4xl leading-tight sm:text-5xl`}>
              Bring your church <em style={{ color: YELLOW }}>home</em> with you.
            </h2>
            <p className="mt-4 text-white/70">
              Download the app, choose {home.name}, and you&apos;re in. It takes less than a minute.
            </p>
          </div>
          <StoreButtons dark />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#070B38] py-10 text-sm text-white/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="size-8" />
            <span className="font-semibold text-white">{home.name}</span>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/share/legal" className="hover:text-white">Privacy &amp; terms</Link>
            <Link href="/church/login" className="hover:text-white">Church admin login</Link>
            <Link href="/register-church" className="hover:text-white">Register a church</Link>
          </div>
          <p>© {new Date().getFullYear()} {home.name}, The Church of Pentecost UK</p>
        </div>
      </footer>
    </div>
  )
}
