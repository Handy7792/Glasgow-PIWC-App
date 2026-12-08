"use client"

import React, { useState, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { apiFetch } from "@/lib/api"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Church as ChurchIcon, ArrowLeft, Loader2, CheckCircle2, UploadCloud, X, Image as ImageIcon } from "lucide-react"

export default function RegisterChurchPage() {
  const router = useRouter()
  const { login } = useAuth()
  const [loading, setLoading] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid image file (PNG, JPG, SVG)")
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file size must be less than 5MB")
      return
    }

    // Show instant local preview
    const localUrl = URL.createObjectURL(file)
    setLogoPreview(localUrl)

    try {
      setUploadingLogo(true)
      const uploadForm = new FormData()
      uploadForm.append("file", file)
      uploadForm.append("type", "image")

      const res = await apiFetch("/media/upload-public", {
        method: "POST",
        body: uploadForm,
      })

      if (res.success && res.data?.url) {
        setFormData((prev) => ({ ...prev, logo_url: res.data.url }))
        toast.success("Church logo uploaded successfully!")
      } else {
        throw new Error(res.message || "Failed to upload logo")
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to upload logo. Please try another image.")
      setLogoPreview(null)
      setFormData((prev) => ({ ...prev, logo_url: "" }))
    } finally {
      setUploadingLogo(false)
    }
  }

  const removeLogo = () => {
    setLogoPreview(null)
    setFormData((prev) => ({ ...prev, logo_url: "" }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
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
        toast.success("Church registered! You can set it up now. It will show in the app once the platform team approves it.", { duration: 8000 })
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

                {/* Logo Upload Section */}
                <div>
                  <Label>Church Logo (Image Upload)</Label>
                  <p className="text-xs text-muted-foreground mb-2">
                    Upload your church emblem or logo (PNG, JPG, SVG). It will display inside the mobile app and dashboard.
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />

                  {logoPreview || formData.logo_url ? (
                    <div className="flex items-center gap-4 p-3 bg-slate-100 rounded-xl border border-slate-200">
                      <div className="size-16 rounded-xl bg-white p-1 border shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                        <img
                          src={logoPreview || formData.logo_url}
                          alt="Church Logo Preview"
                          className="size-full object-contain"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {uploadingLogo ? "Uploading logo to server..." : "Logo Ready"}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {uploadingLogo ? "Please wait a moment" : "This logo will be displayed in the app for your congregation."}
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={removeLogo}
                        disabled={uploadingLogo}
                        className="text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  ) : (
                    <div
                      onClick={() => !uploadingLogo && fileInputRef.current?.click()}
                      className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-5 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-blue-50/30 flex flex-col items-center justify-center gap-2"
                    >
                      <div className="size-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                        {uploadingLogo ? (
                          <Loader2 className="size-5 animate-spin" />
                        ) : (
                          <UploadCloud className="size-5" />
                        )}
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-blue-600 hover:underline">
                          Click to upload church logo
                        </span>
                        <p className="text-xs text-slate-500 mt-0.5">PNG, JPG, WEBP, or SVG (Max 5MB)</p>
                      </div>
                    </div>
                  )}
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
