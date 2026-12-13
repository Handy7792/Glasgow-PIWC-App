// Matches the backend check: Google Maps share or place links only.
export function isGoogleMapsLink(value: string): boolean {
  try {
    const url = new URL(value.trim())
    if (url.protocol !== "https:") return false
    const host = url.hostname.toLowerCase()
    const path = url.pathname.toLowerCase()
    if (host === "maps.app.goo.gl") return true
    if (host === "goo.gl") return path.startsWith("/maps")
    if (/^maps\.google\.[a-z.]+$/.test(host)) return true
    if (/^(www\.)?google\.[a-z.]+$/.test(host)) return path.startsWith("/maps")
    return false
  } catch {
    return false
  }
}

export const MAPS_LINK_ERROR =
  "Please paste a Google Maps link (in Google Maps, tap Share and copy the link)."
