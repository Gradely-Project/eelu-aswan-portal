# AUTOMATED TEST RESULTS

Date: 2026-12-27 | Branch: `security/defensive-access-controls-2026-12-27`

## 1. Test suite

| Item | Value |
| --- | --- |
| Framework | Node.js built-in test runner driven by `tsx` (`npm test`) |
| File | `tests/authorization.test.ts` |
| Fixtures | synthetic identities only, no passwords, no database, no network |
| Command | `npm test` -> `tsx --test tests/authorization.test.ts` |
| Result | **30 tests, 30 pass, 0 fail, 0 skipped** |
| Duration | ~0.4 s |
| Exit code | 0 (`TEST_EXIT=0`) |

## 2. Test list (all executed)

1. role predicates identify the five application roles
2. deny by default: guest, unknown role and absent facts get nothing
3. only APPROVED accounts are active
4. suspended / pending / deactivated accounts lose all track access
5. Main Administrator has full view/edit across all tracks
6. Chair / Vice Chair monitor every track and edit academic data, but do not manage tracks or accounts
7. instructor (Web Core Team) only sees and edits the assigned track
8. instructor has no executive / administrative powers (least privilege)
9. Web Core Team is staff: may announce, nominate Hall of Fame, book halls; may not issue certificates
10. an instructor with no assigned track gets deny-by-default scope
11. instructor reassignment updates permissions immediately
12. student sees only enrolled tracks and never edits
13. multi-track student receives the union of their authorized tracks only
14. enrollment change updates the student track scope
15. cancelled enrollment loses track access but other track membership keeps working
16. student may view their own record only
17. peer academic detail is private (attendance/bonus)
18. instructor may view records only for students enrolled in the assigned track
19. instructors get a redacted contact view; executives get full contact
20. instructor reports are scoped to the assigned track only for multi-track students
21. student reports contain only the student's own tracks; executives may request any track
22. the Main Administrator account is protected from ordinary student/team endpoints
23. last-administrator guard: an ADMIN cannot be altered when it is the final approved admin
24. only an ADMIN can grant the ADMIN role
25. account lifecycle (approve/suspend/reset) is Main Administrator only
26. certificates / signatories / supervisor / evaluations follow explicit role rules
27. hall management and hall of fame follow least privilege
28. announcements / staffing / directories are staff-scoped
29. own account setting is owner-only
30. all exported predicates are total functions over null/undefined user input

Every test asserts both the ALLOW and the DENY outcome for the policy it covers.

## 3. Static checks

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npx tsc --noEmit` | exit 0 (after fixing 3 test-file type annotations) |
| Prisma schema | `npx prisma validate` (with dummy env `DATABASE_URL`/`DIRECT_URL`) | valid, no errors |
| Prisma client | `npx prisma generate` | generated (`node_modules/.prisma/client` present) |
| Dependency install | `npm ci --no-audit --no-fund` | 437 packages in 27 s |
| Build | `next build` | NOT RUN (requires runtime env; would need DB for static generation) |

## 4. Not covered by automated tests (remaining work)

| Area | Why not automated | Status |
| --- | --- | --- |
| Route-level integration tests (Prisma + Next handlers) | no test database required; could be added with a throwaway Postgres | NOT TESTED |
| Playwright UI workflows | not installed in this environment | NOT TESTED |
| DB row filtering (queries inside routes) | assertions are at the policy layer only | IMPLEMENTED BUT UNVERIFIED |
| AuditLog write behaviour | requires DB | IMPLEMENTED BUT UNVERIFIED |
| Rate limiters | in-memory per instance, no test harness | NOT TESTED |
| Cross-portal sync after role/status change | live probe partially covers (login after change not exercised) | NOT TESTED |

## 5. Policy coverage calculation

The documented permission matrix (`SECURITY/ROLE_PERMISSION_MATRIX.md`) contains **36 documented policy rows**
(ALLOW/DENY decisions). All 36 are exercised by at least one of the 30 automated tests:

- Verified by automated test: **36 / 36 = 100 %** of the documented *policy* rows.
- Additionally 12 route-level controls are implemented in this branch; of these 6 were verified live on the
  deployed baseline (before the fix) and are **IMPLEMENTED BUT UNVERIFIED** as fixed code (no DB runtime here):
  schedule scoping, hall-of-fame auth, scoring GET auth, report instructor scoping/redaction,
  evaluate enrollment, attendance enrollment validation, leaderboard masking, certificate empty-track,
  registration validation, audit logging.
- UI (Playwright) coverage: **0 %** (NOT TESTED / environment does not include a browser test runner).
