# Turborepo Monorepo Migration Plan (Production Safety Hardened)

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Safely transform the church platform repository into an enterprise-grade **Turborepo monorepo** with dedicated applications (`apps/super-admin`, `apps/church-admin`, `apps/backend`, `apps/flutter`) and shared packages (`packages/config`, `packages/ui`, `packages/types`), ensuring 100% zero data loss, zero broken endpoints, and complete rollback capability.

**Architecture:** Turborepo 2.x workspace model using npm workspaces (`apps/*`, `packages/*`). Applications (`super-admin` on port 3001, `church-admin` on port 3000, `backend` on port 5000, and Flutter mobile) run independently or concurrently with unified CLI orchestration and caching.

**Tech Stack:** Turborepo 2.x, npm workspaces, Next.js 16 (Turbopack, React 19), Express.js (Node.js, TypeScript), MongoDB Atlas, Flutter 3.x (Dart), Tailwind CSS v4, shadcn/ui.

---

## 1. Safety Audit & Risk Mitigation Matrix

| Potential Risk | Root Cause | Preventive Safety Architecture | Verification Gate |
| :--- | :--- | :--- | :--- |
| **Data Loss / Uncommitted Work** | Moving files while working tree has uncommitted edits | Create a dedicated branch `feature/turborepo-monorepo` and commit current verified state first | `git status` returns clean working tree before starting moves |
| **Broken Image Uploads** | Relocating `backend/uploads/` causes 404 on local uploaded media | Keep `apps/backend/uploads/` intact and ensure `process.cwd()` points to `apps/backend` | Verify static file route `GET /image/...` returns 200 |
| **CORS Blockage on Port 3001** | `super-admin` runs on port 3001 which is not in `CORS_ORIGIN` | Update `.env` and `backend/src/app.ts` to explicitly allow port 3001 (`localhost:3001` and `10.10.26.177:3001`) | Test browser preflight OPTIONS and login from port 3001 |
| **Port Conflict during Dev** | Both Next.js apps defaulting to port 3000 | Hardcode distinct ports in `package.json`: `church-admin` (`-p 3000 -H 0.0.0.0`) and `super-admin` (`-p 3001 -H 0.0.0.0`) | Verify both ports respond simultaneously |
| **Flutter Build / Gradle Stale Paths** | Android/iOS projects cache old relative paths to `c:/.../church-app/app` | Run `flutter clean` & `flutter pub get` immediately after moving to `apps/flutter` | Run `flutter analyze` and verify zero errors |
| **Missing Secrets / Broken DB Link** | `apps/backend` fails to locate root `.env` | Update `src/config/index.ts` to check both `apps/backend/.env` and root `../../.env` | Backend connects to MongoDB Atlas on boot with `200 OK` |
| **Broken Shared Imports** | Early aggressive component extraction breaks frontend imports | Incremental migration: create self-contained apps first, verify compilation, then factor shared libraries into `packages/` | `npx tsc --noEmit` succeeds in each app independently |

---

## 2. Directory Layout & Workspace Target

