# REGRESSION REPORT

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

## 1. Baseline facts (before any modification)

| Item | Result |
| --- | --- |
| Repository state | `main` @ `dc2433e`, clean clone (no local changes) |
| Existing automated tests | none (`tests/` did not exist, no `test` script in `package.json`) |
| Type check before change | not recorded (node_modules absent before install) |
| Live baseline probes | 176 HTTP probes against the deployed app (read-only) - see `live_matrix.json` |

Because no functional tests existed, the baseline of the functional contract is the documented behaviour in
README.md + the live probe matrix.

## 2. Post-change checks executed

| Check | Command | Result | Status |
| --- | --- | --- | --- |
| Policy unit tests | `npm test` | 30 pass / 0 fail, exit 0 | VERIFIED |
| TypeScript | `npx tsc --noEmit` | exit 0 | VERIFIED |
| Prisma schema | `npx prisma validate` (dummy env) | valid | VERIFIED |
| Prisma client generation | `npx prisma generate` | success | VERIFIED |
| Dependency install | `npm ci` | 437 packages | VERIFIED |
| Next.js build | `next build` | not executed (needs env/DB) | NOT TESTED |
| Lint | `next lint` | not executed | NOT TESTED |
| UI / Playwright flows | not available in this environment | | NOT TESTED |

## 3. Functional regression review (by inspection)

| Existing legitimate behaviour | Preserved? | How |
| --- | --- | --- |
| Student sees sessions/tasks of enrolled tracks | yes | `requireTrackAccess` unchanged for enrolled track |
| Student sees own report, grades, attendance, leaderboard | yes | `allowedReportTrackIds` includes all own tracks; self = all |
| Multi-track student keeps union | yes | `trackScope` returns all enrollment ids |
| Chair/Vice see everything | yes | `trackScope` -> `all`, `canEditTrack` -> true |
| Admin keeps all powers | yes | `isAdmin` short-circuits all policies |
| Instructor keeps own-track edit | yes | `canEditTrack` -> assigned track |
| Instructor reports for own-track students | yes | `allowedReportTrackIds` -> `[assigned]` |
| Instructor sees student e-mail for academic contact | changed intentionally | university e-mail only (no personal e-mail/phone) |
| Leaderboard order and total score for students | yes | score computation untouched; masking only fields previously masked group |
| Announcements audience logic | untouched | |
| Public endpoints `/api/tracks`, `/api/halls`, `/api/leadership` | untouched | still public |
| Hall of fame / scoring UI calls | unchanged shape | response shapes unchanged (same keys, values masked only for peers) |
| Certificates for executives / students / instructors with track | yes | only null-track instructor path changed to `[]` |
| Hall of Fame unauth access | intentionally now 401 | was a defect (repo baseline returned all items when `requireAuth` error ignored) |
| Schedule for exec/chair/instructor | yes | exec filters by requested, instructor own track, chair sees all |

## 4. Changes whose regression surface could not be exercised locally

- `POST /api/attendance` validation could reject a previously-accepted write for a student who is enrolled but
  `status != APPROVED` **only if** such a record existed. Live attendance list only lists `APPROVED` students,
  so normal flows are unaffected. Status: IMPLEMENTED BUT UNVERIFIED.
- `GET /api/admin/schedule` student view narrowing: any UI widget that intentionally displayed other tracks'
  schedules to a student would now be empty. The UI reads the endpoint per track - low risk. IMPLEMENTED BUT UNVERIFIED.
- `GET /api/admin/scoring` now 403 for students; grep across `src/` shows no client fetch of this path. Low risk.
- `POST /api/auth/register` invalid track IDs now 400 instead of 500. Improvement.
- Audit logging adds one DB insert per mutation (caught errors never block the response). Low risk.

## 5. Reversibility

- Single commit, dedicated branch; no existing row or schema field was modified.
- Only additive schema (`AuditLog`).
- If a regression is found: `git revert` the single commit (or drop the branch). No data migration rollback needed.
