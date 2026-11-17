"use client"

import React, { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Shield,
  Lock,
  ArrowRight,
  Loader2,
  KeyRound,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  Fingerprint,
  Church,
} from "lucide-react"

export default function SuperAdminLoginPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setErrorMsg(null)

    try {
      const loginRes = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      })

      const token = loginRes.data.accessToken
      const refreshToken = loginRes.data.refreshToken

      // Fetch user profile to verify SUPER_ADMIN role
      const profileRes = await apiFetch("/user/profile", {
        headers: { Authorization: `Bearer ${token}` },
      })

      const userData = profileRes.data.user || profileRes.data

      if (userData.role !== "SUPER_ADMIN") {
        throw new Error(
          "Access Restricted: This portal is strictly for Platform Super Administrators. Church administrators and staff must sign in through the Church Admin Portal."
        )
      }

      toast.success("Welcome back, Super Administrator!")
      login(token, refreshToken, userData, "/admin")
    } catch (error: any) {
      const msg = error.message || "Failed to log in as Super Admin"
      setErrorMsg(msg)
      toast.error(msg)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-950 text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950 overflow-x-hidden">
      {/* LEFT COLUMN: AUTHENTICATION FORM */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-12 relative z-10 bg-slate-950 border-r border-slate-900/80">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-0 w-80 h-80 bg-amber-500/10 blur-[100px] rounded-full pointer-events-none -z-10" />

        {/* Top Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-slate-200 hover:text-white transition-colors group"
          >
            <div className="size-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 group-hover:scale-105 transition-transform">
              <Shield className="size-5" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-base block leading-tight">
                Church Platform
              </span>
              <span className="text-[10px] uppercase font-semibold tracking-wider text-amber-500 block">
                Platform Console
              </span>
            </div>
          </Link>

          <Link
            href="/login"
            className="text-xs text-slate-400 hover:text-amber-400 inline-flex items-center gap-1.5 transition-colors font-medium py-1 px-2.5 rounded-lg border border-slate-800 hover:border-amber-500/30 bg-slate-900/50"
          >
            <Church className="size-3.5" />
            <span>Church Portal</span>
          </Link>
        </div>

        {/* Centered Login Box */}
        <div className="py-8 sm:py-12 my-auto max-w-md w-full mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30 mb-4 shadow-xs">
              <span className="size-2 rounded-full bg-amber-400 animate-pulse" />
              <span>SUPER ADMIN CONSOLE</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">
              Master Administration
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Authenticate with platform master credentials for global church directory, API keys, and security controls.
            </p>
          </div>

          {/* Inline Error Alert with quick redirect if wrong account role */}
          {errorMsg && (
            <div className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex flex-col gap-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="size-4 text-red-400 shrink-0 mt-0.5" />
                <span className="leading-snug">{errorMsg}</span>
              </div>
              {errorMsg.includes("Church Portal") && (
                <div className="pt-2 border-t border-red-500/20 flex justify-end">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-red-500/40 bg-red-900/30 text-white hover:bg-red-900/60"
                    onClick={() => router.push("/login")}
                  >
                    Go to Church Admin Login <ArrowRight className="size-3 ml-1" />
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label
                htmlFor="admin-email"
                className="text-xs font-semibold uppercase tracking-wider text-slate-300 block mb-2"
              >
                Platform Master Email
              </Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="size-4" />
                </div>
                <Input
                  id="admin-email"
                  type="email"
                  placeholder="superadmin@platform.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="pl-10 h-11 bg-slate-900/90 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-amber-500 focus-visible:border-amber-500/50 rounded-xl text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label
                  htmlFor="admin-password"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  Master Password
                </Label>
                <span className="text-[11px] text-slate-500">
                  Role: SUPER_ADMIN
                </span>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="size-4" />
                </div>
                <Input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="pl-10 pr-10 h-11 bg-slate-900/90 border-slate-800 text-slate-100 placeholder:text-slate-600 focus-visible:ring-amber-500 focus-visible:border-amber-500/50 rounded-xl text-sm"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 py-1">
              <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Fingerprint className="size-3.5 text-amber-500" />
                <span>Zero-Trust Session Guard</span>
              </span>
              <span className="text-[11px] text-slate-500">
                256-bit TLS Encrypted
              </span>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-amber-500 via-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold h-12 rounded-xl shadow-lg shadow-amber-500/20 text-sm transition-all hover:shadow-amber-500/30 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin text-slate-950" />
                  <span>Verifying Master Credentials...</span>
                </>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <KeyRound className="size-4" />
                  <span>Authenticate &amp; Enter Platform Console</span>
                  <ArrowRight className="size-4 ml-1" />
                </span>
              )}
            </Button>
          </form>

          {/* Switch to Local Church Admin */}
          <div className="mt-8 pt-6 border-t border-slate-900 flex flex-col gap-3">
            <div className="rounded-xl bg-slate-900/60 border border-slate-800/80 p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center shrink-0">
                  <Church className="size-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-200">
                    Local Church Administrator?
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Sign in to manage sermons, events, and giving.
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                asChild
                className="h-8 text-xs border-slate-700 hover:bg-slate-800 text-slate-200 shrink-0"
              >
                <Link href="/login">Church Login</Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-6 border-t border-slate-900 text-xs text-slate-500 flex items-center justify-between">
          <span>&copy; {new Date().getFullYear()} Church Platform Master System</span>
          <span className="text-[11px] text-slate-600">Encrypted Admin Access</span>
        </div>
      </div>

      {/* RIGHT COLUMN: BACKGROUND IMAGE WITH PROFESSIONAL OVERLAY */}
      <div className="relative hidden lg:block lg:col-span-6 xl:col-span-7 bg-muted overflow-hidden">
        <img
          src="/church_auth_bg.png"
          alt="Church Platform Architecture"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.45] brightness-[0.55]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-slate-950/20 flex flex-col justify-end p-10 xl:p-14 text-white">
          <div className="max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 backdrop-blur-md text-amber-400 border border-amber-500/40 mb-3.5 shadow-sm">
              <Shield className="size-3.5" />
              <span>Platform Super Administration</span>
            </div>
            <h2 className="text-3xl font-extrabold tracking-tight mb-2 text-white">
              Global Platform Governance
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Master control for multi-church directory, API integrations, and system-wide settings across all assemblies.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
