# ROLE AND PERMISSION INVENTORY (ROLE_PERMISSION_MATRIX)

Project: EELU Aswan - Multi-Portal Educational Management System (`Gradely-Project/eelu-aswan-portal`)
Branch: `security/defensive-access-controls-2026-12-27`
Baseline commit: `dc2433e` (main)
Date: 2026-12-27

## 1. Role inventory (as defined by the application)

The application defines exactly five roles in `prisma/schema.prisma` (`User.role`):

| App role | Meaning | Team sub-role |
| --- | --- | --- |
| `ADMIN` | Main Administrator (Super Admin) | - |
| `CHAIR_PERSON` | Branch Chairperson (executive monitoring) | - |
| `VICE_CHAIR` | Vice Chairperson (executive monitoring) | - |
| `INSTRUCTOR` | Track team member, assigned to one track | `HEAD`, `VICE_HEAD`, `CORE_TEAM` |
| `STUDENT` | Enrolled student | - |

Account status (`User.status`): `PENDING` (not yet activated), `APPROVED`, `SUSPENDED`, `REJECTED` (deactivated).

### Mapping of the requested reference identities to application roles

| Requested identity | Application mapping |
| --- | --- |
| Super Admin | `ADMIN` |
| Branch Admin | `CHAIR_PERSON` / `VICE_CHAIR` (executive leadership) |
| Track Manager | `INSTRUCTOR` + `trackTeamRole = HEAD` |
| Instructor | `INSTRUCTOR` (any team role) |
| Teaching Assistant | `INSTRUCTOR` + `trackTeamRole = CORE_TEAM` |
| Staff | any `INSTRUCTOR` or executive |
| Student | `STUDENT` (`APPROVED`) |
| Guest | unauthenticated (no session) |
| Suspended User | `status = SUSPENDED` |
| Deactivated User | `status = REJECTED` (PENDING = not yet activated) |

### Synthetic local test identities (no passwords in fixtures)

| Fixture id (tests/authorization.test.ts) | Role | Track scope |
| --- | --- | --- |
| `MAIN_ADMIN_TEST` | ADMIN | all tracks |
| `CHAIR_TEST`, `VICE_CHAIR_TEST` | CHAIR_PERSON / VICE_CHAIR | all tracks |
| `WEB_CORE_TEAM_TEST` | INSTRUCTOR + CORE_TEAM | track_web only |
| `WEB_HEAD_TEST` | INSTRUCTOR + HEAD | track_web only |
| `AI_INSTRUCTOR_TEST` | INSTRUCTOR + HEAD | track_ai only |
| `UNASSIGNED_INSTRUCTOR_TEST` | INSTRUCTOR, no track | none |
| `STUDENT_TEST_01` | STUDENT | track_web |
| `STUDENT_SAME_TRACK_02` | STUDENT | track_web |
| `STUDENT_TRACK_A` | STUDENT | track_ai |
| `STUDENT_MULTI` | STUDENT | track_ai + track_web |
| `STUDENT_CANCELLED` | STUDENT, enrollment removed | none |
| `STUDENT_SUSPENDED` / `STUDENT_PENDING` / `STUDENT_REJECTED` | inactive accounts | none |

No production credentials, e-mails, phones or password hashes are stored in the fixtures.

## 2. Documented business requirements (source: README.md)

- **ADMIN**: manage tracks, approve/review student registrations, form each track team (Head / Vice Head / Core Team),
  control leaderboard scoring settings, full portal ownership.
- **CHAIR_PERSON / VICE_CHAIR**: branch-wide monitoring (statistics, attendance, leaderboard) **without** delete or
  team-management powers ("View-Only Monitoring").
- **Track team (Head / Vice Head / Core Team)**: powers confined to their own track only; they see only their track's
  students and manage that track's sessions, attendance, tasks and grading, and can print a report for their track's students.
