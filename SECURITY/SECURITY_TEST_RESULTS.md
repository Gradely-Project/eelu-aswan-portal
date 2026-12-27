# Security Test Results

**Environment:** Isolated local SQLite QA database (`file:./sec-audit.db`, deleted after verification) on `http://localhost:3099`  
**Branch:** `security/defensive-hardening`  
**Date:** 2026-12-27

## 1. Defensive Security Regression Suite (`tests/security/run-defensive-checks.ts`)
- **Round 1 initial:** `14/15 PASS, 1 FAIL` — caught real URL scheme bug in `SEC-11` (`ftp://example.com/file.pdf` had `https://` prepended, resulting in `404` instead of `400`); fixed & re-verified `15/15 PASS`.
- **Round 2 (post Desktop report remediation `L-03`–`L-09`, `AC-15`, `AC-30`):** **`22/22 PASS, 0 FAIL`** (including `SEC-18` verified against a real dynamically created foreign session, cleaned up afterwards).

| ID | Check | Result | Evidence |
|---|---|---|---|
| SEC-01 | CSV Formula Injection Neutralization | PASS | `safeFormula=true keepsNumeric=true` |
| SEC-02 | Security Headers & No `X-Powered-By` | PASS | `status=200 missing=[] x-powered-by=none` |
| SEC-03 | CSRF Origin Mismatch Blocked | PASS | `status=403` |
| SEC-04 | Login Cookie Flags (`HttpOnly`, `SameSite=Lax`, `Path=/`) | PASS | `status=200 flagsOk=true` |
| SEC-05 | `/api/auth/me` Omits Password & Private No-Store | PASS | `hasPwd=false cache=private, no-store, no-cache, must-revalidate` |
| SEC-06 | Seeded Student & Instructor Sessions | PASS | `student=200 instructor=200` |
| SEC-07 | Pending Students Privacy & Cache Header | PASS | `admin=200 instMasked=true student=403 cache=private, no-store...` |
| SEC-08 | Instructor Evaluations RBAC & Cache Header | PASS | `admin=200 student=403 cache=private, no-store...` |
| SEC-09 | Track Report RBAC & Cache Header | PASS | `admin=200 student=403 cache=private, no-store...` |
| SEC-10 | Edge Middleware `/settings` Protection | PASS | `unauth=307 student=307 admin=200` |
| SEC-11 | Submissions Rejects Non-HTTP Protocols | PASS | `ftp=400 javascript=400` |
| SEC-12 | Upload Auth, Ext Allowlist & PE Signature Block | PASS | `unauth=401 student=403 exe=400 mzSig=400` |
| SEC-13 | Registration Domain & Track Validation | PASS | `badUni=400 badTrack=400` |
| SEC-14 | Certificate Verify Validation | PASS | `short=400 missing=404` |
| SEC-15 | Logout Clears Session Cookie Properly | PASS | `status=200 cookieOk=true` |
| SEC-16 | `(L-03)` Student Schedule Scoped to Enrolled Tracks | PASS | `list=200 onlyEnrolled=true foreign=403` |
| SEC-17 | `(L-04)` Instructor Student Report Scoped & No-Store | PASS | `foreign=403 ownTracksOnly=true cacheOk=true` |
| SEC-18 | `(L-05)` Student Evaluate GET Foreign Session Blocked | PASS | `status=403 realForeignSession=true` |
| SEC-19 | `(L-06)` Leaderboard Peer & Instructor Contact Masking | PASS | `peers=1 peersMaskedOk=true instPhonesMasked=true` |
| SEC-20 | `(L-07)` Registration Neutral Duplicate Email Message | PASS | `status=400 noOracle=true` |
| SEC-21 | `(AC-30)` Attendance POST Rejects Non-Enrolled Student | PASS | `status=400 sessionFound=true` |
| SEC-22 | `(L-09)` Session DELETE 403 & Pending Status Allowlist | PASS | `delSessStu=403 badStatus=400` |

## 2. Functional & RBAC QA Regression Suite (`tests/qa/run-full-qa-suite.ts`)
- **Result:** **`17/17 PASS, 0 FAIL`** (all auth, cross-portal, track/leadership/task/session/QR/announcement/certificate/settings/hall/RBAC/IDOR/CSRF/edge checks passed with zero regressions).

## 3. Structured Audit Log Verification
Observed clean single-line JSON entries in isolated dev server output with zero secrets or passwords:
- `FORBIDDEN_ADMIN_ACCESS` (`SECURITY_WARN`) for student visiting `/settings`
- `UPLOAD_BLOCKED` (`SECURITY_WARN`, `reason: "DISALLOWED_EXT"`) for `.exe`
- `UPLOAD_BLOCKED` (`SECURITY_WARN`, `reason: "EXECUTABLE_SIGNATURE"`) for PE/MZ bytes disguised as `.pdf`
- `LOGOUT` (`SECURITY_INFO`) on session sign-out

## 4. Production Build & Type Check (PostgreSQL Restored)
- Temporary SQLite database (`prisma/sec-audit.db*`) deleted.
- PostgreSQL schema restored (`node scripts/switch-to-supabase.js; npx prisma generate`).
- `npx tsc --noEmit`: **PASS (`exit 0`, 0 errors)**.
- `npm run build`: **PASS (`exit 0`, compiled & generated all 34 static pages + 36 dynamic API routes + Edge middleware 27.4 kB; pre-existing ESLint warnings only)**.
