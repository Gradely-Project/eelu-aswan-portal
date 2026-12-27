# IMPLEMENTATION CHANGELOG

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27` (based on `dc2433e`)

All changes are additive or narrow behavioural hardening; no file was deleted, no UI/branding changed.
All edits are revertible with `git revert <commit>` (single commit on the branch).

## New files

| File | Purpose |
| --- | --- |
| `src/lib/authorization.ts` | Central pure authorization policy module (roles, track scope, ownership, admin protection) |
| `src/lib/audit.ts` | `logAudit()` helper (never throws, writes identifiers only) |
| `tests/authorization.test.ts` | 30 synthetic offline policy tests |
| `SECURITY/*.md` (12 files) | Reports requested by the mission |
| `SECURITY/PROGRESS.md` | Progress file maintained during execution |

## Modified files

| File | Change |
| --- | --- |
| `src/lib/permissions.ts` | Refactored to delegate to `authorization.ts`; added `requireRoles`, `requireExecutive`, `requireStaff`; `requireTrackAccess` handles `ALL` through `canViewConsolidatedReport` and normal tracks through `canViewTrack`/`canEditTrack` (same status codes/messages as before) |
| `prisma/schema.prisma` | Added `AuditLog` model (+ 4 indexes); no existing model touched |
| `src/app/api/admin/schedule/route.ts` | GET now requires auth and scopes by `trackScope` (student = enrolled tracks, instructor = assigned track, exec = requested/all) |
| `src/app/api/hall-of-fame/route.ts` | GET returns the 401 when unauthenticated |
| `src/app/api/admin/scoring/route.ts` | GET now requires `requireAdminOrChair()`; POST audit |
| `src/app/api/reports/student/[id]/route.ts` | Instructor scope = assigned track only (`allowedReportTrackIds`); `tracks` list limited; instructor contact redaction (`canSeeStudentContact`) |
| `src/app/api/attendance/route.ts` | POST validates all `studentId`s are STUDENT & enrolled in the session track; POST audit |
| `src/app/api/sessions/evaluate/route.ts` | GET (student) requires enrollment in the session's track |
| `src/app/api/certificates/route.ts` | GET instructor: deny-by-default when `assignedTrackId` is null; POST/DELETE audit |
| `src/app/api/leaderboard/route.ts` | Peer masking adds `attendanceRate`, `attendanceScore`, `bonusList`; POST audit |
| `src/app/api/auth/register/route.ts` | Validate trackIds exist, max 10, unique (used for enrollment create) |
| `src/app/api/auth/login/route.ts` | Audit `LOGIN_FAILURE` / `LOGIN_SUCCESS` |
| `src/app/api/auth/change-password/route.ts` | Audit `PASSWORD_CHANGED` / `PROFILE_UPDATED` |
| `src/app/api/admin/approve-student/route.ts` | Audit `ACCOUNT_APPROVED` / `ACCOUNT_REJECTED` |
| `src/app/api/admin/suspend-student/route.ts` | Audit `ACCOUNT_SUSPENDED` / `ACCOUNT_REACTIVATED` |
| `src/app/api/admin/reset-password/route.ts` | Audit `PASSWORD_RESET` |
| `src/app/api/admin/assign-team/route.ts` | Audit `TRACK_TEAM_ASSIGNED` (update + create) / `TRACK_TEAM_REMOVED` |
| `src/app/api/tracks/route.ts` | Audit `TRACK_CREATED` / `TRACK_UPDATED` / `TRACK_DELETED` |
| `src/app/api/submissions/grade/route.ts` | Audit `GRADE_UPDATED` |
| `src/app/api/announcements/route.ts` | Audit `ANNOUNCEMENT_CREATED` |
| `src/app/api/admin/signatories/route.ts` | Audit `SIGNATORIES_UPDATED` |
| `src/app/api/admin/supervisor-info/route.ts` | Audit `SUPERVISOR_INFO_UPDATED` |
| `package.json` | Added `"test": "tsx --test tests/authorization.test.ts"` only |

## Behavioural changes that a client could observe

| Change | Before | After | Risk |
| --- | --- | --- | --- |
| `/api/admin/schedule` GET unauthenticated | 200 with all schedules | 401 | intended |
| `/api/admin/schedule` GET as student | all tracks | enrolled tracks only | intended (may reveal the fix; no legit flow lost) |
| `/api/hall-of-fame` GET unauthenticated | 200 / 500 when query error | 401 | intended |
| `/api/admin/scoring` GET as student | 200 | 403 (students do not call this endpoint in the UI - grep shows no client call) | low |
| `/api/sessions/evaluate?sessionId=foreign` as student | 200 empty | 403 | low |
| `/api/reports/student/[id]` instructor view | all tracks + personal e-mail/phone | assigned track only, redacted contact | low |
| `/api/leaderboard` peers | rate + bonusList | zeroed / empty | low (UI already showed zeroed counts) |
| `/api/attendance` POST with non-enrolled studentId | accepted | 400 | low |
| `/api/certificates` GET instructor w/o track | all certs | [] | low |
| `/api/auth/register` bad track id | 500 FK error | 400 validation error | improvement |

## Reversibility

Single commit on a dedicated branch; `git checkout main` restores the baseline untouched.
Database: only additive `AuditLog` table (created by `prisma db push` on the next deploy). Dropping it is safe
(no foreign keys; no existing data references). No existing row was modified.

## Deployment notes (not deployed)

- Deploy requires `npx prisma db push` for the new `AuditLog` model.
- Re-run `npm test`, `npx tsc --noEmit` and a build in a CI with database/env before merging.
- No production deploy was performed.
