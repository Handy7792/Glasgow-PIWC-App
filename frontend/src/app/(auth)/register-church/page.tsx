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
import { Church as ChurchIcon, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react"

export default function RegisterChurchPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    churchName: "",
    city: "",
    country: "",
    address: "",
    logo_url: "",
    adminName: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
  })

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.churchName.trim()) {
      toast.error("Please enter your church name")
      return
    }
    if (!formData.adminName.trim()) {
      toast.error("Please enter administrator name")
      return
    }
    if (!formData.email.trim()) {
      toast.error("Please enter a valid email address")
      return
    }
    if (formData.password.length < 8) {
      toast.error("Password must be at least 8 characters")
      return
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error("Passwords do not match")
      return
    }

    try {
      setLoading(true)
      const res = await apiFetch("/churches/register", {
        method: "POST",
        body: JSON.stringify({
          churchName: formData.churchName,
          city: formData.city,
          country: formData.country,
          address: formData.address,
          logo_url: formData.logo_url,
          adminName: formData.adminName,
          email: formData.email,
          password: formData.password,
          phone: formData.phone,
        }),
      })

      if (res.success && res.data) {
        toast.success("Church registered successfully! Welcome aboard.")
        // Auto-login to dashboard
        login(res.data.accessToken, res.data.refreshToken, res.data.user)
      } else {
        toast.error(res.message || "Failed to register church")
      }
    } catch (error: any) {
      toast.error(error.message || "An unexpected error occurred during registration")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="flex justify-center mb-2">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-blue-600 transition-colors">
            <ArrowLeft className="size-4" /> Back to Home
          </Link>
        </div>
        <div className="flex items-center justify-center gap-3">
          <div className="size-11 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-md">
            <ChurchIcon className="size-6" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Register Your Church
          </h2>
        </div>
        <p className="mt-2 text-center text-sm text-slate-600">
          Create your church profile and admin account to get your church on the app.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg">Church & Administrator Setup</CardTitle>
            <CardDescription>
              Enter details about your local assembly and your initial admin account.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-6">
              {/* Church Section */}
              <div className="space-y-4">
                <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                  1. Church Information
                </div>

                <div>
                  <Label htmlFor="churchName">Church Name *</Label>
                  <Input
                    id="churchName"
                    name="churchName"
                    value={formData.churchName}
                    onChange={handleChange}
                    placeholder="e.g. Grace Fellowship Church"
                    required
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="city">City</Label>
                    <Input
                      id="city"
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Edinburgh"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="country">Country</Label>
                    <Input
                      id="country"
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      placeholder="e.g. United Kingdom"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="address">Physical Address</Label>
                  <Input
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="e.g. 10 High Street, Postcode"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="logo_url">Church Logo Image URL (Optional)</Label>
                  <Input
                    id="logo_url"
                    name="logo_url"
                    type="url"
                    value={formData.logo_url}
                    onChange={handleChange}
                    placeholder="https://.../logo.png"
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Admin Section */}
              <div className="space-y-4 pt-4 border-t border-slate-200">
                <div className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                  2. Church Administrator Account
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="adminName">Admin Full Name *</Label>
                    <Input
                      id="adminName"
                      name="adminName"
                      value={formData.adminName}
                      onChange={handleChange}
                      placeholder="Pastor / Leader Name"
                      required
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+44 7123 456789"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Login Email *</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="admin@yourchurch.org"
                    required
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="At least 8 characters"
                      required
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirmPassword">Confirm Password *</Label>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter password"
                      required
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-3 border-t border-slate-100 pt-6">
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold h-11"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" /> Creating Your Church Account...
                  </>
                ) : (
                  "Complete Registration & Open Dashboard"
                )}
              </Button>

              <p className="text-center text-xs text-slate-500">
                Already registered?{" "}
                <Link href="/login" className="text-blue-600 font-medium hover:underline">
                  Sign in here
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  )
}
