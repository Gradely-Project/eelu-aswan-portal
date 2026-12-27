# Data Privacy Report

**Project:** EELU Aswan Student Branch Portal

## 1. Existing Privacy Controls
- **Password hash protection:** `getCurrentUser()` in `src/lib/auth.ts` now strips `password` before returning user objects to API routes or Server Components.
- **Public verification minimization:** `GET /api/certificates/verify` returns only `certificateNo`, `studentName`, `trackName`, `certificateType`, `ribbonText`, `academicYear`, `issueDate`, `grade`, `trainingHours`, and `skills` — zero emails, phone numbers, university IDs, or signature image assets.
- **Peer privacy masking (`GET /api/leaderboard`):** When a `STUDENT` queries the leaderboard, classmates' `phone`, `email`, and attendance counts are masked. When `leaderboard_anonymous_mode` is enabled, classmates' names, colleges, and academic years are also replaced with `Participant #N`.
- **Instructor PII redaction (`GET /api/admin/pending-students` & `GET /api/reports/student/[id]`):** `INSTRUCTOR` users receive `phone: null` and university email only (never personal Gmail/WhatsApp).
- **Private cache headers:** `Cache-Control: private, no-store, no-cache, must-revalidate` enforced on `/api/auth/me`, `/api/admin/pending-students`, `/api/admin/instructor-evaluations`, and `/api/reports/track` to prevent shared CDN/browser caching of PII.
- **Log hygiene:** `logSecurityEvent()` never records passwords, session JWTs, or raw request payloads.

## 2. Residual Privacy Considerations (Documented, Non-Breaking)
| ID | Observation | Location | Recommendation | Priority |
|---|---|---|---|---|
| PRV-01 | `bonusList` (containing `reason` and `awardedBy`) is still included for peer entries in `GET /api/leaderboard` when `user.role === "STUDENT"` | `src/app/api/leaderboard/route.ts` | Clear `bonusList: []` for peer entries in student responses if not needed by UI | P2 |
| PRV-02 | `GET /api/leaderboard` returns peer `phone`/`email` to `INSTRUCTOR` role, whereas `pending-students` masks them | `src/app/api/leaderboard/route.ts` | Align `INSTRUCTOR` contact masking across leaderboard and directory endpoints | P2 |
| PRV-03 | `GET /api/sessions/evaluate` returns `studentName` and `studentEmail` to `INSTRUCTOR` users for their own track | `src/app/api/sessions/evaluate/route.ts` | Consider making instructor-facing session feedback anonymous (`studentName: null`, `studentEmail: null`) while retaining attribution for `ADMIN` | P2 |
| PRV-04 | `GET /api/reports/student/[id]` fetches full `User` row (including `password`) via `include` before mapping safe fields | `src/app/api/reports/student/[id]/route.ts` | Replace `include` with explicit `select` omitting `password` | P3 |
| PRV-05 | `POST /api/auth/login` logs `email` on failed attempts | `src/app/api/auth/login/route.ts` | Acceptable for anti-abuse audit, or hash/mask email prefix in high-privacy deployments | P3 |
