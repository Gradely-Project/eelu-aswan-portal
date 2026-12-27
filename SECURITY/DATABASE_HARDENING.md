# Database Hardening Guide

**ORM:** Prisma 6.4.1  
**Production Database:** Supabase PostgreSQL  
**Local QA Database:** Isolated SQLite (`file:./sec-audit.db`, never committed, deleted after tests)

## 1. Verified Protections
- **Parameterized Queries:** Pattern scan across all `src/**/*.ts` and `src/**/*.tsx` confirmed **zero** `$queryRaw`, `$executeRaw`, or string-interpolated SQL statements. All database reads/writes use Prisma ORM parameterized builders.
- **Atomic Deletion Transaction:** `DELETE /api/admin/pending-students` now executes all 7 cascading deletions (`attendanceRecord`, `taskSubmission`, `bonusPoint`, `trackEnrollment`, `sessionEvaluation`, `certificate`, `user`) inside a single `prisma.$transaction([...])`, preventing orphaned partial deletes on transient errors.
- **In-Memory Field Minimization:** `POST /api/admin/schedule` now selects only `{ id, email }` on `enrollments.user` instead of loading full `User` records (including password hashes) into memory.
- **Connection Hygiene:** `src/lib/prisma.ts` reuses a global singleton `PrismaClient` in development and restricts production logs to `["error"]` (preventing query/parameter leakage in logs).
- **Admin Self-Protection:** `approve-student`, `suspend-student`, `reset-password`, `assign-team`, and `pending-students` `DELETE` explicitly prevent altering or deleting `ADMIN` accounts via student endpoints.

## 2. Pending Infrastructure Action (`DEF-001` — P2)
- **Observation:** Previous QA run against Supabase Session Pooler (`port 5432`, `pool_size: 15`) observed `FATAL: (EMAXCONNSESSION)` under 7 concurrent Prisma queries.
- **Required Configuration (Vercel Environment Variables — Manual Operator Action):**
  - `DATABASE_URL`: Supabase **Transaction Pooler** (`port 6543`) with `?pgbouncer=true&connection_limit=1`
  - `DIRECT_URL`: Supabase **Direct Connection** (`port 5432`) for schema push/migrations only.
- **Updated Template:** `.env.example` documents this exact connection string pattern with placeholders only.

## 3. Low-Priority Recommendations
- Convert `GET /api/reports/student/[id]` from `include` to explicit `select` omitting `password` (`PRV-04`).
- Review Supabase Row Level Security (RLS) policies on all tables to ensure the public `anon` key cannot query Prisma-managed tables directly via PostgREST.