```text
church-app/                              # Monorepo Root
├── .github/                             # CI/CD workflows and automated pipelines
│   └── workflows/
├── .turbo/                              # Turborepo local cache directory (gitignored)
│
├── apps/                                # Deployable applications
│   ├── super-admin/                     # Next.js 16 Web Dashboard (Port 3001)
│   │   ├── public/                      # Static assets
│   │   ├── src/
│   │   │   ├── app/                     # Platform Governance Routes (/churches, /users, /media, etc.)
│   │   │   ├── components/              # App-specific UI & layout components
│   │   │   └── lib/                     # Auth context, API client, helpers
│   │   ├── package.json                 # Name: @church/super-admin (scripts: dev -p 3001, build, lint)
│   │   ├── tsconfig.json                # Extends @church/config/tsconfig/nextjs.json
│   │   ├── next.config.ts               # Next.js configuration
│   │   └── tailwind.config.ts           # Tailwind CSS configuration
│   │
│   ├── church-admin/                    # Next.js 16 Web Dashboard (Port 3000)
│   │   ├── public/                      # Static assets
│   │   ├── src/
│   │   │   ├── app/                     # Local Church Routes (/dashboard, /sermons, /events, /giving, etc.)
│   │   │   ├── components/              # Church dashboard layout & components
│   │   │   └── lib/                     # Church auth context, API client, helpers
│   │   ├── package.json                 # Name: @church/church-admin (scripts: dev -p 3000, build, lint)
│   │   ├── tsconfig.json                # Extends @church/config/tsconfig/nextjs.json
│   │   ├── next.config.ts               # Next.js configuration
│   │   └── tailwind.config.ts           # Tailwind CSS configuration
│   │
│   ├── backend/                         # Node.js + Express + TypeScript REST API (Port 5000)
│   │   ├── certs/                       # SSL/APNs credentials
│   │   ├── uploads/                     # Local file uploads
│   │   ├── src/                         # Controllers, services, models, middlewares
│   │   ├── package.json                 # Name: @church/backend
│   │   ├── tsconfig.json                # Extends @church/config/tsconfig/node.json
│   │   └── jest.config.ts               # Jest test suite configuration
│   │
│   └── flutter/                         # Flutter Cross-Platform Mobile Application
│       ├── android/                     # Native Android project configuration
│       ├── ios/                         # Native iOS project configuration
│       ├── assets/                      # App icons, vectors, images
│       ├── lib/                         # Flutter Dart source code (core, data, modules, routes)
│       ├── test/                        # Flutter widget and unit tests
│       ├── pubspec.yaml                 # Flutter dependencies & assets
│       ├── analysis_options.yaml        # Flutter linter configuration
│       └── package.json                 # Name: @church/flutter (Turbo wrapper scripts)
│
├── packages/                            # Shared internal packages
│   ├── config/                          # Shared configurations (@church/config)
│   │   ├── tsconfig/
│   │   │   ├── base.json                # Base TypeScript configuration
│   │   │   ├── nextjs.json              # Next.js TypeScript preset
│   │   │   └── node.json                # Node/Express TypeScript preset
│   │   └── package.json                 # Package definition
│   │
│   ├── ui/                              # Shared design system & shadcn components (@church/ui)
│   │   ├── src/                         # Buttons, dialogs, cards, tables, inputs, badges, skeletons
│   │   ├── package.json                 # Package definition
│   │   └── tsconfig.json
│   │
│   └── types/                           # Shared domain models & API contracts (@church/types)
│       ├── src/                         # Church, User, Sermon, Event, Giving, Media, ApiResponse
│       ├── package.json                 # Package definition
│       └── tsconfig.json
│
├── .env                                 # Monorepo root environment variables
├── .env.example                         # Example environment variables
├── .gitignore                           # Git ignore rules for root, apps, and packages
├── package.json                         # Root workspace manifest & Turborepo orchestration scripts
└── turbo.json                           # Turborepo task pipeline & caching configuration
```

---

## 3. Phased Step-by-Step Execution Plan

### Step 0: Pre-Migration Safety Check & Commit
1. Check git status to ensure all recent changes are recorded.
2. Create dedicated feature branch:
   ```bash
   git checkout -b feature/turborepo-monorepo
   ```
3. Commit working tree:
   ```bash
   git add .
   git commit -m "chore: save clean working state before turborepo migration"
   ```
4. **Safety Checkpoint**: Run `git branch` & `git status` &rarr; verified clean on `feature/turborepo-monorepo`.

---

### Step 1: Workspace & Turborepo Infrastructure Setup
1. **Create Root `turbo.json`**:
   - Define task pipeline for `build`, `dev`, `lint`, `test`, `clean`.
   - Specify output directories (`.next/**`, `dist/**`, `build/**`) for build caching.
   - Configure persistent dev tasks.
