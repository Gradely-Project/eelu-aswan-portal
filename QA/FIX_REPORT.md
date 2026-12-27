# EELU Aswan — Defect Root Cause Analysis & Fix Report

**Branch:** `qa/full-system-audit` (Isolated development branch — **NOT deployed to production**)  
**Date:** 2026-12-27

| Defect ID | Severity | File Modified | Surgical Fix Applied | Regression Retest Result |
|---|---|---|---|---|
| `DEF-002` | `P1` | [src/middleware.ts](file:///i:/Branch/Website/src/middleware.ts) | Added `"/settings"` to `protectedRoutes`, added `/settings` + `/settings/*` to the Edge executive-only role guard (`ADMIN`, `CHAIR_PERSON`, `VICE_CHAIR`), and added `"/settings"`, `"/settings/:path*"` to `config.matcher`. | **PASS** (`TC-RBAC-01`: Unauth `GET /settings` → `HTTP 307 -> /login?from=%2Fsettings`) |
| `DEF-003` | `P1` | [src/app/api/admin/scoring/route.ts](file:///i:/Branch/Website/src/app/api/admin/scoring/route.ts) | Imported `requireAuth` and enforced `const { error } = await requireAuth(); if (error) return error;` at the top of `GET /api/admin/scoring`. | **PASS** (`TC-RBAC-02`: Unauth `GET /api/admin/scoring` → `HTTP 401`) |
| `DEF-004` | `P1` | [src/app/api/halls/route.ts](file:///i:/Branch/Website/src/app/api/halls/route.ts) | Enforced `const { error, user } = await requireAuth(); if (error || !user) return error;` at the top of `GET /api/halls`. | **PASS** (`TC-RBAC-02`: Unauth `GET /api/halls` → `HTTP 401`) |

### Preserved Boundaries
- Zero UI/branding/layout regressions introduced.
- Zero Prisma schema or production database modifications (`prisma/schema.prisma` restored cleanly to PostgreSQL).
- `DEF-001` (Supabase Session Pooler `pool_size: 15`) is an infrastructure environment-variable configuration item documented in `QA/DATABASE_INTEGRITY_REPORT.md` rather than a code patch.
