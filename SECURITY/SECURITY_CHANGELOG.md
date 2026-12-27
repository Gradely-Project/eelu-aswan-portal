# Security Changelog

## Branch: `security/defensive-hardening` (2026-12-27)
Branched cleanly from `qa/full-system-audit` (`b82920d`), which already includes:
- `DEF-002`: Edge middleware protection extended to `/settings` and `/settings/*` (`src/middleware.ts`).
- `DEF-003`: `requireAuth()` enforced on `GET /api/admin/scoring` (`src/app/api/admin/scoring/route.ts`).
- `DEF-004`: `requireAuth()` enforced on `GET /api/halls` (`src/app/api/halls/route.ts`).

### Defensive Hardening Changes Applied
1. **`src/lib/auth.ts`**: Stripped `password` hash from the user object returned by `getCurrentUser()`.
2. **`src/lib/exportCsv.ts`**: Added OWASP CSV formula injection neutralization for non-numeric strings starting with `=`, `+`, `-`, `@`, `\t`, or `\r`.
3. **`src/lib/securityLog.ts`**: Expanded `SecurityEventType` (`LOGIN_SUCCESS`, `LOGOUT`, `PASSWORD_CHANGED`, `PASSWORD_RESET`, `STUDENT_STATUS_CHANGED`, `STUDENT_DELETED`, `ROLE_CHANGED`, `CONFIG_UPDATED`, `CERT_ISSUED`, `CERT_REVOKED`) and added `SECURITY_INFO` vs `SECURITY_WARN` severity levels.
4. **`src/app/api/auth/login/route.ts`**: Added `LOGIN_SUCCESS` structured audit event.
5. **`src/app/api/auth/logout/route.ts`**: Matched `secure` (prod) and `sameSite: "lax"` cookie flags + `maxAge: 0` when clearing `branch_session`, and logged `LOGOUT`.
6. **`src/app/api/auth/change-password/route.ts`**: Added `PASSWORD_CHANGED` structured audit event on password rotation.
7. **`src/app/api/auth/register/route.ts`**: Added strict `typeof` checks, basic email regex validation, `trackIds` DB existence verification (max 20 unique IDs), and `REGISTER_RATE_LIMITED` audit event.
8. **`src/app/api/admin/reset-password/route.ts`**: Added strict `typeof` checks and `PASSWORD_RESET` audit event (no password logged).
9. **`src/app/api/admin/approve-student/route.ts`**: Added `STUDENT_STATUS_CHANGED` audit event.
10. **`src/app/api/admin/suspend-student/route.ts`**: Added `STUDENT_STATUS_CHANGED` audit event.
11. **`src/app/api/admin/assign-team/route.ts`**: Added `ROLE_CHANGED` audit event on team create, update, and removal.
12. **`src/app/api/admin/pending-students/route.ts`**: Wrapped cascading deletion inside `prisma.$transaction([...])`, added `STUDENT_DELETED` audit event, and added `Cache-Control: private, no-store, no-cache, must-revalidate` on `GET`.
13. **`src/app/api/admin/schedule/route.ts`**: Minimized Prisma `enrollments.user` selection to `{ id, email }` to avoid loading password hashes into memory.
14. **`src/app/api/admin/instructor-evaluations/route.ts`**: Added `Cache-Control: private, no-store, no-cache, must-revalidate` on `GET`.
15. **`src/app/api/reports/track/route.ts`**: Added `Cache-Control: private, no-store, no-cache, must-revalidate` on `GET` (both `ALL` and single-track responses).
16. **`src/app/api/submissions/route.ts`**: Upgraded URL validation to reject `javascript:`/`data:`/`vbscript:`/`file:` explicitly and skip prepending `https://` when any URL scheme (`://`) is already present before verifying `http:`/`https:` via `new URL()` (fixed bug caught by `SEC-11`).
17. **`src/app/api/upload/route.ts`**: Added leading-byte signature check rejecting PE (`MZ`), ELF (`\x7fELF`), and shebang (`#!`) payloads, and derived outbound `Content-Type` strictly from the allowlisted extension map.
18. **`src/app/api/certificates/route.ts`**: Added `CERT_ISSUED` and `CERT_REVOKED` audit events.
19. **`.env.example`**: Replaced realistic-looking `JWT_SECRET` example with clear placeholder; documented `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, optional public fallbacks, and Transaction Pooler `connection_limit=1`.
20. **`.vercelignore`**: Excluded `SECURITY/`, `QA/`, `tests/`, `*.db`, `*.db-journal`, `*.db-wal`, `*.db-shm` from deployments.

### Round 2 Remediation (External Live Report `L-03`–`L-09`, `AC-15`, `AC-30`)
21. **`src/app/api/admin/schedule/route.ts` (`L-03`)**: Strictly scoped `STUDENT` `GET` requests to enrolled track IDs (returning `403` for foreign `trackId`), and returned `[]` for instructors with no assigned track (and `403` for foreign `trackId`).
22. **`src/app/api/reports/student/[id]/route.ts` (`L-04`, `PRV-04`)**: Replaced `include` with explicit `select` omitting `password`, forced `INSTRUCTOR` queries strictly to `user.assignedTrackId` (ignoring omitted/`ALL`/foreign `trackId` — returning `403` on foreign), scoped `student.tracks` to assigned track, and added `Cache-Control: private, no-store, no-cache, must-revalidate`.
23. **`src/app/api/certificates/route.ts` (`AC-15`)**: Enforced deny-by-default for `INSTRUCTOR` without `assignedTrackId` (returns `certificates: []` instead of querying all branch certificates).
24. **`src/app/api/sessions/evaluate/route.ts` (`L-05`)**: Added enrollment verification on `STUDENT` `GET` requests (`404` if missing, `403` if not enrolled in session's track).
25. **`src/app/api/attendance/route.ts` (`AC-30`)**: Validated in `POST` that every submitted `studentId` is an `APPROVED` student enrolled in `session.trackId` before executing the transaction (`400` otherwise).
26. **`src/app/api/leaderboard/route.ts` (`L-06`, `PRV-01`, `PRV-02`)**: Masked `attendanceRate: 0` and `bonusList: []` for peer entries in `STUDENT` mode, and aligned `INSTRUCTOR` contact masking (`phone: null`, university email only).
27. **`src/app/api/auth/register/route.ts` (`L-07`)**: Replaced explicit `"already registered"` message with a neutral non-oracle message.
28. **`src/app/api/sessions/[id]/route.ts` (`L-09` hardening)**: Enforced `requireAuth()` and student `403` check before DB lookups in `PUT`/`PATCH`/`DELETE`, and upgraded `ADD_MATERIAL` URL validation to strictly reject non-`http:`/`https:` protocols via `new URL()`.
29. **`src/app/api/admin/pending-students/route.ts` (`L-09` hardening)**: Added explicit `ALLOWED_STATUSES` filter validation (`400` on invalid value) and omitted `password` from `DELETE` lookup.
