# API Security Controls

**Total API Route Handlers:** 36 (`src/app/api/**/route.ts`)

## 1. Standard Defenses Applied
- **Authentication:** Protected endpoints use `requireAuth()`, `requireAdmin()`, `requireAdminOrChair()`, or `requireTrackAccess(trackId)` from `src/lib/permissions.ts`.
- **CSRF Origin Enforcement:** `src/middleware.ts` checks `Origin` / `Referer` host parity against `Host` on all mutating HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Dynamic Rendering:** User-scoped and admin routes declare `export const dynamic = "force-dynamic"`.
- **Private Cache Prevention:** `Cache-Control: private, no-store, no-cache, must-revalidate` applied on `/api/auth/me`, `/api/admin/pending-students`, `/api/admin/instructor-evaluations`, `/api/reports/track`, and `no-store, max-age=0` on `/api/leaderboard`.
- **Input & Bounds Validation:**
  - `login`: string checks, email max 254, password max 128, 5/60s rate limit.
  - `register`: strict `typeof` checks, email regex, `@eelu.edu.eg` university email enforcement, password 6–128 chars, length caps on name/phone/college/year/universityId, DB existence check on `trackIds` (max 20 unique IDs), 5/10m rate limit.
  - `change-password`: verifies `currentPassword` via `bcrypt.compare`, 6–128 chars, 5/5m rate limit, rotates session token on change.
  - `reset-password`: `requireAdmin()`, strict `typeof` checks, 6–128 chars, blocks `ADMIN` target.
  - `submissions`: strict `new URL()` validation enforcing `http:` or `https:` protocol, notes capped at 1000 chars, enrollment & deadline/exception enforcement.
  - `bonus`: numeric clamping `[-100, +100]`, reason capped at 250 chars, enrollment check.
  - `sessions/evaluate`: validates instructor against official track roster, clamps ratings `[1, 5]`, strips HTML tags, caps feedback at 1000 chars, prevents duplicate voting via upsert.
  - `certificates`: batch issuance capped at 100 recipients, text fields length-capped, signature assets referenced by ID (`signatureAssetId`) instead of inline base64 in snapshots.
- **Safe Error Handling:** Routes catch unexpected exceptions, log details server-side, and return generic client-safe JSON messages without stack traces.
- **CSV Export Neutralization:** `src/lib/exportCsv.ts` prefixes non-numeric string values beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` with `'` before RFC-4180 quoting.

## 2. Scale Consideration
- In-memory `Map` rate limiters (`login`, `register`, `change-password`, `upload`) reset on serverless cold starts and are per-instance. For stronger multi-instance enforcement on Vercel, migrate rate-limit counters to Upstash Redis or Vercel KV when traffic scales.
