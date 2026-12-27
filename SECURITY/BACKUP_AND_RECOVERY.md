# Backup & Recovery Procedures

**Platform:** Supabase PostgreSQL + Supabase Storage + Vercel + Git

## 1. Code & Deployment Rollback
- All changes are isolated on Git branches (`qa/full-system-audit`, `security/defensive-hardening`) — `main` remains untouched until explicitly reviewed and approved.
- **Instant Vercel Rollback:** Vercel Dashboard → Deployments → select previous verified deployment → **Promote to Production**.
- **Git Revert:** Prefer `git revert <commit>` over force-push on `main`.

## 2. Database Backup & Recovery (Supabase PostgreSQL)
- **Before any schema change or major release:**
  1. Take a manual SQL dump using `DIRECT_URL` (`port 5432`):  
     `pg_dump "$DIRECT_URL" --format=custom --file="backup_$(date +%Y%m%d_%H%M).dump"`
  2. Store encrypted backups outside the repository (never commit `.dump` or `.sql` files with user data).
  3. Confirm Supabase daily automated backups / PITR status in Project Settings → Database → Backups.
- **Restore Verification:** Periodically test restoring a dump to a staging database or local PostgreSQL instance to validate recoverability.
- **Local SQLite QA Hygiene:** Temporary `prisma/sec-audit.db*` files created during isolated tests are deleted immediately after verification, and `node scripts/switch-to-supabase.js; npx prisma generate` restores the PostgreSQL schema provider before any build or commit.

## 3. Storage Backup (`materials` bucket)
- Periodically mirror uploaded objects from the Supabase `materials` bucket to offline institutional storage if needed for long-term archival.
- Never run unapproved destructive delete scripts against production storage buckets.

## 4. Incident Credential Rotation
1. Generate a new `JWT_SECRET` (`node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) and update Vercel env vars — immediately invalidates all active sessions across all devices.
2. Rotate Supabase database password in Supabase Console and update `DATABASE_URL` + `DIRECT_URL` in Vercel.
3. Rotate `SUPABASE_SERVICE_ROLE_KEY` if ever suspected of exposure and redeploy.
