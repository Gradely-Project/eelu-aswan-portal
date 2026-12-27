# Security Control Inventory

**Project:** EELU Aswan Student Branch Portal (`branch-portal`)  
**Branch:** `security/defensive-hardening`  
**Audit Date:** 2026-12-27  
**Standards:** OWASP ASVS v4.0, OWASP Cheat Sheet Series, NIST SSDF (SP 800-218)

| ID | Domain | Control | Location / Mechanism | Status | Evidence / Notes |
|---|---|---|---|---|---|
| SC-01 | Auth | Bcrypt password hashing (cost 10) | `src/app/api/auth/register/route.ts`, `change-password/route.ts`, `admin/reset-password/route.ts`, `admin/assign-team/route.ts` | IMPLEMENTED AND VERIFIED | Verified in source & login/auth lifecycle tests (`TC-AUTH-01`, `SEC-04`, `SEC-06`) |
| SC-02 | Auth | HS256 JWT HttpOnly session cookie (`branch_session`) | `src/lib/auth.ts`, `src/app/api/auth/login/route.ts` | IMPLEMENTED AND VERIFIED | `SEC-04` verified `HttpOnly`, `SameSite=Lax`, `Path=/`, `branch_session` |
| SC-03 | Auth | Session invalidation on password change (`pwdHash` stamp) | `src/lib/auth.ts`, `src/app/api/auth/me/route.ts`, `change-password/route.ts` | IMPLEMENTED BUT NOT VERIFIED | Verified in source; live multi-device password-change invalidation not automated here |
| SC-04 | Auth | Live account status enforcement (`APPROVED` only) | `src/lib/auth.ts`, `src/app/api/auth/login/route.ts`, `me/route.ts` | IMPLEMENTED AND VERIFIED | Verified by `TC-AUTH-02` & `TC-XP-01` (pending/suspended blocked) |
| SC-05 | Auth | `getCurrentUser()` omits `password` hash from return value | `src/lib/auth.ts` | IMPLEMENTED AND VERIFIED | Verified by `SEC-05` (`hasPwd=false`) |
| SC-06 | Auth | Production fail-closed `JWT_SECRET` enforcement | `src/lib/auth.ts`, `src/middleware.ts` | IMPLEMENTED BUT NOT VERIFIED | Verified in source; production env var value managed in Vercel |
| SC-07 | Auth | Login & registration anti-abuse rate limiting | `login/route.ts` (5/60s), `register/route.ts` (5/10m), `change-password/route.ts` (5/5m), `upload/route.ts` (20/10m) | IMPLEMENTED BUT NOT VERIFIED | In-memory Map per instance; Redis/Upstash recommended for multi-instance scale |
| SC-08 | Auth | Cookie parity on logout (`HttpOnly`, `SameSite`, `Secure` prod) | `src/app/api/auth/logout/route.ts` | IMPLEMENTED AND VERIFIED | Verified by `SEC-15` (`cookieOk=true`, `max-age=0`) |
| SC-09 | AuthZ | Edge middleware protection on portal pages + `/admin` & `/settings` | `src/middleware.ts` | IMPLEMENTED AND VERIFIED | Verified by `SEC-10` & `TC-RBAC-01` (incl. DEF-002 fix) |
| SC-10 | AuthZ | Server-side RBAC helpers (`requireAuth`, `requireAdmin`, `requireAdminOrChair`, `requireTrackAccess`) | `src/lib/permissions.ts` | IMPLEMENTED AND VERIFIED | Verified by `TC-RBAC-02` (incl. DEF-003 & DEF-004 fixes) |
| SC-11 | AuthZ | Horizontal track isolation for `INSTRUCTOR` & enrollment check for `STUDENT` | `src/lib/permissions.ts`, `pending-students`, `reports/student/[id]`, `sessions/evaluate`, `submissions`, `certificates` | IMPLEMENTED AND VERIFIED | Verified by `TC-RBAC-03` & `TC-XP-08` |
| SC-12 | CSRF | Origin/Referer vs Host verification on state-changing `/api/*` | `src/middleware.ts` | IMPLEMENTED AND VERIFIED | Verified by `SEC-03` & `TC-RBAC-04` (403 on mismatched Origin) |
| SC-13 | Headers | CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP, CORP | `next.config.mjs` | IMPLEMENTED AND VERIFIED | Verified by `SEC-02` (`missing=[]`, `x-powered-by=none`) |
| SC-14 | XSS | Zero `$queryRaw`/`eval`/`new Function`; single static theme script in `layout.tsx` | `src/app/layout.tsx`, pattern scan | IMPLEMENTED AND VERIFIED | Pattern scan completed with 0 unsafe dynamic sinks |
| SC-15 | CSV | Formula injection neutralization (`=`, `+`, `-`, `@`, `\t`, `\r`) | `src/lib/exportCsv.ts` | IMPLEMENTED AND VERIFIED | Verified by `SEC-01` (`safeFormula=true`, `keepsNumeric=true`) |
| SC-16 | URL | Strict `http:`/`https:` protocol check on student submission links | `src/app/api/submissions/route.ts` | IMPLEMENTED AND VERIFIED | Fixed scheme-prefix bug caught by `SEC-11`; re-verified (`ftp=400`, `javascript=400`) |
| SC-17 | Upload | Staff-only, 25 MB limit, ext allowlist, MIME blocklist, PE/ELF/shebang check, safe Content-Type, 128-bit random key | `src/app/api/upload/route.ts` | IMPLEMENTED AND VERIFIED | App layer verified by `SEC-12` (`401`, `403`, `400`, `400`); cloud bucket policy tracked in `SC-26` |
| SC-18 | DB | Parameterized Prisma ORM queries across all routes | `src/app/api/**` | IMPLEMENTED AND VERIFIED | Pattern scan confirmed zero raw SQL calls |
| SC-19 | DB | Atomic cascading student deletion (`prisma.$transaction`) | `src/app/api/admin/pending-students/route.ts` | IMPLEMENTED AND VERIFIED | Verified via `TC-XP-01` cleanup lifecycle |
| SC-20 | Privacy | Public certificate verification field minimization | `src/app/api/certificates/verify/route.ts` | IMPLEMENTED AND VERIFIED | Verified by `SEC-14` & `TC-XP-08` |
| SC-21 | Privacy | `Cache-Control: private, no-store` on private endpoints | `auth/me`, `pending-students`, `instructor-evaluations`, `reports/track`, `leaderboard` | IMPLEMENTED AND VERIFIED | Verified by `SEC-05`, `SEC-07`, `SEC-08`, `SEC-09` |
| SC-22 | Audit | Structured JSON security & lifecycle event logger | `src/lib/securityLog.ts` + auth/admin/cert routes | IMPLEMENTED AND VERIFIED | Observed `FORBIDDEN_ADMIN_ACCESS`, `UPLOAD_BLOCKED`, and `LOGOUT` JSON events in server log |
| SC-23 | Secrets | `.env` gitignored; `.env.example` placeholder-only; `.vercelignore` excludes `SECURITY/`, `QA/`, `tests/`, `*.db*` | `.gitignore`, `.env.example`, `.vercelignore` | IMPLEMENTED AND VERIFIED | `git ls-files` confirmed zero `.env`/`.db`/key files tracked |
| SC-24 | Infra | Supabase Transaction Pooler (`port 6543`, `pgbouncer=true&connection_limit=1`) | Deployment configuration | PENDING | Operator action required in Vercel env vars (`DEF-001`) |
| SC-25 | Deps | Next.js 14.2.35 major upgrade to remediate npm audit advisories | `package.json` | PENDING | SemVer major (`14 -> 16`); staged migration plan in `DEPENDENCY_MAINTENANCE.md` |
| SC-26 | Storage | Supabase `materials` bucket RLS & upload policy hardening | Supabase Cloud Dashboard | BLOCKED | Requires manual operator review in Supabase Console (not executed automatically) |
| SC-27 | Legacy | Retire JWT `verifyJwtToken` fallback without `iss`/`aud` | `src/lib/auth.ts` | PENDING | Keep until all pre-migration 7-day sessions expire, then remove |
| SC-28 | Payment | Payment / webhook signature verification | N/A | NOT APPLICABLE | Portal processes no payments or billing webhooks |
