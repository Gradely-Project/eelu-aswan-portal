# Audit Logging Policy

**Implementation:** `src/lib/securityLog.ts`

## 1. Format & Levels
Structured single-line JSON emitted to server stdout/stderr (captured by Vercel Runtime Logs):
```json
{
  "level": "SECURITY_INFO | SECURITY_WARN",
  "timestamp": "2026-12-27T00:00:00.000Z",
  "event": "<EVENT_TYPE>",
  "actorId": "...",
  "targetUserId": "..."
}
```
- `SECURITY_INFO` (`console.info`): normal authenticated lifecycle & administrative actions.
- `SECURITY_WARN` (`console.warn`): failures, denials, rate limits, destructive actions, and blocked uploads.

## 2. Event Catalog
| Event | Level | Trigger Location | Recorded Fields (No Secrets) |
|---|---|---|---|
| `LOGIN_SUCCESS` | INFO | `POST /api/auth/login` | `userId`, `role`, `ip` |
| `LOGIN_FAILED` | WARN | `POST /api/auth/login` | `ip`, `email`, `attempts` |
| `LOGIN_RATE_LIMITED` | WARN | `POST /api/auth/login` | `ip`, `email`, `attempts` |
| `LOGOUT` | INFO | `POST /api/auth/logout` | timestamp |
| `REGISTER_RATE_LIMITED` | WARN | `POST /api/auth/register` | `ip` |
| `PASSWORD_CHANGED` | INFO | `POST /api/auth/change-password` | `userId`, `role` |
| `PASSWORD_RESET` | INFO | `POST /api/admin/reset-password` | `actorId`, `targetUserId` |
| `STUDENT_STATUS_CHANGED` | INFO | `POST /api/admin/approve-student`, `suspend-student` | `actorId`, `targetUserId`, `newStatus` |
| `STUDENT_DELETED` | WARN | `DELETE /api/admin/pending-students` | `actorId`, `targetUserId` |
| `ROLE_CHANGED` | INFO | `POST /api/admin/assign-team` | `actorId`, `targetUserId`, `newRole`, `trackTeamRole`, `trackId`, `action` |
| `CERT_ISSUED` | INFO | `POST /api/certificates` | `actorId`, `trackId`, `count` |
| `CERT_REVOKED` | WARN | `DELETE /api/certificates` | `actorId`, `certificateId` |
| `FORBIDDEN_ADMIN_ACCESS` | WARN | `src/middleware.ts`, `src/lib/permissions.ts` | `userId`/`role`, `pathname` |
| `CSRF_BLOCKED` | WARN | `src/middleware.ts` | `pathname`, `origin`, `expectedHost` |
| `UPLOAD_BLOCKED` | WARN | `POST /api/upload` | `userId`, `reason`, `size`/`mimeType`/`ext` |
| `UNAUTHORIZED_ACCESS` / `CHECKIN_RATE_LIMITED` / `CONFIG_UPDATED` | WARN/INFO | Available in `SecurityEventType` | Wire into additional settings routes as needed |

## 3. Prohibited Log Data
Never log: plaintext passwords, bcrypt hashes, `branch_session` cookies, JWT tokens, `JWT_SECRET`, `DATABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, or base64 signature assets.

## 4. Retention Recommendation
Vercel Hobby retains runtime logs briefly; for long-term academic compliance, forward structured JSON logs to a dedicated log drain (e.g., Axiom, Better Stack, or Datadog) or persist privileged actions to a dedicated immutable `AuditLog` database table during the next schema maintenance window.
