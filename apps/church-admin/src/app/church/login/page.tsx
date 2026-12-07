"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { LoginForm } from "@/components/login-form"
import { superAdminSiteUrl } from "@/lib/portal-urls"
import { ArrowLeft, CalendarDays, HandHeart, Mic, Tv } from "lucide-react"

const highlights = [
  { icon: Mic, label: "Sermons" },
  { icon: CalendarDays, label: "Events" },
  { icon: HandHeart, label: "Giving & prayer" },
  { icon: Tv, label: "Watch live" },
]

export default function ChurchLoginPage() {
  const [superAdminUrl, setSuperAdminUrl] = useState("")
  useEffect(() => setSuperAdminUrl(`${superAdminSiteUrl(window.location.host)}/admin/login`), [])

  return (
    <div className="grid min-h-svh bg-slate-50 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Form side */}
      <div className="relative flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="" className="size-10 rounded-full bg-white object-contain p-0.5 shadow-sm ring-1 ring-slate-200" />
            <div className="leading-tight">
              <span className="block text-sm font-bold text-slate-900">Church Admin</span>
              <span className="block text-[11px] font-medium uppercase tracking-wider text-[#1e3a8a]">Portal</span>
            </div>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-white hover:text-slate-900"
          >
            <ArrowLeft className="size-3.5" />
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
            <LoginForm />
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Platform super admin?{" "}
          <a href={superAdminUrl || "#"} className="font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline">
            Sign in here
          </a>
        </p>
      </div>

      {/* Brand side */}
      <div className="relative hidden overflow-hidden lg:block">
        <img
          src="/church_auth_bg.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f1f5c]/85 via-[#1e3a8a]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0f1f5c]/90 via-transparent to-transparent" />

        <div className="relative flex h-full flex-col justify-between p-12 text-white xl:p-16">
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-[#facc15]" />
            Church Administration
          </span>

          <div className="max-w-lg space-y-6">
            <h2 className="text-4xl font-bold leading-tight tracking-tight xl:text-5xl">
              Serve your church,{" "}
              <span className="text-[#facc15]">all in one place.</span>
            </h2>
            <p className="text-base leading-relaxed text-slate-200">
              Share sermons and events, follow giving and prayer requests, and keep your members connected
              through the church app.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2">
              {highlights.map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md"
                >
                  <div className="flex size-9 items-center justify-center rounded-xl bg-[#facc15] text-[#0f1f5c]">
                    <Icon className="size-4" />
                  </div>
                  <span className="text-sm font-medium">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
