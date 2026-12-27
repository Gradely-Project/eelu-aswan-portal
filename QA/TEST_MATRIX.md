# EELU Aswan — Master QA Test Matrix (Final Results)

**Status Legend:** `PASS` | `FAIL` | `BLOCKED` | `NOT TESTED` | `NOT APPLICABLE`

| Test ID | Phase | Portal | Module / Feature | Actor Role | Final Status | Severity / Fix |
|---|---|---|---|---|---|---|
| `TC-DB-01` | Phase 4 | Shared DB | Production Read-Only Integrity Audit (`audit-db-consistency.ts`) | System | **PASS** | `DEF-001` (P2 pooler note) |
| `TC-DB-02` | Phase 4 | Shared DB | Isolated QA DB Post-CRUD Integrity & Zero Orphans Audit | System | **PASS** | — |
| `TC-AUTH-01` | Phase 2 | Public / All | Multi-role login, HttpOnly cookie, `/api/auth/me`, bad password 401 | All Roles | **PASS** | — |
| `TC-AUTH-02` | Phase 2/6 | Public | Pending student blocked at login (`403`) | `STUDENT` | **PASS** | — |
| `TC-AUTH-03` | Phase 2 | Student | Account Settings phone update persistence | `STUDENT` | **PASS** | — |
| `TC-XP-01` | Phase 3 | Public → Admin → Student | Signup → Pending → Approve → Login → Suspend (`403`) → Delete | Multi-Role | **PASS** | — |
| `TC-XP-02` | Phase 3 | Admin → Public | Track Create/Update (icon, color, duration, `registrationOpen=false`) → Delete | `ADMIN` → Public | **PASS** | — |
| `TC-XP-03` | Phase 3 | Admin → Public | Leadership Board Create/Photo/Hide (`isVisible=false`) → Public Exclusion → Delete | `ADMIN` → Public | **PASS** | — |
| `TC-XP-04` | Phase 3 | Admin → Staff | Instructor Track Scope Isolation (`web.head@branch.org`) | `INSTRUCTOR` | **PASS** | — |
| `TC-XP-05` | Phase 3 | Staff ↔ Student | Task Create → Submit → Bounds Reject → Grade `42/50` → Student & Leaderboard Sync | `INSTRUCTOR` ↔ `STUDENT` | **PASS** | — |
| `TC-XP-06` | Phase 3 | Staff ↔ Student | Session + Material XSS Block + Live 6-Digit QR Check-In → Register & Leaderboard Sync | `INSTRUCTOR` ↔ `STUDENT` | **PASS** | — |
| `TC-XP-07` | Phase 3 | Admin → Staff/Student | Announcement Audience Targeting (`STAFF_ONLY` vs `STUDENTS_ONLY`) | Multi-Role | **PASS** | — |
| `TC-XP-08` | Phase 3 | Admin → Student → Public | Batch Certificates, Privacy Isolation, Frozen Signatory Immutability, `/verify`, Revoke | Multi-Role | **PASS** | — |
| `TC-XP-09` | Phase 3 | Admin → Portal | Platform Settings (`ScoreSetting` & `supervisor_card`) → Leaderboard & Footer API | `ADMIN` → `STUDENT` | **PASS** | — |
| `TC-XP-10` | Phase 3 | Staff Halls | Hall Slot Create → Book → Conflict Block → Release → Delete | `ADMIN` / `INSTRUCTOR` | **PASS** | — |
| `TC-BIZ-01` | Phase 5 | Shared | Leaderboard Recalculation on Task Grade, Attendance Check-In, and `ScoreSetting` Change | `ADMIN` / `STUDENT` | **PASS** | — |
| `TC-BIZ-02` | Phase 5 | Tasks | Score Bounds Validation (`-5` & `75 > 50` rejected `400`) | `INSTRUCTOR` | **PASS** | — |
| `TC-BIZ-03` | Phase 5 | Attendance | Invalid 6-digit Check-In Code Rejection (`400`) & Register Sync | `STUDENT` | **PASS** | — |
| `TC-BIZ-04` | Phase 5 | Certificates | Frozen Signatory Immutability After Global Signatory Update | `ADMIN` | **PASS** | — |
| `TC-BIZ-05` | Phase 5 | Sessions | Session Evaluation Rating Duplicate Prevention | `STUDENT` | **NOT TESTED** | Out of current run scope |
| `TC-RBAC-01` | Phase 6 | Edge Middleware | Unauth `307 -> /login` on ALL 13 Protected Pages including `/settings` | Unauth | **PASS** | `DEF-002` (P1) Fixed & Retested |
| `TC-RBAC-02` | Phase 6 | Backend APIs | Vertical Privilege Escalation Matrix + Unauth `/api/admin/scoring` & `/api/halls` `401` | All 6 Actors | **PASS** | `DEF-003`, `DEF-004` (P1) Fixed & Retested |
| `TC-RBAC-03` | Phase 6 | Horizontal Isolation | Student IDOR (`403`) & Instructor Cross-Track Write (`403`) | `STUDENT` / `INSTRUCTOR` | **PASS** | — |
| `TC-RBAC-04` | Phase 6 | Security | Mass Assignment Ignored on `/register` + Cross-Origin CSRF `403` | Unauth / Admin | **PASS** | — |
| `TC-RBAC-05` | Phase 6 | UI Nav | Profile Dropdown Hygiene, Zero `Main Website`, Role-Scoped `Settings` Gear & `Admin` Tab | `ADMIN` & `STUDENT` | **PASS** | Playwright Isolated Context |
| `TC-EDGE-01` | Phase 7 | Validation | `javascript:` XSS URL Rejection & Empty Required Field `400` Validation | `ADMIN` | **PASS** | — |
| `TC-EDGE-02` | Phase 7 | Concurrency | Parallel Dual-Client Race Condition Stress | Multi-Role | **NOT TESTED** | Out of current run scope |
| `TC-UI-01` | Phase 8 | Public | Homepage & `/register` Light/Dark Contrast (`Register →` `rgb(7, 22, 41)`), Zero Legacy 3D Leaders | Public | **PASS** | Playwright Chromium |
| `TC-UI-02` | Phase 8 | Portals | Desktop (`1440×900`) & Mobile (`390×844`) Zero Overflow & Zero Console Errors | `ADMIN` & `STUDENT` | **PASS** | Playwright Chromium |
| `TC-UPLOAD-01` | Phase 7/8 | Storage | Live Supabase Storage Bucket Upload (`/api/upload`) | `ADMIN` | **BLOCKED** | Isolated from prod bucket |
| `TC-BROWSER-CROSS` | Phase 8 | Browsers | Firefox & WebKit Cross-Browser Sweep | Public | **BLOCKED** | Only Chromium installed in `playwright-cli` |
| `TC-STF-11` | Phase 2 | Schedules | `/schedules` Weekly Schedule CRUD UI | `ADMIN` | **NOT TESTED** | Out of current run scope |
