# EELU Aswan Student Branch — System Architecture Discovery

**Audit Branch:** `qa/full-system-audit`  
**Discovery Date:** 2026-12-27  
**Application Type:** Unified Multi-Portal Next.js 14 App Router Monolith

---

## 1. Technology Stack
- **Frontend & SSR/API Framework**: Next.js `14.2.35` (App Router), React `18`, TypeScript `5`, Tailwind CSS `3.4.1`, `lucide-react` `1.61.0`
- **Database ORM & Storage**: Prisma `6.4.1` (`@prisma/client`), PostgreSQL (Supabase in production; SQLite-compatible schema via `scripts/switch-to-sqlite.js` for isolated local QA)
- **Authentication & Security**: Custom HS256 JWT stored in HttpOnly cookie (`branch_session`), `bcryptjs` password hashing, Edge Middleware (`src/middleware.ts`) enforcing route protection + CSRF `Origin`/`Referer` host matching, CSP + security headers in `next.config.mjs`
- **Document & QR Generation**: `qrcode` `1.5.4`, `jspdf` (300-DPI A4 landscape certificate PDF export), custom vector `MasterCertificateSvg`

## 2. Discovered Portals & Applications (5 Role-Scoped Views + Public Site)
All portals run inside one unified Next.js application sharing a single PostgreSQL/Prisma data source and JWT session layer:

| # | Portal / Application | Target Roles | Primary Routes |
|---|---|---|---|
| 1 | **Public Website** | Unauthenticated / All | `/`, `/login`, `/register`, `/verify` |
| 2 | **Student Portal** | `STUDENT` (`APPROVED`) | `/dashboard`, `/sessions`, `/tasks`, `/tasks/[taskId]`, `/attendance`, `/leaderboard`, `/certificates`, `/report`, `/announcements`, `/schedules` |
| 3 | **Instructor / Track Team Portal** | `INSTRUCTOR` (`HEAD`, `VICE_HEAD`, `CORE_TEAM`) | `/dashboard`, `/sessions`, `/tasks`, `/tasks/new`, `/tasks/[taskId]`, `/attendance`, `/attendance/[sessionId]`, `/halls`, `/leaderboard`, `/certificates` (RO), `/report`, `/announcements`, `/schedules` |
| 4 | **Executive Portal** | `CHAIR_PERSON`, `VICE_CHAIR` | All Instructor routes (branch-wide) + `/admin/students`, `/certificates` (issue/revoke for Chair), `/settings`, `/analytics` |
| 5 | **Main Admin Portal** | `ADMIN` | Full access to all portals + `/admin/students`, `/admin/teams`, `/admin/tracks`, `/admin/leadership`, `/admin/scoring` (redirects to `/dashboard`), `/certificates` (studio + signatures/seal), `/settings` (scoring + seal + supervisor footer) |

## 3. Complete Route Inventory (23 Pages + 35 API Endpoints)
- **Pages (23)**: `/`, `/login`, `/register`, `/verify`, `/dashboard`, `/sessions`, `/tasks`, `/tasks/new`, `/tasks/[taskId]`, `/attendance`, `/attendance/[sessionId]`, `/halls`, `/leaderboard`, `/certificates`, `/report`, `/announcements`, `/schedules`, `/analytics`, `/settings`, `/admin/students`, `/admin/teams`, `/admin/tracks`, `/admin/leadership`, `/admin/scoring`.
- **API Routes (35)**:
  - Auth (5): `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/register`, `/api/auth/change-password`
  - Admin (10): `/api/admin/approve-student`, `/api/admin/assign-team`, `/api/admin/instructor-evaluations`, `/api/admin/pending-students`, `/api/admin/reset-password`, `/api/admin/schedule`, `/api/admin/scoring`, `/api/admin/signatories`, `/api/admin/supervisor-info`, `/api/admin/suspend-student`
  - Core Academics (14): `/api/tracks`, `/api/sessions`, `/api/sessions/[id]`, `/api/sessions/evaluate`, `/api/tasks`, `/api/tasks/[id]`, `/api/submissions`, `/api/submissions/grade`, `/api/attendance`, `/api/attendance/check-in`, `/api/halls`, `/api/bonus`, `/api/leaderboard`, `/api/hall-of-fame`
  - Certificates, Reports & Public (6): `/api/certificates`, `/api/certificates/verify`, `/api/leadership`, `/api/announcements`, `/api/reports/track`, `/api/reports/student/[id]`, `/api/upload`

## 4. Database Schema & Shared Data Sources (15 Models + `SystemSetting` Sidecars)
- **Relational Models**: `User`, `Track`, `TrackEnrollment`, `Session`, `AttendanceRecord`, `WeeklySchedule`, `Task`, `TaskSubmission`, `BonusPoint`, `ScoreSetting`, `BranchLeader`, `Announcement`, `SessionEvaluation`, `Certificate`, `HallSlot`.
- **Shared `SystemSetting` Key-Value JSON Stores**:
  - `track_meta:<trackId>` — Centralized track accent color, duration, active status, registration open flag, display order.
  - `leader_meta:<leaderId>` — Portrait photo data URL, category (`Academic Supervision` / `Executive Leadership`), visibility, academic season.
  - `cert_meta:<certId>` — Immutable issued certificate snapshot (type, ribbon, hours, skills, watermark, frozen signatories).
  - `cert_sig_asset:<assetId>` — Protected transparent PNG/WebP signature image data URLs.
  - `cert_track_presets` — Per-track default hours, skills, watermark, appreciation wording.
  - `signatories_config` — Global signatories & official seal configuration.
  - `supervisor_card` — Branch Supervisor footer metadata.

## 5. External Integrations & Background Operations
- **Supabase PostgreSQL** (`DATABASE_URL` / `DIRECT_URL`) and optional Supabase Storage (`/api/upload` for materials bucket).
- **Zero background cron jobs or outbound email/SMS dispatchers** are executed automatically by the application; `WeeklySchedule.emailSent` is a boolean flag only.
- **Safety Isolation for Audit**: Production Supabase is strictly read-only audited once (`audit-db-consistency.ts`). All interactive CRUD, multi-role, cross-portal, and Playwright tests execute against a 100% isolated local SQLite QA database (`file:./qa-audit.db`) running on a dedicated local Next.js server (`http://localhost:3099`).
