# FINAL SECURITY REPORT

EELU Aswan - Multi-Portal Educational Management System
Branch: `security/defensive-access-controls-2026-12-27` (baseline `main` @ `dc2433e`)
Engagement date: 2026-12-27
Live target observed (read-only): `https://eelu-aswan-portal-alpha.vercel.app`
Evidence directory (task workspace): `/workspace/tasks/5afd4172-717d-4d6f-b089-9034fec8f2e4`

---

## 1. Scope and method

- Static review of the complete API route set (`src/app/api/**/route.ts`, 5,004 lines) and `src/lib/*`.
- Live, read-only HTTP verification with the seven supplied test identities
  (Admin, AI Head, Student 01, Chairperson, Vice Chair, Web Vice Head, Web Core Team):
  176 probes in `live_matrix.json` + retries in `retry.json`.
- 30 offline policy unit tests (`tests/authorization.test.ts`), type check, Prisma validation.
- Defensive implementation in the development repository only. No deployment was performed.

Note: the deployed build and the GitHub `main` tree are **not identical** (e.g. deployed `/api/admin/schedule`
already returns 401 while the repo baseline returned 200; deployed report endpoint partially masks contact data
while the repo baseline does not). All findings below are labelled as *deployed live* or *repo baseline*.

---

## 2. Confirmed live findings (deployed build, reproduced 2026-12-27)

| ID | Severity | Finding | Evidence |
| --- | --- | --- | --- |
| L-01 | HIGH | **README default administrator still valid**: `admin@branch.org / admin123` -> 200, role ADMIN (userId `admin_root`). A documented default password grants full admin to anyone who reads README. Second admin account `admin@branch.eelu.edu.eg` also uses the provided test password. | login 200 response in `check_misc` run |
| L-02 | LOW | `GET /api/admin/scoring` unauthenticated -> 200 with scoring weights | U1: 200, 135 bytes |
| L-03 | MEDIUM | Student receives **foreign-track schedule**: web-enrolled student got `track_ai` "Python / Monday 06:00 PM / Room 1" from `/api/admin/schedule` | S33 -> 200, `trackId: track_ai` |
| L-04 | MEDIUM | **Instructor report cross-track leak**: AI Head reading multi-enrolment student Mayar received Cyber Security attendance ("Cyber Security:Session 1 Cyber") | I2 retry -> 200, attendanceHistory tracks = AI + Cyber |
| L-05 | LOW | `GET /api/sessions/evaluate?sessionId=<foreign session>` as student -> 200 (no enrollment check; reveals session existence) | S20 -> 200 `{evaluations:[], evaluation:null}` |
| L-06 | LOW | Leaderboard peer detail: student sees classmates' `attendanceRate` (50/0/50) and full `bonusList` although counts were zeroed | S17 decoded (inspect_out.txt) |
| L-07 | LOW | Registration announces "This email address is already registered." (account existence oracle). Login itself is uniform (same message unknown user vs wrong password). | E1 400 vs E2/E3 401 same text |
| L-08 | MEDIUM | **Supabase Storage listing**: publishable anon key (in source) can `POST /storage/v1/object/list/materials` -> 200 with object list (names, sizes, dates). Bucket "materials" is fully listable anonymously. | check_misc: 200 list (file names shown) |
| L-09 | LOW | Availability defects: `GET /api/reports/track?trackId=ALL` -> 500 "Failed to generate report." for ADMIN (works for CHAIR); `GET /api/admin/pending-students?status=PENDING` -> 500 "Failed to fetch student directory."; `DELETE /api/sessions/<id>` by student -> 500 (should be 403; session intact). | retry.json AD4/AD8, live_matrix S55 |
| L-10 | INFO | Rate limiting is in-memory and keyed by `X-Forwarded-For` + e-mail for login (header spoofable); no shared store across serverless instances. | source review |
| L-11 | INFO | CSP allows `'unsafe-inline'` and `'unsafe-eval'` in `script-src`. | H1 header |
| L-12 | INFO | No audit trail (no audit model / table observed). | schema + source |
| L-13 | INFO | Public endpoints by design: `/api/tracks` (tracks, instructor names, counts), `/api/halls` (bookings incl. booker names), `/api/leadership`. | U4/U5/U6 200 |

### Verified as NOT vulnerable (live)

