# Dedicated Super Admin & Church Admin Separation Architecture Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Provide 100% strict architectural, visual, session, and route separation between the **Platform Super Admin Panel** (`/admin/*`) and the **Local Church Admin Panel** (`/dashboard` and church operations), allowing both portals to run concurrently in the same browser without token collision.

**Architecture:** Dual-session storage strategy separating cookies (`super_token` vs `church_token`), portal-aware route middleware in Next.js, role-based client-side redirects, and isolated sidebar/header views tailored to each portal's functional scope.

**Tech Stack:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS, js-cookie, Express.js, MongoDB, JWT auth.

---

## 1. Verified Credentials & Roles

| Role | Email | Password | Allowed Entry Portal | Primary Destination |
| :--- | :--- | :--- | :--- | :--- |
| **Platform Super Admin** | `superadmin@platform.com` | `piwcstoneyburn` | `http://10.10.26.177:3000/admin/login` | `http://10.10.26.177:3000/admin` |
| **Local Church Admin** | `piwcstoneyburn@gmail.com` | `piwcstoneyburn` | `http://10.10.26.177:3000/login` | `http://10.10.26.177:3000/dashboard` |

---

## 2. Route Allocation & Panel Boundaries

```mermaid
graph TD
    subgraph SuperAdminPortal["Platform Super Admin Panel (Scope: Platform Governance)"]
        SALogin["/admin/login"] --> SAAuth{"Verify role == SUPER_ADMIN"}
        SAAuth -->|Valid| SADash["/admin (Platform Overview & Admin CRUD)"]
        SADash --> SAChurches["/churches (All Registered Assemblies)"]
        SADash --> SAUsers["/users (Global Platform Users)"]
        SADash --> SAMedia["/media (Global Media Library)"]
        SADash --> SANotif["/notifications (Platform Push Broadcast)"]
        SADash --> SALegal["/legal (Privacy & Terms Governance)"]
        SADash --> SAFeedback["/feedback (User Reports & Inquiries)"]
        SADash --> SAApiKeys["/api-keys (Platform Webhooks & Keys)"]
    end

    subgraph ChurchAdminPortal["Church Administrator Panel (Scope: Local Church Operations)"]
        CALogin["/login"] --> CAAuth{"Verify role in [CHURCH_ADMIN, ADMIN]"}
        CAAuth -->|Valid| CADash["/dashboard (Local Assembly Metrics)"]
        CADash --> CASermons["/sermons (Sermon Media & Categories)"]
        CADash --> CAGiving["/giving (Funds, Bank Accounts, Logs)"]
        CADash --> CAPrayer["/prayer (Prayer Moderation)"]
        CADash --> CACommunity["/community (Fellowship Groups)"]
        CADash --> CAEvents["/events (Calendar & RSVPs)"]
        CADash --> CADevotionals["/devotionals (Daily Articles)"]
        CADash --> CABible["/bible (Bible Reading Engine)"]
        CADash --> CAWatchLive["/watch-live (YouTube Live Config)"]
        CADash --> CAHistory["/history (Church Milestones)"]
        CADash --> CAContact["/contact-mission (Contact & Mission)"]
        CADash --> CASunday["/sunday-service (Service Times)"]
        CADash --> CAKeys["/api-keys (Church Integration Keys)"]
    end

    subgraph BoundaryGuards["Strict Zero-Trust Boundary Guards"]
        CALogin -.-x|Reject SUPER_ADMIN| SALogin
        SALogin -.-x|Reject CHURCH_ADMIN| CALogin
        CALoginUser[Church Admin Session] -.-x|Blocked from| SADash
    end
```

---

## 3. Session & Storage Isolation (Dual-Session Pattern)

Both portals can be open simultaneously in separate tabs of the same browser:

| Mechanism | Church Admin Session | Super Admin Session |
| :--- | :--- | :--- |
| **Access Token** | Cookie `church_token` (mirrored to `token`) | Cookie `super_token` |
| **Refresh Token** | Cookie `church_refreshToken` | Cookie `super_refreshToken` |
| **Active Church Context** | Cookie `church_active_church_id` | Cookie `super_active_church_id` |
| **Tab Isolation** | `sessionStorage.setItem("portal_mode", "church")` | `sessionStorage.setItem("portal_mode", "super")` |
| **Logout Redirection** | Clears only church cookies $\rightarrow$ redirects to `/login` | Clears only super cookies $\rightarrow$ redirects to `/admin/login` |

---

## 4. Phased Implementation Plan

### Task 1: Audit & Harden Portal Login Forms
**Files:**
- `frontend/src/app/admin/login/page.tsx`
- `frontend/src/components/login-form.tsx`

