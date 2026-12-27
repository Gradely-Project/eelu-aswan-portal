# CROSS-PORTAL AUTHORIZATION

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

Portals covered: Public Website (landing `/`, `/login`, public APIs), Student Portal (`/dashboard` etc.),
Staff/Instructor Portal, Admin Portal (`/admin/*`), and the shared API layer (`/api/*`).

## 1. Single authorization source of truth

All portals consume the same API routes; every route delegates to `src/lib/authorization.ts`.
The request context is rebuilt per request in `getCurrentUser()` (`src/lib/auth.ts`) from the database:

```
cookie (branch_session, JWT HS256) -> verify (aud/iss/exp, alg HS256)
   -> prisma.user.findUnique(id)  (role, status, trackTeamRole, assignedTrackId, enrollments)
   -> status !== APPROVED -> null (logged out everywhere)
   -> token pwdHash (1st 10 chars of bcrypt hash) mismatch -> null (session invalidated after password change)
```

Consequences:
- **Role change** -> effective on the next request (role is not trusted from the JWT claim).
- **Permission/policy change** -> effective on deploy (policy module is evaluated per request).
- **Account suspension** -> `status = SUSPENDED` -> `getCurrentUser` returns null -> 401 on all portals + login returns 403.
- **Account reactivation** -> previous cookie works again if token not expired (7 d) and pwdHash unchanged.
- **Track enrollment change** -> `user.enrollments` re-read per request -> track scope updates immediately.
- **Track removal** -> same (no stale cache).
- **Instructor reassignment** -> `assignedTrackId` re-read per request.
- **Course assignment** -> `assignedTrackId` / enrollments (same mechanism).
- **Grade publication** -> grading writes `score`/`feedback`; students read on next fetch (no server cache on the report/leaderboard endpoints; leaderboard sends `Cache-Control: no-store`).
- **Assignment publication** -> tasks are fetched fresh (`dynamic = force-dynamic` on the routes reviewed).
- **Account logout** -> logout endpoint clears the cookie (client); token remains valid until expiry if stolen (stateless JWT) - documented limitation.
- **Session expiration** -> JWT `exp` 7 days; cookie `Max-Age=604800`.
- **Password change** -> old tokens invalidated through `pwdHash` stamp (verified by source; `change-password` re-issues a token).

## 2. Portal matrix (who can reach what)

| Portal / surface | ADMIN | CHAIR/VICE | INSTRUCTOR | STUDENT | Guest |
| --- | --- | --- | --- | --- | --- |
| Public website (tracks, halls, leadership) | read | read | read | read | read (public by design) |
| `/login` | public page | public | public | public | public |
| `/dashboard`, `/analytics` (student pages) | via API | via API | via API | own data | redirect (`/login?from=...`) |
| `/admin/*` pages | full | monitoring (API-gated) | own-track (API-gated) | redirect | redirect |
| `/api/auth/me` | 200 | 200 | 200 | 200 | 401 |
| `/api/admin/schedule` | all | all | assigned track | enrolled tracks (fixed) | 401 (fixed) |
| `/api/hall-of-fame` | all | all | assigned track | enrolled tracks + cross-track | 401 (fixed) |
| `/api/admin/scoring` GET | 200 | 200 | 403 | 403 | 401 (fixed; was 200 live) |
| `/api/admin/pending-students` | all | all | own track only | 403 | 401 |
| `/api/reports/track?trackId=ALL` | 200 | 200 | 403 | 403 | 401 |
| `/api/leaderboard?trackId=` | any | any | assigned | enrolled | 401 |

## 3. Session lifecycle controls (existing, verified)

| Control | Implementation | Status |
| --- | --- | --- |
| HttpOnly cookie | `httpOnly: true` | VERIFIED (live Set-Cookie: `HttpOnly; Secure; SameSite=lax; Path=/; Max-Age=604800`) |
| Secure cookie | `secure: NODE_ENV === "production"` | VERIFIED (live header has `Secure`) |
| SameSite | `lax` | VERIFIED |
| JWT algorithm pinning | `algorithms: ["HS256"]` | VERIFIED (source + live `none` rejected) |
| Issuer / audience | `eelu-aswan-branch` / `eelu-portal-users` | VERIFIED (source) |
| Expiration | `expiresIn: "7d"` | VERIFIED (source) |
| Session invalidation on password change | `pwdHash` stamp compare in `getCurrentUser` | VERIFIED (source), not live-exercised |
| Suspension invalidates token | `status !== APPROVED -> null` | VERIFIED (source) |
| Login brute-force limit | 5 attempts / (IP+email) -> 60 s block | VERIFIED (source) |
| Registration rate limit | 5 per IP / 10 min | VERIFIED (source) |
| Change-password rate limit | 5 per user / 5 min | VERIFIED (source) |
| Middleware cookie presence check | garbage cookie -> `/dashboard` 200 (shell), `/admin/students` 307 -> `/login?from=` | VERIFIED (live H6/H7); API still returns 401 |
| Default JWT secret fallback | repo default secret rejected by live deployment (401) | VERIFIED (live J1) |

## 4. Cross-portal consistency fixes in this branch

1. `getCurrentUser` already reloads role/status per request - every portal share this context, no claim-based checks remain in routes (grep: routes compare `user.role` from DB user).
2. `. `login` sets `pwdHash` stamp; `change-password` reissues. `admin/reset-password` changes the hash so all existing sessions of that user are invalidated (token `pwdHash` mismatch).
3. All scheduled tasks/announcements are created/served through the same scoped queries.
4. `middleware.ts` only checks *presence* of the cookie (fast path). Authorization is still per-API;
   unauthenticated page shell is not sensitive data. Documented, not changed.

## 5. Remaining risks / not tested

| Item | Status |
| --- | --- |
| Logout endpoint exists? (cookie clear) | NOT TESTED (UI flow only) |
| Stateless JWT cannot be revoked before 7d except password change/suspension | DOCUMENTED LIMITATION |
| No server-side session table / token blacklist | NOT APPLICABLE (design) |
| Cross-domain cookies (multiple connected applications) | NOT APPLICABLE (single deployment) |
| Portals reading different caches after change | NOT TESTED (no edge caching configured; `no-store` on leaderboard) |
