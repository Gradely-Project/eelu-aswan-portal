# EELU Aswan — Complete Feature Inventory

Every discovered portal, page, feature, and interactive element is cataloged below with a unique Test ID prefix (`TC-*`).

## A. Public Website Portal
| Feature ID | Route | Feature | Key Interactive Elements |
|---|---|---|---|
| `TC-PUB-01` | `/` | Homepage Landing, Hero, Sticky Nav & Theme Toggle | Nav links (`Home`, `Tracks`, `Our Team`), Light/Dark toggle, `Sign In`, `Sign Up`, `Explore Tracks`, Scroll-to-Top circular progress ring |
| `TC-PUB-02` | `/` | Dynamic Training Tracks Grid | `TrackCard` with `OfficialTrackIcon`, accent color, duration, `Register →` button (Light & Dark contrast) |
| `TC-PUB-03` | `/` | Dynamic Branch Leadership Directory | Grouped vertical portrait cards (`Academic Supervision`, `Executive Leadership`), initials fallback, LinkedIn links |
| `TC-PUB-04` | `/login` | Split-Screen Authentication | Email/Password inputs, visibility toggle, submit button, error display, redirect to `/dashboard` |
| `TC-PUB-05` | `/register` | Student Admission Sign Up | Personal & academic fields, Light/Dark toggle, multi-track selectable cards (`OfficialTrackIcon`, gold checkmark, counter), form validation, `PENDING` submission |
| `TC-PUB-06` | `/verify` | Public Certificate Verification | Serial ID input, `?code=` URL param auto-verify, verified card vs. 404 not-found error, zero private data leak |

## B. Shared Navigation, Profile & Platform Settings
| Feature ID | Route / Component | Feature | Key Interactive Elements |
|---|---|---|---|
| `TC-NAV-01` | `TopNav.tsx` | Simplified Profile Dropdown (All Roles) | Avatar, Full Name, Email, Role badge, `Account Settings`, `Sign Out` (no admin shortcuts, no `Main Website`) |
| `TC-NAV-02` | `TopNav.tsx` | Account Settings Modal | Locked email display, phone update, optional password change (`POST /api/auth/change-password`) |
| `TC-NAV-03` | `TopNav.tsx` | Notifications Bell & Theme Toggle | Announcements popover, Light/Dark switch, mobile bottom nav + `More` sheet |
| `TC-NAV-04` | `TrackSelector.tsx` | Accessible Track Filter | Desktop `356px` searchable popover (Arrow/Home/End/Enter/Escape), mobile bottom sheet |
| `TC-NAV-05` | `/settings` | Platform Settings Workspace | Role-gated gear icon beside bell; Scoring Rules, Official Seal, Supervisor Footer (`ADMIN`), Governance shortcuts |
| `TC-NAV-06` | `PortalFooter.tsx` | Branch Supervisor Footer | Dynamic supervisor info from `/api/admin/supervisor-info` with email & LinkedIn links |

## C. Student Portal (`STUDENT`)
| Feature ID | Route | Feature | Key Interactive Elements |
|---|---|---|---|
| `TC-STU-01` | `/dashboard` | Student Overview Dashboard | Welcome banner, track progress, continue learning, upcoming sessions, recent materials, quick check-in |
| `TC-STU-02` | `/sessions` | Student Sessions, Materials & Ratings | Horizontal lecture tabs, material links, `Rate Instructors` modal (star ratings + duplicate prevention) |
| `TC-STU-03` | `/tasks` & `/tasks/[taskId]` | Student Assignments & Submission | Status filters (`All`, `To Submit`, `Submitted`, `Graded`, `Missed`), search, modal details, Drive link submit, deadline enforcement |
| `TC-STU-04` | `/attendance` | Student Attendance & Check-In | Horizontal progress bar, 6-digit code input, check-in submit, segmented status filters, continuous table |
| `TC-STU-05` | `/leaderboard` | Student Rankings & Podium | Top-3 podium, full table, `You` highlight, search, track filter, Hall of Fame |
| `TC-STU-06` | `/certificates` | My Certificates (Achievements) | Master A4 SVG thumbnails, zoomable preview modal, 300-DPI A4 PDF download, 300-DPI PNG, `/verify` link |
| `TC-STU-07` | `/report` | Academic Transcript | Personal attendance, tasks, bonus summary, printable transcript |
| `TC-STU-08` | `/announcements` | Student Announcements Feed | Scoped to `ALL` / `STUDENTS_ONLY` and enrolled tracks |

