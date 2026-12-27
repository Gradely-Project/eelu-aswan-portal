# Data Classification

**Project:** EELU Aswan Student Branch Portal

| Tier | Category | Examples in Database / Storage | Authorized Access | Storage & Transport Controls |
|---|---|---|---|---|
| **Tier 1 — Public** | Non-sensitive public institutional info | Track names/descriptions/icons, public leadership portraits (`isVisible: true`), public certificate verification response (`certificateNo`, `studentName`, `trackName`, `issueDate`, `grade`, `trainingHours`, `skills`) | Unauthenticated public | HTTPS, CSP headers, `verify` omits contact & signature data |
| **Tier 2 — Internal** | Operational academic content | Sessions, lecture titles/dates/locations, task descriptions, hall timetables, weekly schedules, announcements | Authenticated users (scoped by role/enrollment) | `branch_session` JWT + Edge middleware + API auth guards |
| **Tier 3 — Confidential (PII)** | Personal & academic student records | Student `email`, `universityEmail`, `universityId`, `phone`, `college`, `academicYear`, attendance records, task submission links/scores/feedback, bonus points, issued certificates, lecture evaluation comments | Self (`STUDENT`), assigned track (`INSTRUCTOR`, masked contact), Executive (`ADMIN`/`CHAIR_PERSON`/`VICE_CHAIR`) | `Cache-Control: private, no-store`, role-based redaction in `pending-students`, `reports/student/[id]`, `leaderboard` |
| **Tier 4 — Restricted / Secrets** | Credentials, keys, signature assets | `User.password` (bcrypt hash), `JWT_SECRET`, `DATABASE_URL`, `DIRECT_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `cert_sig_asset:*` (handwritten signature images) | Server-only / `ADMIN` & `CHAIR_PERSON` (signatures on authorized cert preview only) | Never returned in API JSON; `getCurrentUser()` strips `password`; `.env` excluded from git |
| **Tier 4 — Logs** | Structured security audit logs | Timestamp, event type, `actorId`, `targetUserId`, `role`, `ip`, `reason` | Server logs / Vercel runtime logs | Zero passwords, tokens, session cookies, or raw form bodies logged |
