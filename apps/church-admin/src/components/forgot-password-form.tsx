"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { apiFetch } from "@/lib/api"
import { toast } from "sonner"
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

/**
 * Forgot password: the server emails a 4-digit code; entering it gives a
 * one-time token that the reset page uses to set the new password.
 */
export function ForgotPasswordForm({
  className,
  ...props
}: React.ComponentProps<"form">) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [code, setCode] = useState("")
  const [step, setStep] = useState<"email" | "code">("email")
  const [isLoading, setIsLoading] = useState(false)

  const sendCode = async () => {
    setIsLoading(true)
    try {
      await apiFetch("/auth/forget-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
      })
      toast.success("We've emailed you a 4-digit code")
      setCode("")
      setStep("code")
    } catch (error: any) {
      toast.error(error.message || "Failed to send the code")
    } finally {
      setIsLoading(false)
    }
  }

  const verifyCode = async () => {
    if (!/^\d{4}$/.test(code.trim())) {
      toast.error("Enter the 4-digit code from the email")
      return
    }
    setIsLoading(true)
    try {
      const res = await apiFetch("/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), oneTimeCode: Number(code.trim()) }),
      })
      const token = typeof res?.data === "string" ? res.data : ""
      if (!token) {
        toast.error("Could not verify the code. Please request a new one.")
        return
      }
      router.push(`/reset-password?token=${encodeURIComponent(token)}`)
    } catch (error: any) {
      toast.error(error.message || "Wrong or expired code")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (step === "email") sendCode()
    else verifyCode()
  }

  return (
    <form onSubmit={handleSubmit} className={cn("flex flex-col gap-6", className)} {...props}>
      <FieldGroup>
        <div className="flex flex-col items-center gap-1 text-center">
          <h1 className="text-2xl font-bold">{step === "email" ? "Forgot password" : "Check your email"}</h1>
          <p className="text-sm text-balance text-muted-foreground">
            {step === "email"
              ? "Enter your email and we'll send you a code to reset your password"
              : `Enter the 4-digit code we sent to ${email}. It works for 10 minutes. Check your spam folder if you can't find it.`}
          </p>
        </div>
        {step === "email" ? (
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              placeholder="m@example.com"
              required
              className="bg-background"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
            />
          </Field>
        ) : (
          <Field>
            <FieldLabel htmlFor="code">Code</FieldLabel>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              placeholder="1234"
              required
              className="bg-background text-center text-lg tracking-[0.5em]"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              disabled={isLoading}
              autoFocus
            />
          </Field>
        )}
        <Field>
          <Button type="submit" disabled={isLoading}>
            {step === "email"
              ? isLoading ? "Sending..." : "Send code"
              : isLoading ? "Checking..." : "Continue"}
          </Button>
        </Field>
        <Field>
          <FieldDescription className="text-center">
            {step === "code" ? (
              <>
                Didn&apos;t get it?{" "}
                <button type="button" className="underline underline-offset-4" onClick={sendCode} disabled={isLoading}>
                  Send a new code
                </button>
                {" · "}
                <button type="button" className="underline underline-offset-4" onClick={() => setStep("email")} disabled={isLoading}>
                  Change email
                </button>
              </>
            ) : (
              <>
                Remember your password?{" "}
                <Link href="/login" className="underline underline-offset-4">
                  Log in
                </Link>
              </>
            )}
          </FieldDescription>
        </Field>
      </FieldGroup>
    </form>
  )
}
