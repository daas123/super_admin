# MaintainX Super Admin Web (`web/super_admin`) — Repo Memory

> **Auto-Update & Cross-Machine Sync Rule:** Before starting work on any machine (Cloud Shell or Home), run `git pull origin main` and read `## 5. Cross-Machine Handoff` + `## 4. Changelog`. Whenever pages, components, API services, types, auth flow, deployment configs, or any code changes are pushed to `main`, update `## 4. Changelog` and `## 5. Cross-Machine Handoff` in this `GEMINI.md` in the same push so both Cloud Shell and your local machine at home stay 100% in sync.

## 1. Tech Stack & Commands
- **Framework / Tooling:** React `^18.3.1`, TypeScript `~5.7.2`, Vite `^6.1.0`, Tailwind CSS `^3.4.17`, Axios `^1.7.9`, `lucide-react`.
- **Scripts (`package.json`):**
  - `npm run dev` — Vite dev server (proxies `/api/super-admin` in dev)
  - `npm run build` — `tsc -b && vite build`
  - `npm run preview` — preview production build
- **Deployment:** Firebase Hosting via `.github/workflows/web-deploy.yml` (`firebase.json`).

## 2. API & Authentication (`src/services/api.ts`, `src/context/AuthContext.tsx`)
- **Base URL:** Always points to `VITE_API_BASE_URL` or `https://maintainx-nodejs.onrender.com/api/super-admin` (Vite dev proxy in `vite.config.ts` also targets `https://maintainx-nodejs.onrender.com`, never `localhost`).
- **Timeout:** `30000` ms in `src/services/api.ts` so Render cold starts do not hang forever.
- **Auth Storage:** `localStorage` key `maintainx_super_admin_token` & `maintainx_super_admin_user`; `401` responses clear storage and dispatch `maintainx-super-admin-unauthorized`.
- **Permissions:** `useAuth().hasPermission(...)` gates Staff actions; structural building/flat/wing mutations, delete flat/wing, and committee role / admin access changes are restricted to `user?.role === 'SUPER_ADMIN'`.

## 3. Routing & Key Modules (`src/`)
URL query-param routing (`?tab=...&societyId=...&subTab=...`) managed in `src/App.tsx`:
- **Shell:** `src/components/layout/AppShell.tsx`
- **Pages (`src/pages/`):**
  - `Login.tsx` — Super Admin email/password login (`POST /login`).
  - `Dashboard.tsx` — Platform-wide overview.
  - `BuildingsList.tsx` — Society directory.
  - `BuildingOnboarding.tsx` — Onboard new buildings/societies with flexible wings, floor-based numbering, shop floors, and per-flat rates.
  - `BuildingDetails.tsx` — Deep building workspace (`BuildingOperationsTabs.tsx`, `BuildingStructureModals.tsx`, `FinancialLedgerTab.tsx` in `src/components/building/`) covering flats, accounts, approvals, bill generation, expenses/revenue, notices/rules, and committee roles.
  - `StaffManagement.tsx` — Super Admin staff users & permissions.
  - `AuditLogs.tsx` — Platform audit trail.
- **Types:** `src/types/index.ts`.

## 4. Changelog (Recent)
- **2026-12-05:** Initialized per-project repo memory; modular building components (`BuildingOperationsTabs.tsx`, `BuildingStructureModals.tsx`, `FinancialLedgerTab.tsx`) active in `src/components/building/`.
- **2026-12-05 (Cloud & Structure Update):** Configured `api.ts` and `vite.config.ts` to always target Render cloud (`https://maintainx-nodejs.onrender.com`), persisted route/tab state in URL query params (`App.tsx`, `BuildingDetails.tsx`), added per-flat `FinancialLedgerTab.tsx`, and restricted delete flat/wing, building flat structure updates, and committee role / admin access changes to `SUPER_ADMIN` only.

## 5. Cross-Machine Handoff (Cloud Shell <-> Home Local Machine)
- **Last Session:** `2026-12-08` from **Cloud Shell** (travel setup)
- **Live Hosting:** `https://daas123.github.io/super_admin/` (auto-deployed via `.github/workflows/web-deploy.yml` on push to `main`)
- **Backend API:** `https://maintainx-nodejs.onrender.com/api/super-admin`
- **What Happened:**
  - Cloned repo in Cloud Shell and verified GitHub Pages deployment workflow + Render API config.
  - No frontend code changes were made in this session.
- **Next / Open Items:**
  - Ready for Super Admin web updates; run `npm run build` before pushing to `main`.
