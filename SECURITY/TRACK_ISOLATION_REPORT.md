# TRACK ISOLATION REPORT

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

Highest-priority control area. Actual tracks discovered in the live deployment: `track_ai` (Artificial Intelligence),
`track_web` (Web Development), `track_cyber` (Cyber Security), `track_prog` (Programming), `track_market` (Digital Marketing).

## 1. Rules (defined + verified)

| Rule | Policy | Verification |
| --- | --- | --- |
| R1 Students receive only authorized track content | `trackScope(student) = enrolled trackIds` | tests: student scope / multi-track / cancelled |
| R2 Students receive only their own private academic records | `canViewStudentRecord` (self only) | tests: "student may view their own record only" |
| R3 Multi-track students receive the union of their authorized tracks | `trackScope` returns all enrolled ids | test: "multi-track student receives the union ..." |
| R4 Instructors get information relevant to current assignments | `trackScope(instructor) = [assignedTrackId]` | test: instructor scope |
| R5 Track manager operates in assigned scope | `canEditTrack` + `canViewTrack` | test: "instructor (Web Core Team) only sees and edits the assigned track" |
| R6 Enrollment changes update authorization | `trackScope` derives from `user.enrollments` per request | test: "enrollment change updates the student track scope" |
| R7 Instructor reassignment updates permissions | `trackScope` derives from `user.assignedTrackId` per request | test: "instructor reassignment updates permissions immediately" |
| R8 Cancelled enrollment follows retention rules | empty enrollment -> scope `{kind:"tracks",trackIds:[]}`, no access | tests: cancelled enrollment |
| R9 Track-specific announcements reach only their audience | route query: `trackId in [null, ...enrolled]`, audience filter | source + live (`/api/announcements` for student only returned track_web) |
| R10 Reports and exports respect isolation | `allowedReportTrackIds`, `requireTrackAccess`, `trackScope` | tests: report scoping; live leak L-04 fixed in repo |
| R11 Dashboard statistics respect scope | `requireTrackAccess(trackId)`; schedule/track report scoped | source + live (student `/api/reports/track` -> 403) |
| R12 Public content follows explicit publication policy | public: `/api/tracks`, `/api/halls`, `/api/leadership` (read-only listings) | live: 200 without auth; documented in FINAL_SECURITY_REPORT |
| R13 Shared resources follow explicit sharing rules | hall booking is branch-wide by design | source |
| R14 Cached track-specific content is scoped | API responses either per-user or `Cache-Control: no-store` (leaderboard) | source: `/api/leaderboard` no-store; `/api/tracks` no-store; default Vercel cache for pages `max-age=0` |
| R15 Historical academic records follow access & retention | student records scoped by enrollment rows (current enrollment list) | IMPLEMENTED BUT UNVERIFIED for historic-cancelled cases |

## 2. Authorization policies per resource family

| Resource family | Endpoint(s) | Scope mechanism |
| --- | --- | --- |
| Track dashboards / stats | `/api/reports/track`, `/api/reports/student/[id]` | `requireTrackAccess`, `allowedReportTrackIds` |
| Student directories | `/api/admin/pending-students` | instructor filter `enrollments.some(trackId=assigned)` |
| Course materials / sessions | `/api/sessions`, `/api/attendance` | `trackScope` / `requireTrackAccess(session.trackId)` |
| Assignments | `/api/tasks`, `/api/tasks/[id]` | `requireTrackAccess(task.trackId)` |
| Assignment submissions | `/api/tasks/[id]`, `/api/submissions/grade` | student sees own only; grade via track-access canEdit |
| Grades | `/api/submissions/grade`, `/api/reports/*` | `canEditTrack` |
| Attendance | `/api/attendance` (GET/POST) | `requireTrackAccess(session.trackId)` + enrollment validation (new) |
| Certificates | `/api/certificates` | instructor -> `assignedTrackId`; student -> own; exec -> all |
| Projects / teams / competitions | represented by `bonusPoints` / Hall of Fame | `requireTrackAccess` (bonus), hall-of-fame filter |
| Announcements / notifications | `/api/announcements` | query filter by enrollment/assignment (source) |
| Schedules | `/api/admin/schedule` | `trackScope` (new; was unscoped for students) |
| Rankings | `/api/leaderboard` | `requireTrackAccess(trackId)` |
| Reports / exports | `/api/reports/track?trackId=ALL` | `canViewConsolidatedReport` (executive only) |
| Uploaded files | `/api/upload` | staff-only upload; object key unguessable (128-bit) |
| Search results | client-side filters over scoped API responses | derived from above |
| Dashboard statistics | `/api/reports/track`, `/api/leaderboard` | scoped as above |

## 3. Defects found on the deployed site (verified 2026-12-27) and fixed in this branch

| ID | Defect | Evidence (live) | Fix |
| --- | --- | --- | --- |
| TI-01 | `GET /api/admin/schedule` was unauthenticated and unscoped: a web-only student received the **AI track** schedule (`Python`, Monday 6PM) | `live_matrix.json` S33 -> 200, `trackId: track_ai` | `requireAuth` + `trackScope` |
| TI-02 | Instructor student report leaked the **Cyber Security** attendance of a multi-track AI student | I2: `attendanceHistory` includes "Cyber Security:Session 1 Cyber" | `allowedReportTrackIds` |
| TI-03 | Student could call `GET /api/sessions/evaluate?sessionId=<other track session>` -> 200 (no enrollment check) | S20 -> 200 `{"evaluations":[],"evaluation":null}` | enrollment check added; now 403 |
| TI-04 | `GET /api/certificates` for an instructor with `assignedTrackId = null` returned **all** certificates | source (`whereClause = {}`) | deny-by-default `[]` |
| TI-05 | `POST /api/attendance` accepted arbitrary `studentId` (cross-track attendance writes possible) | source | validate every student is enrolled in the session track |
| TI-06 | Student `/api/admin/schedule` had no auth check in repo baseline (live had been patched separately) | source vs live | unified policy in both |

## 4. Non-regressions preserved

- Multi-track students still receive the union of their tracks.
- Chair/Vice/Admin keep their branch-wide view (no legitimate cross-track relationship removed).
- Instructors keep edit rights for their own track (previously `canEdit = true` for all instructors of the track).
- Public catalog endpoints (`/api/tracks`, `/api/halls`, `/api/leadership`) remain public.

## 5. Remaining gaps

| Gap | Status |
| --- | --- |
| Track-scoped announcement filtering is a query parameter approach; no unit test for it (needs DB) | NOT TESTED (integration) |
| `/api/upload` is not tied to a track (any instructor can upload; object is public via Supabase URL) | IMPLEMENTED (baseline) / NOT TESTED |
| `/api/sessions` GET student branch enrollment check on requested `trackId` | verified live 403 (source baseline already correct) |
| Cached (edge) authorization state after role change | VERIFIED source: every request reads role/status from DB via `getCurrentUser` |
| Track "manager" role beyond HEAD | NOT APPLICABLE (no separate stored role) |