- Tampered JWT payload -> 401; `alg:none` -> 401; repo default JWT secret -> 401 (J1-J3).
- Student cannot read another student's report (403), other track's tasks/sessions/leaderboard/attendance (403).
- Student attendance view: only own record, `checkInCode: null`.
- Student cannot call admin endpoints (403 across approve/suspend/reset/assign-team/scoring/certificates/halls/tracks/upload).
- Web Core Team / Vice Head are correctly bound to their track for reads (403 across track_ai).
- Chair/Vice get 200 on consolidated report, pending students, certificates, sessions, tasks.
- Cookies: `HttpOnly; Secure; SameSite=lax; Path=/; Max-Age=604800`.
- Security headers: HSTS, XFO, nosniff, Referrer-Policy, Permissions-Policy, COOP/CORP present.
- CORS: no `Access-Control-Allow-Credentials`; API responses no ACAO; pages ACAO `*` without credentials (safe).

---

## 3. Defensive changes implemented in this branch

| Area | Change | Verified offline |
| --- | --- | --- |
| Central authorization | `src/lib/authorization.ts` (single source of truth, pure policies); `permissions.ts` delegates | 30 tests pass |
| Active account | every predicate requires `status === APPROVED` | tests |
| Track isolation | schedule scoping, instructor report scope, evaluate enrollment, attendance enrollment validation, certificates empty-track | tests + code |
| Student privacy | instructor contact redaction, leaderboard peer masking, report scoping | tests + code |
| Admin protection | protected ADMIN target, last-admin guard, admin-only role assignment | tests |
| Audit logging | `AuditLog` model, `src/lib/audit.ts`, 20+ instrumentation points | tsc + schema valid |
| Input validation | registration `trackIds` existence + max 10 | code |
| Tests | `tests/authorization.test.ts` + `npm test` script | 30/30 pass |

Details: `SECURITY/IMPLEMENTATION_CHANGELOG.md`.

---

## 4. Final summary table

Status vocabulary: **VERIFIED** (executed automated test or live observation), **IMPLEMENTED BUT UNVERIFIED**
(code change exists, not executable in this env), **FAILED**, **BLOCKED**, **NOT TESTED**, **NOT APPLICABLE**.