2. **Update Root `package.json`**:
   - Configure npm workspaces:
     ```json
     {
       "name": "church-app-monorepo",
       "version": "1.0.0",
       "private": true,
       "workspaces": [
         "apps/*",
         "packages/*"
       ],
       "scripts": {
         "dev": "turbo run dev",
         "build": "turbo run build",
         "lint": "turbo run lint",
         "test": "turbo run test",
         "clean": "turbo run clean",
         "backend": "turbo run dev --filter=@church/backend",
         "church-admin": "turbo run dev --filter=@church/church-admin",
         "super-admin": "turbo run dev --filter=@church/super-admin",
         "flutter": "turbo run dev --filter=@church/flutter"
       },
       "devDependencies": {
         "turbo": "^2.3.0"
       }
     }
     ```
3. **Scaffold Shared Packages in `packages/`**:
   - `packages/config/`:
     - `packages/config/package.json` (name: `@church/config`)
     - `packages/config/tsconfig/base.json`
     - `packages/config/tsconfig/nextjs.json`
     - `packages/config/tsconfig/node.json`
   - `packages/types/`:
     - `packages/types/package.json` (name: `@church/types`)
     - `packages/types/src/index.ts` (exporting shared domain types)
   - `packages/ui/`:
     - `packages/ui/package.json` (name: `@church/ui`)
     - `packages/ui/src/index.ts`
4. **Safety Checkpoint**: Run `npm install` from root to register workspaces without errors.

---

### Step 2: Backend Relocation (`backend/` $\rightarrow$ `apps/backend/`)
1. Create `apps/` directory if not present.
2. Move `backend/` to `apps/backend/` using `git mv backend apps/backend`.
3. In `apps/backend/package.json`:
   - Set `"name": "@church/backend"`.
   - Add `"@church/config": "*"` and `"@church/types": "*"` to dependencies.
4. In `apps/backend/src/config/index.ts`:
   - Ensure environment variables load from `apps/backend/.env` or root `../../.env`.
   - Verify `uploads` directory path resolves correctly.
5. In root `.env` and `apps/backend/.env`:
   - Update `CORS_ORIGIN`:
     ```env
     CORS_ORIGIN=http://localhost:3000,http://10.10.26.177:3000,http://localhost:3001,http://10.10.26.177:3001,*
     ```
6. **Safety Checkpoint**:
   - Run: `npm run dev --prefix apps/backend`
   - Verify: `http://localhost:5000` starts, connects to MongoDB Atlas, and responds `200 OK`.

---

### Step 3: Flutter Mobile Relocation (`app/` $\rightarrow$ `apps/flutter/`)
1. Move `app/` to `apps/flutter/` using `git mv app apps/flutter`.
2. Create `apps/flutter/package.json`:
   ```json
   {
     "name": "@church/flutter",
     "version": "1.0.0",
     "private": true,
     "scripts": {
       "dev": "flutter run",
       "build": "flutter build apk --release",
       "build:ios": "flutter build ipa --release",
       "lint": "flutter analyze",
       "test": "flutter test",
       "clean": "flutter clean"
     }
   }
   ```
3. Run `flutter clean && flutter pub get` inside `apps/flutter`.
4. **Safety Checkpoint**:
   - Run: `flutter analyze` inside `apps/flutter` &rarr; zero issues.
   - Run: `adb devices` &rarr; verify port forwarding `adb reverse tcp:5000 tcp:5000` is active.

---

### Step 4: Split Frontend into `apps/church-admin` & `apps/super-admin`

#### 4.1 Create `apps/church-admin` (Port 3000)
1. Initialize `apps/church-admin/` with core Next.js configuration copied from `frontend`.
2. In `apps/church-admin/package.json`:
   - `"name": "@church/church-admin"`
   - `"scripts": { "dev": "next dev -p 3000 -H 0.0.0.0", "build": "next build", "start": "next start -p 3000 -H 0.0.0.0", "lint": "next lint" }`
