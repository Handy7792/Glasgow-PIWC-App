import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Link from "next/link"
import { useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"
import { superAdminSiteUrl } from "@/lib/portal-urls"
import { toast } from "sonner"
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const { login } = useAuth()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const loginRes = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      })

      const token = loginRes.data.accessToken
      const refreshToken = loginRes.data.refreshToken

      // Fetch user profile using token
      const profileRes = await apiFetch("/user/profile", {
        headers: { Authorization: `Bearer ${token}` },
      })

      const user = profileRes.data.user || profileRes.data

      // Only church admins sign in here; the super admin has its own site.
      if (user.role === "SUPER_ADMIN") {
        throw new Error(
          `This is the super admin account. Please sign in at ${superAdminSiteUrl(window.location.host)}`
        )
      }

      login(token, refreshToken, user, "/church/dashboard", "church")
      toast.success("Welcome back!")
    } catch (err: any) {
      const message = err?.message || "Failed to sign in"
      setError(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-6", className)} {...props}>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-500">
          Sign in to manage your church&apos;s sermons, events, giving and members.
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span className="leading-snug">{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email" className="text-sm font-medium text-slate-700">
          Email address
        </Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@church.org"
            required
            className="h-12 rounded-xl border-slate-200 bg-white pl-10 text-base shadow-sm focus-visible:border-[#1e3a8a] focus-visible:ring-[#1e3a8a]/20 md:text-sm"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password" className="text-sm font-medium text-slate-700">
            Password
          </Label>
          <Link
            href="/forgot-password"
            className="text-xs font-medium text-[#1e3a8a] underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
            className="h-12 rounded-xl border-slate-200 bg-white pl-10 pr-12 text-base shadow-sm focus-visible:border-[#1e3a8a] focus-visible:ring-[#1e3a8a]/20 md:text-sm"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        disabled={isLoading}
        className="group h-12 w-full rounded-xl bg-[#1e3a8a] text-base font-semibold text-white shadow-lg shadow-[#1e3a8a]/25 hover:bg-[#1a327a]"
      >
        {isLoading ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Signing in...
          </>
        ) : (
          <>
            Sign in
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </>
        )}
      </Button>

      <p className="border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
        Want to add your church to the app?{" "}
        <Link href="/register-church" className="font-semibold text-[#1e3a8a] underline-offset-4 hover:underline">
          Register your church
        </Link>
      </p>
    </form>
  )
}
