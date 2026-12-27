# STUDENT PRIVACY REPORT

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

## 1. Private vs published data

| Data | Classification | Who may read |
| --- | --- | --- |
| Personal profile (name, college, academic year) | Private record | self, executives, assigned-track instructors, classmates via leaderboard (name/college only) |
| Personal email / phone | Contact (private) | self, executives. Instructors: redacted (university e-mail only, phone null). Classmates: masked (`confidential@...`, phone null) |
| Grades (task score / feedback) | Private academic record | self, assigned-track instructor, executives |
| Attendance (status / counts / rate) | Private academic record | self, assigned-track instructor, executives. Classmates: counts/rate masked |
| Assignment submissions | Private academic record | self, assigned-track instructor, executives |
| Instructor feedback | Private academic record | self, assigned-track instructor, executives |
| Private documents (uploaded materials) | Shared course material | authenticated, track-scoped consumers via scoped session list; object key 128-bit random |
| Certificates | Published achievement | self, own-track staff, executives (cert contains studentName/email) |
| Contact information | Private | as e-mail/phone above |
| Account settings (password, phone) | Private | owner only (`change-password`) |
| Academic history | Private record | self, assigned-track instructor, executives |
| Private notifications / announcements | Track audience | announcement audience filter (ALL / STUDENTS_ONLY / STAFF_ONLY) |

## 2. Record-ownership policy (`src/lib/authorization.ts`)

| Policy | ALLOW | DENY |
| --- | --- | --- |
| `canViewStudentRecord(viewer, student)` | admin/chair/vice: any; instructor: student enrolled in assigned track; student: self | instructor + foreign student; student + classmate |
| `allowedReportTrackIds(viewer, student, requested)` | executive: requested/all; instructor: assigned track only; student: own tracks | instructor requesting foreign track -> `[]`; student reading other student -> `[]` |
| `canSeeStudentContact(viewer, student)` | executive, self | instructor (redacted), classmate |
| `canSeePeerAcademicDetail(viewer, targetId)` | self, staff | same-track classmate -> false |
| `canEditOwnAccount(user, ownerId)` | owner (active) | anyone else, inactive owner |

All above are exercised for ALLOW and DENY in `tests/authorization.test.ts` (see AUTOMATED_TEST_RESULTS.md).

## 3. Defects confirmed on the deployed site (2026-12-27)

| ID | Finding | Evidence |
| --- | --- | --- |
| SP-01 | Leaderboard: a student sees classmates' `attendanceRate` (50%, 0%, 50%) and full `bonusList` (2 entries for Ahmed) even though counts were zeroed | `live_matrix.json` S17 / `inspect_out.txt` lines 43-48 |
| SP-02 | Student report (`/api/reports/student/<id>`) for an instructor exposed all tracks of a multi-enrolled student (Cyber attendance shown to AI head) | retry_out.txt I2 |
| SP-03 | Instructor report returned personal e-mail/phone of students; deployment partially masked (phone null) but university e-mail only by accident of the fixture | live I24/WV3; repo baseline had no masking |
| SP-04 | Session evaluation endpoint returned 200 to any student for any session (no enrollment check) | S20 -> 200 |
| SP-05 | Student could read `codeExpiresAt` of attendance session (no check-in code leak: `checkInCode: null`) | S19 -> `checkInCode: null` (good) / `codeExpiresAt` visible (minor) |
| SP-06 | Students receive only own attendance record (`students` length 1) - verified correct | S19 |

## 4. Implemented fixes (repo branch)

1. `GET /api/reports/student/[id]`:
   - instructor results are now scoped to the assigned track only (`allowedReportTrackIds`);
   - `tracks` list is limited to the allowed tracks for non-executives/strangers;
   - contact fields redacted for instructors: `email = universityEmail || "Confidential"`, `phone = null`.
2. `GET /api/leaderboard` student view (peer):
   - `attendanceRate: 0`, `attendanceScore: 0`, `bonusList: []` in addition to existing phone/email/count masking.
3. `GET /api/sessions/evaluate` student: enrollment in the session's track required (403 otherwise).
4. `POST /api/attendance`: records must reference approved-track students (student must be enrolled in the session's track).

## 5. Preserved legitimate behaviour

- Students still see their own full record (`email`, `phone`, attendance, grades, bonus).
- Students still see the leaderboard ordering (`totalScore`, rank, name) of their track.
- Shared course materials, team projects, and published certificates are not hidden.
- Instructor teaching view retains the student's university e-mail (needed for academic contact) but not phone.

## 6. Verified live (2026-12-27) privacy controls that already worked

- `/api/reports/student/<other student>` as student -> 403 (S9) and foreign-track student -> 403 (S10).
- `/api/attendance?sessionId=...` as student returns only 1 student row (self) and `checkInCode: null` (S19).
- `/api/tasks/<id>` as student returns only own submissions (S23 -> 0 submissions).
- `/api/announcements` as student returned only track_web + global announcements (S36).
- `/api/attendance?sessionId=<foreign>` -> 403 (S18).
- Student cannot access `/api/reports/track` (403 S5-S7) or `/api/leaderboard?trackId=foreign` (403 S16).

## 7. Limitations

- Worked from code + HTTP observations only; no browser rendering was used to check UI-level data exposure.
- `Certificate` rows include `studentEmail` and are returned to instructors of the track (intended publications);
  email masking there is out of scope.
- No retention/purge job exists for historical records (`NOT APPLICABLE` in baseline).