| Control ID | Portal | User role | Track scope | Resource | Action | Expected policy | Actual local test result | Implementation status | Verification evidence | Files modified | Remaining work |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AC-01 | All | any | - | Any API resource | act | account must be APPROVED | ALLOW approved / DENY suspended, pending, rejected | VERIFIED (policy) | tests #3,#4 | `authorization.ts` | route-level integration |
| AC-02 | All | unknown / guest | - | Any | any | deny by default | DENY all | VERIFIED | test #2 | `authorization.ts` | - |
| AC-03 | Admin | ADMIN | all | Every track | view + edit | ALLOW | ALLOW | VERIFIED | test #5 | `authorization.ts` | - |
| AC-04 | Admin/Chair | CHAIR, VICE | all | Consolidated report (`ALL`) | read | ALLOW | ALLOW; student/instructor DENY | VERIFIED | tests #5,#6 | `permissions.ts` | - |
| AC-05 | Admin | CHAIR, VICE | all | Track catalogue / team | manage | DENY | DENY | VERIFIED | test #6 | `authorization.ts` | - |
| AC-06 | Admin | CHAIR, VICE | - | Student accounts | approve/suspend/reset | DENY | DENY | VERIFIED | tests #6,#25 | `authorization.ts` | - |
| AC-07 | Admin | CHAIR, VICE | all | Scoring settings | read/update | ALLOW | ALLOW | VERIFIED | test #6 | `authorization.ts` | - |
| AC-08 | Admin | CHAIR (allow), VICE (deny) | - | Signatories | update | chair only | matches | VERIFIED | test #26 | `authorization.ts` | - |
| AC-09 | Admin | CHAIR, VICE | - | Supervisor card / instructor evaluations | update / read | ADMIN only | DENY | VERIFIED | test #26 | `authorization.ts` | - |
| AC-10 | Admin | CHAIR, VICE | - | Certificates / hall slots | issue / manage | chair allow, vice deny; slots both | matches | VERIFIED | test #26,#27 | `authorization.ts` | - |
| AC-11 | Staff | INSTRUCTOR | assigned | Own track | view + edit | ALLOW | ALLOW | VERIFIED | test #7 | `authorization.ts` | - |
| AC-12 | Staff | INSTRUCTOR | assigned | Foreign track | view + edit | DENY | DENY | VERIFIED | test #7 | `authorization.ts` | - |
| AC-13 | Staff | INSTRUCTOR | assigned | Track catalogue / team / accounts | manage | DENY | DENY | VERIFIED | test #8 | `authorization.ts` | - |
| AC-14 | Staff | INSTRUCTOR | assigned | Announcements / hall of fame / hall booking | create | ALLOW | ALLOW | VERIFIED | test #9 | `authorization.ts` | - |
| AC-15 | Staff | INSTRUCTOR | none | Certificates | read | deny by default (`[]`) | `[]` | IMPLEMENTED BUT UNVERIFIED | code | `certificates/route.ts` | integration |
| AC-16 | Staff | INSTRUCTOR | assigned | Student record | read | own-track students only | ALLOW/DENY | VERIFIED | test #18 | `authorization.ts` | - |
| AC-17 | Staff | INSTRUCTOR | assigned | Student contact | read | redacted (university e-mail only) | DENY contact | VERIFIED | test #19 | `reports/student/[id]/route.ts` | integration |
| AC-18 | Staff | INSTRUCTOR | assigned | Student report | read | assigned track only | ALLOW `[assigned]`, foreign `[]` | VERIFIED | test #20 | `reports/student/[id]/route.ts` | integration |
| AC-19 | Student | STUDENT | enrolled | Track content (sessions, tasks, attendance, leaderboard) | read | ALLOW | ALLOW | VERIFIED | tests #12,#13 | `authorization.ts`, `permissions.ts` | - |
| AC-20 | Student | STUDENT | enrolled | Foreign track | read | DENY | DENY | VERIFIED | test #12 | `authorization.ts` | - |
| AC-21 | Student | STUDENT | enrolled | Any track | edit | DENY | DENY | VERIFIED | test #12 | `authorization.ts` | - |
| AC-22 | Student | STUDENT | - | Consolidated report | read | DENY | DENY | VERIFIED | test #12 | `permissions.ts` | - |
| AC-23 | Student | STUDENT | - | Own record vs classmate record | read | self only | ALLOW self / DENY classmate | VERIFIED | test #16 | `authorization.ts` | - |
| AC-24 | Student | STUDENT | - | Peer academic detail (rate, bonus, counts) | read | masked | masked | VERIFIED | test #17 | `leaderboard/route.ts` | integration |
| AC-25 | Student | STUDENT | multi | Multi-track content | read | union of enrolled tracks | ALLOW union | VERIFIED | test #13 | `authorization.ts` | - |
| AC-26 | Student | STUDENT | cancelled | Cancelled enrollment | read | deny | DENY | VERIFIED | test #15 | `authorization.ts` | historic retention untested |
| AC-27 | Any | any | - | Schedule | read | scope by trackScope | student=e enrol, instructor=assigned, exec=all | IMPLEMENTED BUT UNVERIFIED (fixed) | live S33 proved the defect | `admin/schedule/route.ts` | integration |
| AC-28 | Any | anon | - | Hall of fame / scoring / schedule | read | require auth | 401/403 | IMPLEMENTED BUT UNVERIFIED | live U2/U3/U1 | 3 route files | integration |
| AC-29 | Staff | INSTRUCTOR | assigned | Task submission | grade | canEdit own track | ALLOW | VERIFIED (policy) | tests #7 | `submissions/grade/route.ts` | - |
| AC-30 | Staff | INSTRUCTOR | assigned | Attendance | write | only students in session track | 400 otherwise | IMPLEMENTED BUT UNVERIFIED | code | `attendance/route.ts` | integration |
| AC-31 | Student | STUDENT | enrolled | Session evaluation | read | enrollment in session track | 403 otherwise | IMPLEMENTED BUT UNVERIFIED | code | `sessions/evaluate/route.ts` | integration |
| AC-32 | Admin | ADMIN | - | ADMIN account | alter via ordinary endpoints | protected | DENY | VERIFIED | test #22 | `authorization.ts` | - |
| AC-33 | Admin | ADMIN | - | Last administrator | alter | only if another approved admin | ALLOW when count>1 else DENY | VERIFIED | test #23 | `authorization.ts` | no endpoint consumes it |
| AC-34 | Admin | ADMIN | - | ADMIN role | assign | admin only | ALLOW/DENY | VERIFIED | test #24 | `authorization.ts` | - |
| AC-35 | All | any | - | Audit trail | read/write | identifiers only, 20+ actions | write helper | IMPLEMENTED BUT UNVERIFIED | tsc + schema | `audit.ts`, `schema.prisma`, routes | DB integration; no read endpoint |
| AC-36 | Public | guest | - | Public catalog (`/api/tracks`, `/api/halls`, `/api/leadership`) | read | explicit publication | 200 | VERIFIED | live U4/U5/U6 | none | policy documented |
| AC-37 | Auth | any | - | Session cookie | issue | HttpOnly, Secure, SameSite, Max-Age | observed | VERIFIED | live Set-Cookie (E4) | none | - |
| AC-38 | Auth | any | - | JWT integrity | verify | HS256, aud, iss, exp | tampered/none/default-secret rejected | VERIFIED | live J1-J3 + source | none | legacy no-pwdHash tokens skip check |
| AC-39 | Auth | any | - | Password change | invalidate sessions | pwdHash mismatch -> null | source | IMPLEMENTED BUT UNVERIFIED | source | none | not live-exercised |
| AC-40 | Auth | anyone | - | Login response messages | prevent enumeration | identical message | identical (E2/E3) | VERIFIED | live | none | registration still leaks (L-07) |
| AC-41 | All | - | - | Registration track ids | validate | 400 on unknown/dup/too many | validated | IMPLEMENTED BUT UNVERIFIED | code | `auth/register/route.ts` | integration |
| AC-42 | All | - | - | Security headers | present | HSTS, XFO, nosniff, RP, PP, COOP/CORP | present; CSP weak | VERIFIED | live H1/H2 | none | CSP hardening |
| AC-43 | All | - | - | CORS | credentials | no `*` + credentials | safe | VERIFIED | live H3-H5 | none | - |
| AC-44 | Admin | ADMIN | - | Scoring GET | read | auth required | fixed | IMPLEMENTED BUT UNVERIFIED | live U1 | `admin/scoring/route.ts` | integration |
| AC-45 | Portal | - | - | Cross-portal role/status sync | - | DB read per request | source | VERIFIED (source) | source | none | no cache layer tested |

