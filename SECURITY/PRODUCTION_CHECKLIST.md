# Production Readiness Checklist

**Branch:** `security/defensive-hardening` (NOT deployed yet)

## Code & Repo Checks
- [x] Zero `.env`, `.db`, or private key files tracked in Git (`git ls-files`)
- [x] `.env.example` contains placeholders only and documents `SUPABASE_SERVICE_ROLE_KEY` & Transaction Pooler `connection_limit=1`
- [x] `.vercelignore` excludes `SECURITY/`, `QA/`, `tests/`, `*.db*`, `*.zip`, and reference directories
- [x] `poweredByHeader: false` and `productionBrowserSourceMaps: false` in `next.config.mjs`
- [x] `getCurrentUser()` omits `password` hash
- [x] `exportCsv.ts` neutralizes formula injection prefixes
- [x] `upload/route.ts` checks PE/ELF/shebang bytes and derives safe `Content-Type` from extension
- [x] `submissions/route.ts` validates `http:`/`https:` via `new URL()`
- [x] `pending-students` `DELETE` runs inside atomic `prisma.$transaction`
- [x] `Cache-Control: private, no-store` set on PII endpoints
- [x] Structured audit logs added to auth, admin, and certificate lifecycle actions
- [x] `DEF-002`, `DEF-003`, `DEF-004` RBAC fixes present from `qa/full-system-audit`

## Manual Operator Actions Required Before / After Merge
- [ ] **Vercel Env Vars (`DEF-001`):** Switch `DATABASE_URL` to Supabase Transaction Pooler (`port 6543`, `?pgbouncer=true&connection_limit=1`); keep `DIRECT_URL` on `port 5432`.
- [ ] **Vercel Env Vars:** Verify `JWT_SECRET` is ≥ 32 random bytes (unique per environment) and `SUPABASE_SERVICE_ROLE_KEY` is configured as server-only (not `NEXT_PUBLIC_`).
- [ ] **Supabase Console (`SC-26`):** Verify `materials` bucket RLS policies restrict writes to `service_role` only, enforce 25 MB limit and allowed MIME types.
- [ ] **Supabase Console:** Confirm table RLS is enabled on Prisma-managed tables so the public `anon` key cannot read/write tables via PostgREST.
- [ ] **Supabase Console:** Confirm automated database backup / PITR retention.
- [ ] **Next.js Upgrade (`SC-25`):** Schedule dedicated `chore/upgrade-nextjs-16` branch for major version remediation.
- [ ] **Approval Gate:** Review diff and test results before merging `security/defensive-hardening` into `main` or deploying to Vercel.
