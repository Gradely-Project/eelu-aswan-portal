# APPLICATION SECURITY CONTROLS

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

Scope: controls present in the baseline, verified live or by source, and the additions made by this branch.
Baseline commit `dc2433e`, deployed build observed at `https://eelu-aswan-portal-alpha.vercel.app`.

## 1. Verification method

- Live, read-only HTTP probes with the seven provided test accounts: 176 requests (`live_matrix.json`),
  plus retries (`retry.json`). No mutation was performed except one duplicate registration attempt (400) and logins.
- Offline policy tests: `npm test` -> 30 tests pass (`tests/authorization.test.ts`).
- Static review: full API route set (`src/app/api/**/route.ts`, 5004 lines) + `src/lib/*`.
- Type check: `npx tsc --noEmit` -> exit 0. Prisma schema validated + client generated.

## 2. Controls observed on the live deployment (evidence-backed)

| Control | Observation | Status |
| --- | --- | --- |
| CSP | `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; ... frame-ancestors 'self'; object-src 'none'; upgrade-insecure-requests` | PRESENT, but `unsafe-inline` + `unsafe-eval` weaken XSS defence |
| X-Frame-Options | `SAMEORIGIN` (+ CSP frame-ancestors) | PRESENT |
| HSTS | `max-age=63072000; includeSubDomains; preload` | PRESENT |
| X-Content-Type-Options | `nosniff` | PRESENT |
| Referrer-Policy | `strict-origin-when-cross-origin` | PRESENT |
| Permissions-Policy | `camera=(), microphone=(), geolocation=()` | PRESENT |
| COOP / CORP | `same-origin` / `same-origin` | PRESENT |
| X-Powered-By | absent (`poweredByHeader: false`) | PRESENT |
| Server header | `Vercel` | info only |
| CORS | page responses `Access-Control-Allow-Origin: *` without credentials; APIs: no ACAO; preflight `/api/auth/login` -> 204 without ACAO headers | SAFE (no ACA-Credentials) |
| Cookie | `branch_session=...; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=lax` | PRESENT |
| JWT | HS256 pinned, aud/iss checked, 7d exp, `none`/tampered rejected live, default secret rejected live | PRESENT |
| Login messages | identical for unknown e-mail and wrong password ("Invalid credentials...") | PRESENT (login enumeration fixed) |
| Registration enumeration | duplicate e-mail -> 400 "This email address is already registered." | LEAK (L-07) |
| Check-in code leak | student attendance response `checkInCode: null` | PRESENT |
| Rate limiting | login 5/(IP+email)/60s, register 5/IP/10min, change-password 5/user/5min | PRESENT (in-memory, per-instance) |
| Error handling | unexpected `/api/*` route returns HTML 404 page (10.9 KB) - no stack trace | OK |
| `/api/admin/scoring` without auth | 200 `{"setting":{...}}` | DEFECT (L-02) - fixed in branch |
| `/api/admin/schedule` without auth | 401 on live (repo baseline returned 200) | fixed in repo as well |
| `/api/hall-of-fame` without auth | 401 on live (repo baseline returned 200) | fixed in repo as well |

## 3. Controls added / strengthened in this branch

| Area | Change |
| --- | --- |
| Central authorization | new `src/lib/authorization.ts` (pure policy) + `src/lib/permissions.ts` delegates to it (`requireRoles`, `requireExecutive`, `requireStaff` added) |
| Active account | `isActiveAccount` gate used by every policy; inactive users get scope `none` |
| Track scoping | schedule GET requires auth + `trackScope`; certificates instructor deny-by-default; evaluate GET enrollment; attendance POST enrolment validation; report track scoping |
| Contact privacy | instructor report contact redaction; leaderboard peer masking extended |
| Admin protection | `isProtectedAdministrator`, `canAlterAccount`, `canAlterAdministrator`, `canAssignAdminRole` |
| Input validation | registration trackIds existence + max 10 |
| Audit logging | `AuditLog` model + `src/lib/audit.ts` + 20+ call sites (auth, accounts, roles, tracks, scoring, signatories, supervisor, grades, attendance, announcements, certificates, leaderboard anonymity) |
| Tests | `tests/authorization.test.ts` (30 tests) + `npm test` script |

## 4. OWASP ASVS-oriented checklist (what is tested / not tested here)

| ASVS area | State |
| --- | --- |
| V1 Architecture / threat model | policy module + this report |
| V2 Authentication | JWT verify + cookie flags verified; MFA NOT IMPLEMENTED; password policy min 6 chars (weak, unchanged) |
| V3 Session management | cookie flags, expiry, invalidation on password change (source) - logout flow NOT TESTED |
| V4 Access control | 30 policy tests + live probes; route-level DB integration NOT TESTED |
| V5 Validation | registration track validation added; other inputs reviewed only |
| V7 Error handling | no stack traces seen on `/api` 404 (returns HTML); 500s seen live (L-08/L-09) |
| V8 Data protection | contact masking, audit minimization |
| V9 Communications | HSTS, Secure cookies observed |
| V11 Business logic | race conditions/negative values NOT TESTED |
| V14 Configuration | headers observed; dependency audit NOT RUN (`npm audit` not executed) |

## 5. Known weaknesses left unchanged (documented, not fixed)

1. Login rate limiter keyed by `X-Forwarded-For` + e-mail; header spoofing / distributed attacks possible (medium confidence, NOT TESTED).
2. Rate limit state is in-memory per serverless instance -> weak on Vercel (best-effort). NOT FIXED (would need shared store).
3. Password minimum length 6 (no complexity). NOT CHANGED (avoid breaking existing accounts).
4. JWT is stateless: logout does not revoke a stolen token (7 d window) except via password change.
5. `middleware.ts` only checks cookie presence; page shells render for bogus cookies (API still 401).
6. Legacy tokens without `pwdHash` skip the password-change invalidation check (`if (decoded.pwdHash && ...)`).
7. Supabase Storage `materials` bucket is public and listable with the publishable key (L-06).
8. CSP uses `unsafe-inline` + `unsafe-eval`.

## 6. Secrets

- No secret was written into source, tests, fixtures or reports by this change.
- `JWT_SECRET` fallback default exists in `src/lib/auth.ts` (`branch-secret-key-super-safe-2026`) - rejected by production (probe J1 = 401) but should be removed in a config hardening step. NOT CHANGED (deployment relies on env).