**Objectives:**
- Confirm `superadmin@platform.com` / `piwcstoneyburn` is cleanly authenticated on `/admin/login` and routed to `/admin`.
- Confirm `piwcstoneyburn@gmail.com` / `piwcstoneyburn` is cleanly authenticated on `/login` and routed to `/dashboard`.
- Prevent role cross-contamination:
  - If a Super Admin tries to log in on `/login`, reject with error: `"Super Administrator account detected! Please sign in through the Platform Super Admin Portal at /admin/login."`
  - If a Church Admin tries to log in on `/admin/login`, reject with error: `"Access Restricted: This portal is strictly for Platform Super Administrators. Church administrators must sign in through the Church Admin Portal."`

---

### Task 2: Strict Route Guarding & Middleware Redirection
**Files:**
- `frontend/src/middleware.ts`

**Objectives:**
- Super Admin routes (`/admin/*`, `/churches/*`, `/users/*`, `/media/*`, `/feedback/*`, `/legal/*`, `/notifications/*`):
  - If `super_token` is missing: redirect to `/admin/login`.
- Church Admin routes (`/dashboard/*`, `/sermons/*`, `/giving/*`, `/prayer/*`, `/community/*`, `/events/*`, `/devotionals/*`, `/bible/*`, `/watch-live/*`, `/history/*`, `/contact-mission/*`, `/sunday-service/*`):
  - If neither `church_token` nor `super_token` is present: redirect to `/login`.
- If user is on `/admin/login` and has `super_token`: redirect directly to `/admin`.
- If user is on `/login` and has `church_token`: redirect directly to `/dashboard`.

---

### Task 3: Visual & Layout Segregation
**Files:**
- `frontend/src/components/app-sidebar.tsx`
- `frontend/src/components/site-header.tsx`
- `frontend/src/lib/auth-context.tsx`

**Objectives:**
- In **Super Admin Panel** (`/admin` and super routes):
  - Header: Gold shield icon, `Platform Administration`, badge `SUPER ADMIN PANEL`.
  - Navigation menu: ONLY the 8 platform governance items (Platform Administration, All Churches, All API Keys, Platform Users, Media Library, Legal Documents, Notifications, Feedback & Reports).
  - Footer user card: `Platform Super Admin` (`superadmin@platform.com`).
  - Logout: calls `logout()` $\rightarrow$ removes only `super_*` cookies $\rightarrow$ redirects to `/admin/login`.
- In **Church Admin Panel** (`/dashboard` and church operational routes):
  - Header: Church Logo, `PIWC Stoneyburn`, badge `CHURCH ADMIN PANEL`.
  - Navigation menu: ONLY the 13 church operational items (Dashboard, Sermons, Gives, Prayer, Community, Event, Devotionals, Bible, Watch Live, History and core Values, Contact & Mission, API & Keys, Sunday Service Time).
  - Footer user card: `PIWC Stoneyburn Admin` (`piwcstoneyburn@gmail.com`).
  - Logout: calls `logout()` $\rightarrow$ removes only `church_*` cookies $\rightarrow$ redirects to `/login`.

---

### Task 4: Church Impersonation / Inspection Mode for Super Admin
**Files:**
- `frontend/src/app/(admin)/churches/page.tsx`
- `frontend/src/components/app-sidebar.tsx`

**Objectives:**
- When Super Admin is on `/churches` and clicks **"Manage / Inspect Church"** for PIWC Stoneyburn or any registered church:
  - Sets `super_active_church_id` in cookies.
  - Temporarily displays that church's operational pages with a prominent amber banner: `"Managing Church: PIWC Stoneyburn"`.
  - Provides a single-click **"Back to Platform Admin"** button that clears `super_active_church_id` and returns immediately to `/churches` or `/admin`.

---

### Task 5: End-to-End Simultaneous Browser Verification
**Verification Steps:**
1. Open Browser Tab 1: `http://10.10.26.177:3000/admin/login` $\rightarrow$ Log in with `superadmin@platform.com` / `piwcstoneyburn` $\rightarrow$ lands on `/admin`.
2. Open Browser Tab 2: `http://10.10.26.177:3000/login` $\rightarrow$ Log in with `piwcstoneyburn@gmail.com` / `piwcstoneyburn` $\rightarrow$ lands on `/dashboard`.
3. In Tab 1 (`/admin`): Refresh page $\rightarrow$ verifies Super Admin remains logged in and views platform stats.
4. In Tab 2 (`/dashboard`): Refresh page $\rightarrow$ verifies Church Admin remains logged in and views PIWC Stoneyburn stats.
5. In Tab 1 (`/admin`): Click **Log out** $\rightarrow$ verifies redirects to `/admin/login`.
6. In Tab 2 (`/dashboard`): Refresh page $\rightarrow$ verifies Church Admin is **still logged in** and unharmed.
7. In Tab 2 (`/dashboard`): Click **Log out** $\rightarrow$ verifies redirects to `/login`.
