# EELU Aswan — Database & Data Integrity Report

**Audit Tool:** `.agents/skills/database-consistency/scripts/audit-db-consistency.ts`  
**Date:** 2026-12-27

## 1. Production Supabase Baseline Audit (Strictly Read-Only — Zero Writes)
Executed sequentially against production PostgreSQL (`Supabase`) to verify real production data health without touching a single row:

| Entity / Check | Row Count | Violations | Status |
|---|---|---|---|
| `User` (role enums, status enums, instructor track refs) | 23 | `badRoles=0`, `badStatuses=0`, `danglingTracks=0` | **PASS** |
| `AttendanceRecord` (status enums) | 11 | `invalidStatuses=0` | **PASS** |
| `TaskSubmission` (score bounds `[0, maxScore]`) | 2 | `outOfBoundsScores=0` | **PASS** |
| `Certificate` (soft refs to `User` & `Track`) | 3 | `missingStudent=0`, `missingTrack=0` | **PASS** |
| `SystemSetting` (JSON validity & orphan sidecars) | 4 | `malformedJson=0`, `orphanSidecars=0` | **PASS** |
| **Total Production Integrity Violations** | — | **0** | **PASS** |

## 2. Isolated Local QA Database Post-Lifecycle Audit
Executed after running the complete 17-case multi-role CRUD & cross-portal suite (`tests/qa/run-full-qa-suite.ts`):

| Entity / Check | Post-Test Rows | Violations | Status |
|---|---|---|---|
| `User` | 12 | `badRoles=0`, `badStatuses=0`, `danglingTracks=0` | **PASS** |
| `AttendanceRecord` | 2 | `invalidStatuses=0` | **PASS** |
| `TaskSubmission` | 2 | `outOfBoundsScores=0` | **PASS** |
| `Certificate` | 0 | `missingStudent=0`, `missingTrack=0` | **PASS** |
| `SystemSetting` | 2 | `malformedJson=0`, `orphanSidecars=0` | **PASS** |
| **Total Post-CRUD Orphan / Integrity Violations** | — | **0** | **PASS** |

## 3. Infrastructure & Schema Observations
1. **`DEF-001` (P2 — Infrastructure Pooling Risk)**: Initial parallel `Promise.all` run of 7 simultaneous Prisma queries against Supabase Session Pooler raised `FATAL: (EMAXCONNSESSION) max clients reached in session mode - max clients are limited to pool_size: 15`. Recommend configuring Supabase **Transaction Pooler (port 6543, `?pgbouncer=true`)** for `DATABASE_URL` in Vercel production environment while keeping `DIRECT_URL` on port `5432` for Prisma CLI operations.
2. **Business Rule Observation (`ScoreSetting.latePoints`)**: `prisma/schema.prisma` defines `ScoreSetting.latePoints Float @default(5.0)`, while `GET /api/leaderboard` currently calculates `attendanceScore = presentCount * settings.attendancePoints` (`LATE` awards `0`) and `/api/admin/scoring` exposes `attendancePoints`, `taskWeight`, and `bonusWeight`. Preserved unchanged per Phase 5 non-invention rule and documented here for product confirmation.
3. **Sidecar Cleanup Verified**: Deleting a `Track`, `BranchLeader`, or `Certificate` cleanly removes its corresponding `track_meta:*`, `leader_meta:*`, and `cert_meta:*` rows from `SystemSetting`.
