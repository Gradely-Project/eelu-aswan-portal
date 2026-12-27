# WEB CORE TEAM PERMISSIONS

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

The "Web Core Team" is not a separate role: it is an `INSTRUCTOR` account with `trackTeamRole = CORE_TEAM`
assigned to one track (`track_web` for the live fixture `web.core@branch.org`). The role name grants **no**
additional permission - the name alone is not a policy.

## 1. Intended responsibilities (documented from README.md)

- Only inside their assigned track.
- See only students of their track.
- Manage their track's sessions, attendance, tasks and grading.
- Print a report for their track's students.
- No branch-wide, account-management or track-catalogue powers.

## 2. Policy decisions (implemented in `src/lib/authorization.ts`)

| Capability | Policy | ALLOW / DENY for WEB_CORE_TEAM_TEST | Test |
| --- | --- | --- | --- |
| view own track | `canViewTrack` | ALLOW (track_web) | VERIFIED |
| view foreign track | `canViewTrack` | DENY (track_ai, track_cyber) | VERIFIED |
| edit own track (attendance/scores) | `canEditTrack` | ALLOW | VERIFIED |
| edit foreign track | `canEditTrack` | DENY | VERIFIED |
| manage tracks / team | `canManageTracks` / `canManageTrackTeam` | DENY | VERIFIED |
| approve / suspend accounts | `canApproveStudents` / `canChangeAccountStatus` | DENY | VERIFIED |
| reset passwords | `canResetOtherPasswords` | DENY | VERIFIED |
| consolidated report (`ALL`) | `canViewConsolidatedReport` | DENY | VERIFIED |
| instructor evaluation analytics | `canViewInstructorEvaluations` | DENY | VERIFIED |
| scoring settings | `canManageScoring` | DENY | VERIFIED |
| supervisor card | `canManageSupervisorInfo` | DENY | VERIFIED |
| grant ADMIN role | `canAssignAdminRole` | DENY | VERIFIED |
| announcements | `canManageAnnouncements` | ALLOW (route forces own track) | VERIFIED |
| hall of fame nomination | `canNominateHallOfFame` | ALLOW | VERIFIED |
| delete hall of fame | `canDeleteHallOfFame` | DENY | VERIFIED |
| book hall | `canBookHalls` | ALLOW | VERIFIED |
| manage hall slots | `canManageHallSlots` | DENY | VERIFIED |
| certificates | `canCreateCertificates` | DENY | VERIFIED |
| signatories | `canManageSignatories` | DENY | VERIFIED |
| student record: own-track student | `canViewStudentRecord` | ALLOW | VERIFIED |
| student record: foreign-track student | `canViewStudentRecord` | DENY | VERIFIED |
| student contact fields | `canSeeStudentContact` | DENY (redacted view) | VERIFIED |
| report of multi-track student | `allowedReportTrackIds` | ALLOW assigned track only | VERIFIED |
| schedule / sessions / tasks / attendance / leaderboard | `trackScope` | assigned track only | VERIFIED |

## 3. Separation between technical and academic management

| Area | Track team (Core Team) | Executives | Admin |
| --- | --- | --- | --- |
| Website content (announcements, hall of fame, hall booking) | yes, own track | yes, all | yes |
| Track sessions / tasks / grades / attendance | yes, own track | yes, all | yes |
| Student directory | own track only (route filter) | all | all |
| Account management (approve/suspend/reset) | no | no | yes |
| Track catalogue & team assignment | no | no | yes |
| Scoring / signatories / supervisor / certificate issue | no | partial (by role) | yes |

## 4. Live behaviour verified on the deployment (2026-12-27)

- `web.core@branch.org` (`CORE_TEAM`, track_web) `/api/admin/pending-students` -> only the 5 web students.
- `web.core` `/api/tasks` -> only track_web tasks; `/api/tasks?trackId=track_ai` -> 403.
- `web.core` `/api/reports/track?trackId=track_web` -> 200; `?trackId=track_ai` -> 403.
- `web.core` `/api/admin/assign-team` -> 403; `/api/admin/instructor-evaluations` -> 403; `POST /api/tracks` -> 403.
- `web.core` `/api/certificates` -> only own-track certificates (2), read-only.

## 5. Remaining work

- No endpoint distinguishes HEAD / VICE_HEAD / CORE_TEAM today: every `INSTRUCTOR` has identical edit rights.
  This was **not changed** (no documented requirement separates them). If Core Team should be read-only for
  grading/attendance, add a `canGrade` policy and switch the grading routes to it.
- No automated route-level (integration) tests exist for this role yet (see AUTOMATED_TEST_RESULTS.md).