**Policy test coverage:** 36/36 documented policy rows exercised (100 % of the permission matrix), 30/30 tests pass.
**Route-level change verification:** 0 executed against a database (all "IMPLEMENTED BUT UNVERIFIED"); 6 of them were
verified **as defects** live before the fix. **Playwright UI:** NOT TESTED (no browser runner in this environment).

---

## 5. Previously reported issues (earlier engagement 2026-12-23) - status in this pass

| Prior finding | This pass |
| --- | --- |
| Default/admin credentials in repo | re-confirmed live (L-01; both `admin@branch.org` and `admin@branch.eelu.edu.eg` work) |
| Login page UI/password-binding bug | NOT RE-TESTED (needs browser) |
| Supabase anon upload / bucket exposure | re-confirmed bucket listing (L-08); upload not re-tested |
| Instructor report PII | deployment partially masked; repo baseline unredacted - fixed in branch |
| Hall of fame / schedule unauth | live now 401; repo baseline had the bug - fixed |
| Account enumeration | login fixed live; registration still leaks (L-07) |
| DB URI in git history | NOT RE-TESTED here (not part of this pass) |

---

## 6. Remaining work / not tested

1. **Route-level/integration tests** with a throwaway PostgreSQL (all "IMPLEMENTED BUT UNVERIFIED" items).
2. **`next build` and `next lint`** (no env/database here).
3. **Playwright UI workflows** (student login, dashboard, admin pages) - not available.
4. **Deployment**: branch is local; no push/deploy. `npx prisma db push` needed for `AuditLog` on the next deploy.
5. **Fix availability bugs L-09** (admin `reports?trackId=ALL` 500, `pending-students?status=PENDING` 500,
   student `DELETE /api/sessions` 500) - not fixed in this pass (source of deployed build differs from repo).
6. **L-08** Supabase bucket: switch to private bucket + signed URLs (needs env keys; not attempted).
7. Optional hardening: CSP without `unsafe-inline/eval`, remove JWT fallback secret, shared rate-limit store,
   minimum password strength, logout token revocation.
8. No claim of absolute security is made; all statuses are evidence-based and current tests are offline.
