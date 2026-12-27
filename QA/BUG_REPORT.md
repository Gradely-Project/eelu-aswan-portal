# EELU Aswan — Confirmed Defect & Bug Report

All defects listed below were reproduced via real execution during this audit.

---

### `DEF-001` — Supabase Session Pooler Exhaustion Under Parallel Query Bursts
- **Severity:** `P2` (Infrastructure / Scalability Risk)
- **Affected Portals:** All authenticated portals backed by Supabase PostgreSQL
- **Discovery Evidence:** Running 7 concurrent Prisma `Promise.all` queries in `audit-db-consistency.ts` against production Supabase raised:
  `FATAL: (EMAXCONNSESSION) max clients reached in session mode - max clients are limited to pool_size: 15`
- **Root Cause:** `DATABASE_URL` in production uses Supabase Session Pooler (max 15 concurrent clients) rather than Transaction Pooler (`port 6543`, `?pgbouncer=true`).
- **Status:** **OPEN (Infrastructure Configuration Recommendation)** — `audit-db-consistency.ts` was updated to run sequentially (1 connection), and production environment recommendation is logged for Vercel/Supabase settings.

---

### `DEF-002` — `/settings` Route Missing Edge Middleware Authentication & Role Guard
- **Severity:** `P1` (Security / Access Control)
- **Affected Portal:** Executive & Main Admin Platform Settings (`/settings`)
- **Affected File:** `src/middleware.ts`
- **Reproduction Steps:** Send unauthenticated `GET /settings` (`TC-RBAC-01`).
- **Expected Behavior:** Edge middleware immediately returns `307 Temporary Redirect` to `/login?from=%2Fsettings` (and redirects authenticated `STUDENT` / `INSTRUCTOR` to `/dashboard`).
- **Actual Behavior (Before Fix):** Returned `HTTP 200` (client HTML shell exposed before client-side redirect).
- **Status:** **FIXED & VERIFIED** (Retested in `TC-RBAC-01`: `HTTP 307 -> /login?from=%2Fsettings`).

---

### `DEF-003` — `GET /api/admin/scoring` Missing Authentication Guard
- **Severity:** `P1` (Security / Authorization)
- **Affected Portal:** Admin Scoring API (`/api/admin/scoring`)
- **Affected File:** `src/app/api/admin/scoring/route.ts`
- **Reproduction Steps:** Send unauthenticated `GET /api/admin/scoring` (`TC-RBAC-02`).
- **Expected Behavior:** Returns `HTTP 401 Unauthorized`.
- **Actual Behavior (Before Fix):** Returned `HTTP 200` with internal scoring rule configuration to unauthenticated callers.
- **Status:** **FIXED & VERIFIED** (Retested in `TC-RBAC-02`: `HTTP 401`).

---

### `DEF-004` — `GET /api/halls` Exposed Internal Campus Hall Bookings Without Authentication
- **Severity:** `P1` (Security / Information Disclosure)
- **Affected Portal:** Halls & Timetables API (`/api/halls`)
- **Affected File:** `src/app/api/halls/route.ts`
- **Reproduction Steps:** Send unauthenticated `GET /api/halls` (`TC-RBAC-02`).
- **Expected Behavior:** Returns `HTTP 401 Unauthorized`.
- **Actual Behavior (Before Fix):** Returned `HTTP 200` with all `HallSlot` records including `bookedByName`, `bookedTrackName`, and internal `notes`.
- **Status:** **FIXED & VERIFIED** (Retested in `TC-RBAC-02`: `HTTP 401`).