## D. Staff / Instructor Portal (`INSTRUCTOR`, `CHAIR_PERSON`, `VICE_CHAIR`, `ADMIN`)
| Feature ID | Route | Feature | Key Interactive Elements |
|---|---|---|---|
| `TC-STF-01` | `/dashboard` | Staff / Branch Overview | 4-KPI strip, 4 quick actions, Session schedule (Open/Upcoming/Past), Needs attention queues, Active tracks table |
| `TC-STF-02` | `/sessions` | Session & Material Management | Create session, edit session, add/delete materials (`PATCH /api/sessions/[id]`), view instructor evaluations |
| `TC-STF-03` | `/tasks/new` | Create Assignment Studio | 62/38 split form, track selector, deadline/time, max score, live student preview, `Preview` modal, `Publish task` |
| `TC-STF-04` | `/tasks/[taskId]` | Grade Submissions Workspace | 34/66 queue (`All`, `To grade`, `Graded`), search, score `0..maxScore` validation, feedback, `Save grade`, `Save & next`, close/edit/delete task |
| `TC-STF-05` | `/attendance` | Classroom Attendance Hub | `Classroom attendance | Halls & timetables` switcher, `All | Open | Upcoming | Past` tabs, search, date filter |
| `TC-STF-06` | `/attendance/[sessionId]` | Session Attendance Register | Single status picker per student, truthful `—` timestamps, 6-digit QR modal, `Bulk actions` modal, sticky save bar, CSV export |
| `TC-STF-07` | `/halls` | Halls & Timetables | `Timetable | Hours by track | Archive`, `Week | List` views, `— No slot`, `+ Add hall or slot`, `Reserve a slot` drawer, conflict detection, release/delete |
| `TC-STF-08` | `/leaderboard` & `/api/bonus` | Bonus Points & Hall of Fame | Award/delete bonus points, manage Hall of Fame, verify live point recalculation |
| `TC-STF-09` | `/report` & `/analytics` | Track Reports & Export | Track metrics summary, student audit report (`/api/reports/student/[id]`), CSV/Print export |
| `TC-STF-10` | `/announcements` | Broadcast Announcements | Create targeted announcement (`ALL`, `STUDENTS_ONLY`, `STAFF_ONLY`, branch-wide or track-scoped) |
| `TC-STF-11` | `/schedules` | Weekly Schedules | View and manage weekly track schedules (`/api/admin/schedule`) |

## E. Executive & Main Admin Portal (`AdminShell`)
| Feature ID | Route | Feature | Key Interactive Elements |
|---|---|---|---|
| `TC-ADM-01` | `/admin/students` | Student Admissions & Management | Status filters (`PENDING`, `APPROVED`, `SUSPENDED`, `REJECTED`), `Review application` drawer (no pre-selected decision), approve/reject/suspend/reactivate, reset password, delete |
| `TC-ADM-02` | `/admin/teams` | Branch Teams Management | 2-column track team cards, `View team` drawer, assign/remove `HEAD`/`VICE_HEAD`/`CORE_TEAM` |
| `TC-ADM-03` | `/admin/tracks` | Manage Tracks Directory | Create/edit/delete track, Official Icon picker, Accent Color swatches, duration, display order, active & signup availability toggles |
| `TC-ADM-04` | `/admin/leadership` | Leadership Board Management | Create/edit/reorder/hide/delete `BranchLeader`, portrait photo upload & 400×400 cropper, category, season, live preview card |
| `TC-ADM-05` | `/certificates` | Admin Certificate Studio & Signatories | Single & batch issuance, live A4 Master preview, track presets, 1–5 signatory ordering, transparent PNG signature asset upload, revoke certificate |
| `TC-ADM-06` | `/admin/scoring` | Legacy Scoring Redirect | Redirects cleanly to `/dashboard` (scoring managed in `/settings`) |

**Total Discovered Summary:**
- **Portals**: 5 (Public, Student, Instructor, Executive, Main Admin)
- **Pages**: 24 route files (`23` active views + `1` legacy redirect `/admin/scoring`)
- **API Endpoints**: 35 routes (`60+` HTTP method handlers)
- **Cataloged Feature Groups**: 32 (`TC-PUB-01..06`, `TC-NAV-01..06`, `TC-STU-01..08`, `TC-STF-01..11`, `TC-ADM-01..06`)