- **STUDENT**: may enrol in more than one track, browses sessions/materials, submits task solutions, follows own grades and leaderboard rank.
- Deny by default was not assumed before this change. Every undocumented permission was decided explicitly in `src/lib/authorization.ts`.

## 3. Authorization matrix (policy implementation)

Legend: ALLOW / DENY = expected decision implemented in `src/lib/authorization.ts` and enforced through
`src/lib/permissions.ts`. Verification status refers to the offline policy unit tests (`tests/authorization.test.ts`).

| # | Role | Resource | Action | Ownership / membership condition | Policy implementation | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | ADMIN | every track | view | any track | `canViewTrack` | VERIFIED (offline) |
| 2 | ADMIN | every track | edit academic data | any track | `canEditTrack` | VERIFIED (offline) |
| 3 | ADMIN | tracks catalog / team | manage | - | `canManageTracks`, `canManageTrackTeam` | VERIFIED (offline) |
| 4 | ADMIN | student accounts | approve / reject / suspend / reactivate / delete | target not ADMIN | `canApproveStudents`, `canChangeAccountStatus`, `canDeleteAccounts`, `canAlterAccount` | VERIFIED (offline) |
| 5 | ADMIN | passwords | reset other users | target not ADMIN | `canResetOtherPasswords` | VERIFIED (offline) |
| 6 | ADMIN | scoring settings | read + update | - | `canManageScoring` | VERIFIED (offline) |
| 7 | ADMIN | signatories | update | - | `canManageSignatories` | VERIFIED (offline) |
| 8 | ADMIN | supervisor card | update | - | `canManageSupervisorInfo` | VERIFIED (offline) |
| 9 | ADMIN | instructor evaluations | read | - | `canViewInstructorEvaluations` | VERIFIED (offline) |
| 10 | ADMIN | consolidated track report (`ALL`) | read | - | `canViewConsolidatedReport` | VERIFIED (offline) |
| 11 | ADMIN | ADMIN role | assign | - | `canAssignAdminRole` | VERIFIED (offline) |
| 12 | CHAIR_PERSON / VICE_CHAIR | every track | view | any track | `canViewTrack` | VERIFIED (offline) |
| 13 | CHAIR_PERSON / VICE_CHAIR | every track | edit attendance / scores | any track | `canEditTrack` | VERIFIED (offline) |
| 14 | CHAIR_PERSON / VICE_CHAIR | track catalog / team | manage | - | `canManageTracks = false`, `canManageTrackTeam = false` | VERIFIED (offline) |
| 15 | CHAIR_PERSON / VICE_CHAIR | student accounts | approve / suspend / reset | - | ALL DENY | VERIFIED (offline) |
| 16 | CHAIR_PERSON / VICE_CHAIR | scoring settings | update | - | `canManageScoring = true` | VERIFIED (offline) |
| 17 | CHAIR_PERSON / VICE_CHAIR | signatories | update | - | Chair ALLOW, Vice DENY | VERIFIED (offline) |
| 18 | CHAIR_PERSON / VICE_CHAIR | certificates | issue / revoke | - | Chair ALLOW, Vice DENY | VERIFIED (offline) |
| 19 | CHAIR_PERSON / VICE_CHAIR | hall slots | manage | - | ALLOW | VERIFIED (offline) |
| 20 | CHAIR_PERSON / VICE_CHAIR | supervisor card, instructor evaluations | update / read | - | DENY (admin only) | VERIFIED (offline) |
| 21 | INSTRUCTOR | own assigned track | view + edit | `assignedTrackId === trackId` | `canViewTrack`, `canEditTrack` | VERIFIED (offline) |
| 22 | INSTRUCTOR | any other track | view / edit | - | DENY | VERIFIED (offline) |
| 23 | INSTRUCTOR | track catalog / team / accounts | manage | - | DENY (least privilege) | VERIFIED (offline) |
| 24 | INSTRUCTOR | announcements / hall of fame / hall booking | create | own track only (route enforced) | `canManageAnnouncements`, `canNominateHallOfFame`, `canBookHalls` | VERIFIED (offline) |
| 25 | INSTRUCTOR | certificates | read | own track only | route uses `assignedTrackId` (empty when unassigned) | VERIFIED (code + policy) |
| 26 | INSTRUCTOR (unassigned) | anything | any | - | `trackScope = none` | VERIFIED (offline) |
| 27 | STUDENT | enrolled tracks | view | enrollment row required | `canViewTrack` | VERIFIED (offline) |
| 28 | STUDENT | non-enrolled track | view | - | DENY | VERIFIED (offline) |
| 29 | STUDENT | any track | edit | - | `canEditTrack = false` | VERIFIED (offline) |
| 30 | STUDENT | consolidated report (`ALL`) | read | - | DENY | VERIFIED (offline) |
| 31 | STUDENT | own student record | read | `viewer.id === student.id` | `canViewStudentRecord`, `allowedReportTrackIds` | VERIFIED (offline) |
| 32 | STUDENT | another student record (same track) | read | - | DENY | VERIFIED (offline) |
| 33 | STUDENT | peer leaderboard details (attendance rate, bonus list) | read | - | masked (`canSeePeerAcademicDetail = false`) | VERIFIED (offline) |
| 34 | any | any resource | act | `status === APPROVED` | `isActiveAccount` | VERIFIED (offline) |
| 35 | any | ADMIN account | alter via student/team endpoints | protected | `isProtectedAdministrator` | VERIFIED (offline) |
| 36 | ADMIN | another ADMIN (last admin) | alter | only when a second approved admin exists | `canAlterAdministrator` | VERIFIED (offline) |

