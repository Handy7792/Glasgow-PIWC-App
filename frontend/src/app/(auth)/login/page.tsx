"use client"

import Link from "next/link"
import { LoginForm } from "@/components/login-form"
import { Church, ShieldCheck } from "lucide-react"

export default function LoginPage() {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col gap-4 p-6 md:p-10">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-medium">
            <div className="size-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-bold text-base shadow-sm">
              <Church className="size-4" />
            </div>
            <span className="font-bold tracking-tight text-lg">Church Platform</span>
          </Link>
          <Link
            href="/admin/login"
            className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors"
          >
            <ShieldCheck className="size-3.5" />
            Super Admin Portal
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">
            <LoginForm />
          </div>
        </div>
      </div>
      <div className="relative hidden bg-muted lg:block">
        <img
          src="/church_auth_bg.png"
          alt="Church Auth Background"
          className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.4]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex flex-col justify-end p-12 text-white">
          <div className="max-w-md">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-primary/80 backdrop-blur-sm text-primary-foreground mb-3">
              Church Administration
            </span>
            <h2 className="text-2xl font-bold mb-2">Empowering Your Church Ministry</h2>
            <p className="text-sm text-slate-200">
              Manage sermons, events, giving, live streams, and member engagement seamlessly in one dedicated portal.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
