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
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Shield, Lock, ArrowLeft, Loader2, KeyRound } from "lucide-react"

export default function SuperAdminLoginPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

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
          "Access Denied: This portal is strictly for Platform Super Administrators. Church staff please log in via the Church Portal."
        )
      }

      toast.success("Welcome back, Super Administrator!")
      login(token, refreshToken, userData, "/admin")
    } catch (error: any) {
      toast.error(error.message || "Failed to log in as Super Admin")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden selection:bg-amber-500 selection:text-slate-950">
      {/* Background glow effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-blue-600/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px] bg-amber-500/10 blur-[100px] rounded-full pointer-events-none" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="flex justify-center mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to Church Platform Home
          </Link>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="size-14 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20 mb-4 ring-4 ring-amber-500/20">
            <Shield className="size-7" />
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white">
            Platform Super Admin
          </h2>
          <p className="mt-1 text-xs text-slate-400 max-w-xs">
            Restricted master administration portal for platform oversight, security, and multi-church controls.
          </p>
        </div>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <Card className="bg-slate-900/90 border-slate-800 text-slate-100 shadow-2xl backdrop-blur-xl">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-base font-semibold text-slate-200 flex items-center gap-2">
              <KeyRound className="size-4 text-amber-400" />
              Super Admin Authentication
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Enter your master platform credentials below.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="admin-email" className="text-xs text-slate-300">
                  Platform Admin Email
                </Label>
                <Input
                  id="admin-email"
                  type="email"
                  placeholder="admin@platform.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="mt-1 bg-slate-950/80 border-slate-700 text-slate-100 placeholder:text-slate-600 focus-visible:ring-amber-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin-password" className="text-xs text-slate-300">
                    Master Password
                  </Label>
                </div>
                <Input
                  id="admin-password"
                  type="password"
                  placeholder="••••••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="mt-1 bg-slate-950/80 border-slate-700 text-slate-100 placeholder:text-slate-600 focus-visible:ring-amber-500"
                />
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-4 pt-2">
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold h-11 shadow-lg shadow-amber-500/20"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" /> Authenticating...
                  </>
                ) : (
                  <span className="flex items-center gap-2">
                    <Lock className="size-4" /> Secure Admin Sign In
                  </span>
                )}
              </Button>

              <div className="pt-2 border-t border-slate-800/80 w-full text-center">
                <p className="text-xs text-slate-400">
                  Are you a local Church Administrator?{" "}
                  <Link href="/login" className="text-amber-400 hover:underline font-medium">
                    Church Admin Login
                  </Link>
                </p>
              </div>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}
