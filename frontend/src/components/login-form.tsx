import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"
import { toast } from "sonner"
import { Church, ShieldCheck, ArrowRight } from "lucide-react"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()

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

      // Fetch user profile using token
      const profileRes = await apiFetch("/user/profile", {
        headers: { Authorization: `Bearer ${token}` },
      })

      const user = profileRes.data.user || profileRes.data

      // Strict portal check: Only CHURCH_ADMIN or ADMIN allowed on the Church Portal
      if (user.role === "SUPER_ADMIN") {
        throw new Error(
          "Super Administrator account detected! Please sign in through the Platform Super Admin Portal at /admin/login."
        )
      }

      login(token, refreshToken, user)
      toast.success("Login successful!")
    } catch (error: any) {
      toast.error(error.message || "Failed to login")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-6", className)} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="size-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-1">
            <Church className="size-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Church Administrator Portal</h1>
          <p className="text-sm text-balance text-muted-foreground">
            Sign in to manage your church content, live streams, and members
          </p>
        </div>
        <Field>
          <FieldLabel htmlFor="email">Email</FieldLabel>
          <Input
            id="email"
            type="email"
            placeholder="pastor@church.org"
            required
            className="bg-background"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isLoading}
          />
        </Field>
        <Field>
          <div className="flex items-center">
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <a
              href="/forgot-password"
              className="ml-auto text-xs underline-offset-4 hover:underline text-muted-foreground hover:text-foreground"
            >
              Forgot password?
            </a>
          </div>
          <Input
            id="password"
            type="password"
            required
            className="bg-background"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
          />
        </Field>
        <Field>
          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Signing in..." : "Sign In to Church Dashboard"}
          </Button>
        </Field>

        <div className="pt-2 border-t flex flex-col gap-3 text-center text-xs text-muted-foreground">
          <p>
            Want to add your church to our app?{" "}
            <Link href="/register-church" className="font-semibold text-primary underline-offset-4 hover:underline">
              Register Your Church
            </Link>
          </p>
          <div className="p-3 bg-muted/50 rounded-lg flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
              <ShieldCheck className="size-4 text-amber-500" />
              Platform Super Admin?
            </span>
            <Link
              href="/admin/login"
              className="font-semibold text-xs text-amber-600 dark:text-amber-400 hover:underline inline-flex items-center gap-0.5"
            >
              Admin Portal <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>
      </FieldGroup>
    </form>
  )
}