All rows are evaluated for ALLOW **and** DENY in `tests/authorization.test.ts` (30 tests, 0 failures).

## 4. Permission decisions introduced / clarified by this change

| Decision | Before | After |
| --- | --- | --- |
| Active account requirement | `getCurrentUser` filtered `APPROVED`, but no policy object | `isActiveAccount` in every predicate; inactive accounts receive `trackScope = none` |
| Student schedule visibility | `/api/admin/schedule` returned **every** track's schedule to a student (live-verified) | scoped to enrolled tracks (`trackScope`) |
| Unauthenticated schedule / hall-of-fame / scoring | returns 200 / 200 / 200 | schedule + hall-of-fame require auth (401), scoring requires executive (403/401) |
| Instructor report scope | instructor saw every track of a multi-enrolled student (live-verified) | `allowedReportTrackIds` returns only the assigned track |
| Instructor contact view | personal e-mail + phone exposed | redacted: university e-mail only, phone null (`canSeeStudentContact`) |
| Instructor without track -> certificates | returned **all** certificates | returns `[]` |
| Attendance writes | accepted arbitrary `studentId` | every student must be enrolled in the session's track |
| Session evaluation read | any student could read any session (200 + empty list) | enrollment in the session's track is required (403 otherwise) |
| Leaderboard peer detail | attendanceRate + bonusList leaked | `attendanceRate = 0`, `attendanceScore = 0`, `bonusList = []` for peers |
| Registration track ids | unvalidated (FK error -> 500) | validated against `track` table, max 10 |
| Audit trail | none | `AuditLog` model + `logAudit()` instrumentation |

## 5. What is NOT defined by the application (explicitly out of scope)

- `Branch Admin` as a separate stored role does not exist; it is mapped to executive leadership.
- `Track Manager` / `Teaching Assistant` are not stored roles; they are team sub-roles of `INSTRUCTOR`.
- No separate "Guest" account - guest means unauthenticated.
- There is no runtime endpoint that creates/deletes an ADMIN account or changes the ADMIN role; the
  last-admin guard is therefore a policy-level guard (`canAlterAdministrator`) ready for future admin-management screens.
