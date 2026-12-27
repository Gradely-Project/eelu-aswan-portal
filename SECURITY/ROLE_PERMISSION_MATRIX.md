# Role & Permission Matrix

**Roles:** `ADMIN`, `CHAIR_PERSON`, `VICE_CHAIR`, `INSTRUCTOR` (`HEAD` / `VICE_HEAD` / `CORE_TEAM`), `STUDENT`, `PUBLIC` (unauthenticated)

| Capability / Endpoint | PUBLIC | STUDENT | INSTRUCTOR | VICE_CHAIR | CHAIR_PERSON | ADMIN |
|---|---|---|---|---|---|---|
| `/` public landing, `/verify`, `/api/certificates/verify` | Allow (minimized) | Allow | Allow | Allow | Allow | Allow |
| `/api/tracks`, `/api/leadership` (GET public view) | Allow | Allow | Allow | Allow | Allow | Allow |
| `/api/auth/login`, `/api/auth/register`, `/api/auth/logout` | Allow (rate-limited) | Allow | Allow | Allow | Allow | Allow |
| `/api/auth/me`, `/api/auth/change-password` | 401 | Self | Self | Self | Self | Self |
| `/api/admin/pending-students` (GET) | 401 | 403 | Assigned track (phone/email masked) | All (unmasked) | All (unmasked) | All (unmasked) |
| `/api/admin/pending-students` (DELETE) | 401 | 403 | 403 | 403 | 403 | Allow (non-ADMIN target, atomic tx) |
| `/api/admin/approve-student`, `suspend-student`, `reset-password` | 401 | 403 | 403 | 403 | 403 | Allow (non-ADMIN target) |
| `/api/admin/assign-team` | 401 | 403 | 403 | 403 | 403 | Allow (non-ADMIN target) |
| `/api/admin/instructor-evaluations` | 401 | 403 | 403 | 403 | 403 | Allow |
| `/api/admin/scoring` (GET/POST) | 401 | GET Allow (DEF-003 fixed) | GET Allow | GET Allow | GET Allow | GET/POST Allow |
| `/api/admin/schedule` (GET/POST) | 401 | GET Allow | Assigned track only | All | All | All |
| `/api/halls` (GET) | 401 | Allow (DEF-004 fixed) | Allow | Allow | Allow | Allow |
| `/api/sessions/evaluate` (GET/POST) | 401 | Own / enrolled track POST | Assigned track GET only | All GET | All GET | All GET |
| `/api/submissions` (POST) | 401 | Enrolled track, open deadline | 403 | 403 | 403 | 403 |
| `/api/submissions/grade` (POST) | 401 | 403 | Assigned track | All | All | All |
| `/api/bonus` (POST/DELETE) | 401 | 403 | Assigned track | All | All | All |
| `/api/leaderboard` (GET) | 401 | Enrolled track (peers masked) | Assigned track | All | All | All |
| `/api/leaderboard` (POST anonymous toggle) | 401 | 403 | 403 | 403 | 403 | Allow |
| `/api/reports/track` (GET) | 401 | 403 | Assigned track (no `ALL`) | All | All | All |
| `/api/reports/student/[id]` (GET) | 401 | Self only | Assigned track (contact masked) | All | All | All |
| `/api/certificates` (GET) | 401 | Self only | Assigned track (read-only) | All | All | All |
| `/api/certificates` (POST/DELETE) | 401 | 403 | 403 | 403 | Allow | Allow |
| `/api/hall-of-fame` (GET / POST / DELETE) | 401 | GET filtered | GET/POST assigned track | GET/POST/DELETE | GET/POST/DELETE | GET/POST/DELETE |
| `/api/upload` (POST) | 401 | 403 | Allow (rate-limited) | Allow | Allow | Allow |
| `/admin/*`, `/settings*` (Edge middleware) | Redirect `/login` | Redirect `/dashboard` | Redirect `/dashboard` | Allow | Allow | Allow |

*Note: All role enforcement occurs server-side via `src/lib/permissions.ts` and `src/middleware.ts`; client-side UI hiding is never relied upon as a security boundary.*
