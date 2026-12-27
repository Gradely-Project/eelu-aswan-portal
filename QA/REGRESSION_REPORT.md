# EELU Aswan — Final Regression Report

**Date:** 2026-12-27  
**Branch:** `qa/full-system-audit`

## 1. Automated End-to-End API, Cross-Portal, RBAC & Lifecycle Suite
- **Command:** `$env:BASE_URL="http://localhost:3099"; $env:QA_ALLOW_SEED_DEFAULTS="1"; npx tsx tests/qa/run-full-qa-suite.ts`
- **HTML Report:** [QA/qa-report.html](file:///i:/Branch/Website/QA/qa-report.html)
- **JSON Report:** [QA/qa-api-results.json](file:///i:/Branch/Website/QA/qa-api-results.json)
- **Result:** **17 / 17 PASSED, 0 FAILED** (Exit Code `0`)

## 2. Playwright CLI Multi-Viewport & Dual-Theme Browser Sweep (Chromium)
- **Command:** `powershell -ExecutionPolicy Bypass -File tests/qa/run-browser-qa.ps1`
- **Evidence Folder:** `QA/browser-evidence/` (`home-desktop-dark.png`, `home-desktop-light.png`, `home-mobile-light.png`, `register-light.png`, `admin-dashboard-dark.png`, `admin-settings.png`, `admin-certificates.png`, `admin-leadership.png`, `admin-tracks.png`, `student-dashboard-mobile.png`)
- **Verified Regression Items:**
  - Zero console errors (`Errors: 0, Warnings: 0`)
  - Zero horizontal overflow on Desktop (`1440×900`) and Mobile (`390×844`) for both Public and Student portals
  - `TrackCard` `Register →` computed color in Light Mode: `rgb(7, 22, 41)` (`#071629` crisp dark navy on white)
  - Public Branch Leadership legacy 3D crown/shield image count: `0`
  - Authenticated header `Main Website` button: removed (`true`)
  - Isolated `student-qa` browser context: `Admin` nav tab absent (`true`)
  - Admin `/settings`, `/certificates`, `/admin/leadership`, `/admin/tracks`: all rendered cleanly

## 3. Database Integrity & Build Health Gate
- **Post-CRUD Isolated DB Consistency Audit (`audit-db-consistency.ts`)**: `0` violations, `0` orphaned sidecar keys.
- **Production Read-Only Baseline Audit (`audit-db-consistency.ts`)**: `0` violations across all 23 users, 11 attendance records, 2 submissions, 3 certificates, and 4 system settings.
- **PostgreSQL Prisma Schema Restoration & TypeScript Check**: `npx tsc --noEmit` -> `TSC_OK`.
- **Next.js Production Build**: `npm run build` -> `34 / 34` routes compiled cleanly (Exit Code `0`).
