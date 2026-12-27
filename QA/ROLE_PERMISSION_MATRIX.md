# EELU Aswan — Role & Permission Verification Matrix

**Verification Method:** Real HTTP requests across 7 independent session contexts (`unauth`, `admin`, `chair`, `viceChair`, `instructor`, `student1`, `student2`) + isolated Playwright Chromium browser contexts (`default` Admin vs `--isolated-context=student-qa`).

| Test / Capability | Unauth | STUDENT | INSTRUCTOR | VICE_CHAIR | CHAIR_PERSON | ADMIN | Verified Status |
|---|---|---|---|---|---|---|---|
| `GET /dashboard`, `/tasks`, `/sessions`, `/attendance`, `/halls`, `/certificates`, `/leaderboard`, `/report` | `307 -> /login` | `200` (Own Scope) | `200` (Assigned Track) | `200` | `200` | `200` | **PASS** |
| `GET /settings` *(Fixed in `DEF-002`)* | `307 -> /login` | `307 -> /dashboard` | `307 -> /dashboard` | `200` | `200` | `200` | **PASS** *(Retested)* |
| `GET /admin/students`, `/admin/teams`, `/admin/tracks`, `/admin/leadership` | `307 -> /login` | `307 -> /dashboard` | `307 -> /dashboard` | Exec / Admin-only client redirect | Exec / Admin-only client redirect | `200` | **PASS** |
| `GET /api/admin/scoring` *(Fixed in `DEF-003`)* | `401` | `200` (Read) | `200` (Read) | `200` | `200` | `200` | **PASS** *(Retested)* |
| `POST /api/admin/scoring` | `401` | `403` | `403` | `200` | `200` | `200` | **PASS** |
| `GET /api/halls` *(Fixed in `DEF-004`)* | `401` | `200` | `200` | `200` | `200` | `200` | **PASS** *(Retested)* |
| `POST /api/tracks` / `PATCH /api/tracks` / `DELETE /api/tracks` | `401` | `403` | `403` | `403` | `403` | `200` | **PASS** |
| `POST /api/leadership` / `PUT` / `DELETE` | `401` | `403` | `403` | `403` | `403` | `200` | **PASS** |
| `GET /api/leadership?includeHidden=true` | Hidden filtered | Hidden filtered | Hidden filtered | Hidden filtered | Hidden filtered | Includes Hidden | **PASS** |
| `POST /api/certificates` (Single & Batch) | `401` | `403` | `403` | `403` | `200` | `200` | **PASS** |
| `POST /api/admin/supervisor-info` | `401` | `403` | `403` | `403` | `403` | `200` | **PASS** |
| `POST /api/announcements` | `401` | `403` | `200` (Own Track) | `200` | `200` | `200` | **PASS** |
| Horizontal IDOR: `GET /api/reports/student/<otherStudentId>` | `401` | `403` | `403` (Other Track) | `200` | `200` | `200` | **PASS** |
| Horizontal Track Isolation: `POST /api/tasks` on unassigned track | `401` | `403` | `403` | `200` | `200` | `200` | **PASS** |
| Mass Assignment on `POST /api/auth/register` (`role: ADMIN`, `status: APPROVED`) | Ignored (`STUDENT`/`PENDING`) | N/A | N/A | N/A | N/A | N/A | **PASS** |
| Cross-Origin CSRF (`Origin: https://evil-attacker.example`) | `403` | `403` | `403` | `403` | `403` | `403` | **PASS** |
| UI Navigation Hygiene (`Settings` gear hidden for Student; zero `Main Website` button) | N/A | Verified in Playwright | Hidden | Visible | Visible | Visible | **PASS** |
