# Dependency Maintenance Report

**Command Run:** `npm audit --omit=dev --json` (read-only; no breaking upgrades executed)  
**Audit Date:** 2026-12-27

## 1. Summary
| Severity | Count |
|---|---|
| Critical | 1 |
| High | 1 |
| Moderate | 0 |
| Low | 0 |
| Info | 0 |
| **Total** | **2** |

## 2. Production Advisories
| Package | Installed | Severity | Fix Available | Notes |
|---|---|---|---|---|
| `next` | `14.2.35` | Critical | `next@16.5.3` (`isSemVerMajor: true`) | Multiple advisories covering Image Optimizer, Server Actions, rewrites, Middleware redirects, Windows self-hosted servers, Pages Router i18n, and RSC |
| `postcss` | transitive via `next` (`^8` dev) | High | `next@16.5.3` (`isSemVerMajor: true`) | CSS stringify / sourceMappingURL advisories |

## 3. Exposure Context (Why `npm audit fix --force` Was NOT Executed)
- Production runs on **Vercel (Linux serverless)**, not self-hosted Windows servers.
- Application does **not** use Pages Router i18n, `next.config.mjs` rewrites, `next/image` `remotePatterns`, Server Actions, or CSP nonces in `beforeInteractive` scripts.
- Upgrading `next` from `14.2.35` to `16.5.3` requires a **major framework migration** (React 18 → 19, async `cookies()`/`headers()`/`params`, ESLint config updates, middleware/proxy adjustments) and would risk breaking production without dedicated migration testing.

## 4. Staged Remediation Plan
1. Create a dedicated branch `chore/upgrade-nextjs-16`.
2. Upgrade `react`/`react-dom` and `next` incrementally (14 → 15 → 16) following official Next.js codemods and upgrade guides.
3. Update `cookies()`, `headers()`, and dynamic route `{ params }` to async APIs.
4. Run full `tsc`, `npm run build`, `tests/qa/run-full-qa-suite.ts`, `tests/security/run-defensive-checks.ts`, and visual browser QA across all 5 portals before merging.
5. Also review `lucide-react`, `jspdf`, `bcryptjs`, `jsonwebtoken`, `qrcode`, and `@prisma/client` quarterly via `npm outdated`.