3. Structure App Router:
   - Root `/` &rarr; Redirects to `/dashboard` (or login if unauthenticated).
   - `/login` &rarr; Church Admin Login page.
   - Core Church Routes:
     - `/dashboard`
     - `/sermons`
     - `/events`
     - `/giving`
     - `/prayer`
     - `/devotionals`
     - `/bible`
     - `/community`
     - `/watch-live`
     - `/history`
     - `/contact-mission`
     - `/sunday-service`
     - `/api-keys`
     - `/register-church`
     - `/delete-account`
     - `/share`
4. Dedicated Navigation Sidebar:
   - Update `app-sidebar.tsx` so only Church Admin links are rendered.
5. **Safety Checkpoint**:
   - Run: `npm run dev --prefix apps/church-admin`
   - Verify: `http://localhost:3000` loads Church Admin dashboard, auth functions, and routes work.

#### 4.2 Create `apps/super-admin` (Port 3001)
1. Initialize `apps/super-admin/` with Next.js configuration.
2. In `apps/super-admin/package.json`:
   - `"name": "@church/super-admin"`
   - `"scripts": { "dev": "next dev -p 3001 -H 0.0.0.0", "build": "next build", "start": "next start -p 3001 -H 0.0.0.0", "lint": "next lint" }`
3. Structure App Router:
   - Root `/` &rarr; Platform Overview Dashboard.
   - `/login` &rarr; Platform Super Admin Login.
   - Platform Routes:
     - `/churches` & `/churches/[id]` (Multi-church directory & governance)
     - `/users` (Global user management: App users, Church Admins, Super Admins)
     - `/media` (Global media library with pagination & lazy loader)
     - `/notifications` (Broadcast push notifications)
     - `/feedback` (Platform feedback)
     - `/legal` (Privacy & terms)
     - `/api-keys` (Platform API keys)
4. Dedicated Navigation Sidebar:
   - Update `app-sidebar.tsx` to strictly render Platform Super Admin navigation.
5. **Safety Checkpoint**:
   - Run: `npm run dev --prefix apps/super-admin`
   - Verify: `http://localhost:3001` loads Super Admin dashboard and login works.

#### 4.3 Clean Up Legacy `frontend/`
- Once both `apps/church-admin` and `apps/super-admin` pass all compilation and runtime checks, remove the legacy `frontend/` folder.

---

### Step 5: Shared Libraries Integration (`packages/ui` & `packages/types`)
1. Populate `packages/ui` with shared shadcn/ui components (`button`, `card`, `dialog`, `skeleton`, `table`, `tabs`, `badge`, `input`, `avatar`, `dropdown-menu`, etc.) and `cn()` utility.
2. Populate `packages/types` with TypeScript models (`IChurch`, `IUser`, `ISermon`, `IEvent`, `IGiving`, `IMedia`, `ApiResponse`).
3. Add workspace dependencies to `apps/church-admin` and `apps/super-admin`:
   ```json
   "dependencies": {
     "@church/ui": "*",
     "@church/types": "*"
   }
   ```
4. **Safety Checkpoint**: Run `turbo run build` across all packages to verify clean TypeScript compilation.

---

### Step 6: Full Monorepo End-to-End Validation
1. **Parallel Dev Execution**:
   - Execute: `npx turbo run dev`
   - Verify all 3 servers boot in parallel:
     - `apps/backend` on `http://0.0.0.0:5000`
     - `apps/church-admin` on `http://0.0.0.0:3000`
     - `apps/super-admin` on `http://0.0.0.0:3001`
2. **Filtered Dev Execution**:
   - Test: `npm run backend` &rarr; starts only backend.
   - Test: `npm run church-admin` &rarr; starts only church admin.
   - Test: `npm run super-admin` &rarr; starts only super admin.
   - Test: `npm run flutter` &rarr; launches Flutter app on connected device.
3. **Build & Lint Verification**:
   - Test: `npm run lint` &rarr; zero lint/type errors across all workspaces.
   - Test: `npm run build` &rarr; verified all outputs cached in `.turbo/`.
4. **Mobile & API Connectivity**:
   - Verify Flutter app connects to `http://localhost:5000` (and `http://10.10.26.177:5000` fallback) and receives data cleanly.
