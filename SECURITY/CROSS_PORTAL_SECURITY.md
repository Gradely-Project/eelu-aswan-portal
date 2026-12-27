# Cross-Portal Security Assessment

**Portals Covered:**
1. Public Website (`/`, `/login`, `/register`, `/verify`)
2. Student Portal (`/dashboard`, `/sessions`, `/tasks`, `/attendance`, `/leaderboard`, `/certificates`, `/report`, `/announcements`)
3. Instructor / Track Team Portal (`/dashboard`, `/sessions`, `/tasks`, `/attendance`, `/leaderboard`, `/report`, `/halls`, `/schedules`, `/certificates`)
4. Executive & Admin Portal (`/admin/*`, `/settings`, `/analytics`)

## Boundary Controls
- **Unified Authentication Cookie:** Single `branch_session` HS256 JWT HttpOnly cookie scoped to `path: "/"` and `sameSite: "lax"` (`secure: true` in production).
- **Edge Authorization Layer (`src/middleware.ts`):**
  - Blocks unauthenticated access to all 13 portal route prefixes (redirects to `/login?from=<path>`).
  - Enforces executive role restriction (`ADMIN`, `CHAIR_PERSON`, `VICE_CHAIR`) on `/admin/*` and `/settings*` at the Edge before page rendering.
  - Note: Edge verification uses Web Crypto HMAC-SHA256 without Node.js dependencies; every API handler performs full DB-backed verification (`status === "APPROVED"` and `pwdHash` stamp check).
- **CSRF Protection Across Portals:** Middleware verifies `Origin` (or `Referer`) matches `Host` for all `POST`, `PUT`, `PATCH`, and `DELETE` requests to `/api/*`. Cross-site mismatches return `403` and emit a `CSRF_BLOCKED` audit event.
- **No Unauthenticated Cross-Portal Leaks:** Public homepage and `/verify` use dedicated public endpoints returning strictly public fields (`tracks`, visible `leadership`, certificate authenticity snapshot).
- **Centralized Track Metadata Synchronization:** Changes made in `/admin/tracks` update `SystemSetting` (`track_meta:*`) and invalidate caches safely without exposing staff fields to public views.
- **Known Gap:** `INSTRUCTOR` role sees executive-style contact masking differences between `pending-students` (masked) and `leaderboard` (unmasked) — tracked as `PRV-02` in `DATA_PRIVACY_REPORT.md`.
