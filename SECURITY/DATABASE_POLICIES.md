# DATABASE AND FILE POLICIES

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

Database: PostgreSQL (Supabase) accessed through Prisma. Storage: Supabase Storage bucket `materials` (public objects).

## 1. Row-level protection (application-enforced)

The project uses Prisma (no PostgreSQL RLS policies in the baseline schema). Row filtering is enforced in
the API layer, backed by the central policy module:

| Data domain | Filter | Where |
| --- | --- | --- |
| Record ownership (student) | `studentId = user.id` for students | attendance, tasks, reports, evaluate, certificates |
| Track filtering | `trackId in user's track scope` | sessions, tasks, leaderboard, attendance, reports, schedule, announcements, certificates |
| Course filtering | sessions/tasks are always looked up by id then gated by their `trackId` | `requireTrackAccess(session.trackId)` / `task.trackId` |
| Branch filtering | single branch deployment (no branch column) | NOT APPLICABLE |
| Restricted academic records | student report / attendance / grades | `allowedReportTrackIds` + `canViewStudentRecord` |
| Administrative records | pending-students (staff only; instructors filtered) | route + `canViewStudentDirectory` |
| Confidential documents | contact masking, redaction | `canSeeStudentContact` |
| Private file storage | upload path `materials/<16-byte random>_<name>` | `/api/upload` |
| Authorized downloads | objects are public in the bucket (see limitation) | Supabase public object URL |
| Temporary file links | NOT APPLICABLE (no signed URLs implemented) | - |
| Data minimization | audit log stores identifiers only; instructor reports redacted | `src/lib/audit.ts` |

## 2. Inserted / updated constraints (defensive, this branch)

1. **Attendance record integrity** - `POST /api/attendance` now verifies every `studentId` is a `STUDENT`
   enrolled in the session's track before upserting (prevents cross-track or arbitrary-user attendance rows).
2. **Registration track integrity** - `POST /api/auth/register` validates every chosen `trackId` exists and
   limits shape (`<= 10` unique ids) instead of hitting an FK violation (previously 500).
3. **AuditLog model** (`prisma/schema.prisma`):
   - `id, actorId?, actorRole?, action, resourceType, resourceId?, outcome, metadata?, createdAt`
   - indexes: `actorId`, `action`, `createdAt`, `(resourceType, resourceId)`
   - no FKs so deleting a user never removes the audit trail.
   - metadata is a small JSON string (<= 1000 chars) with no credentials, tokens or personal data.
4. No existing relationships or table columns were removed or renamed.
5. No production data was modified (local tests, no DB connection).

## 3. Row-level security (optional DDL, not applied)

The prompt asks for RLS "where supported". Supabase supports RLS but the application connects with a privileged
Prisma role, so RLS would not apply to Prisma queries unless a second (restricted) role is used.
Suggested, reversible SQL (not applied, attached for future use):

```sql
-- prisma/migrations/20261227_audit_log/migration.sql (idempotent, reversible)
CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "actorId" TEXT,
  "actorRole" TEXT,
  "action" TEXT NOT NULL,
  "resourceType" TEXT NOT NULL,
  "resourceId" TEXT,
  "outcome" TEXT NOT NULL DEFAULT 'SUCCESS',
  "metadata" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS "AuditLog_actorId_idx" ON "AuditLog"("actorId");
CREATE INDEX IF NOT EXISTS "AuditLog_action_idx" ON "AuditLog"("action");
CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");
CREATE INDEX IF NOT EXISTS "AuditLog_resourceType_resourceId_idx" ON "AuditLog"("resourceType","resourceId");

-- Rollback:
-- DROP TABLE IF EXISTS "AuditLog";
```

Because the project deploys with `prisma db push`, `AuditLog` is created by `prisma db push` (no migration file required).
The SQL file above can be used if a migration-based flow is preferred.

## 4. File storage policy

| Control | Current state |
| --- | --- |
| Allowed extensions | whitelist (`pdf, doc(x), xls(x), csv, txt, ppt(x), png, jpg, jpeg, webp, zip, rar, 7z, tar, gz`) |
| File name sanitisation | `file.name.replace(/[^a-zA-Z0-9._-]/g, "_")` |
| Object key entropy | 16 random bytes (128 bit) + sanitised name - unguessable |
| Upload authorization | `isStaff` only (staff, incl. instructors) - no track binding |
| Public bucket listing | live: `POST /storage/v1/object/list/materials` with the publishable anon key -> 200 (file names exposed) - see FINAL_SECURITY_REPORT L-06 |
| Public object URL | stored in DB and rendered for students |

## 5. Data-minimisation and retention

- Audit metadata stores only counts/ids/enum values (e.g. `{trackId, records}`, `{score, maxScore}`).
- No e-mails, phone numbers, names, tokens or password hashes are written to the audit log.
- Retention policy for AuditLog: no automatic purge (administrator can archive; new table has no FK so it is safe to prune).
- Student data retention: unchanged (controlled by admin delete / track delete cascade).

## 6. Privileged credentials

- The database connection string (`DATABASE_URL` / `DIRECT_URL`) and `JWT_SECRET` are read from environment
  variables server-side; not exposed in API responses.
- Known risk from a previous report: a leaked Supabase connection string exists in git history; not re-tested here.
- No credentials were added to source, fixtures, tests or docs (the live test credentials are only in the task evidence files).
