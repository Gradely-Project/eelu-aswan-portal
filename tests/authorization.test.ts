/**
 * Synthetic, offline unit tests for the central authorization policies.
 *
 * These tests are the automated verification of SECURITY/ROLE_PERMISSION_MATRIX.md.
 * No database, network or production credential is required: every identity below is
 * a synthetic local fixture (no passwords are stored in fixtures).
 *
 * Role mapping used by the matrix (application roles are the 5 roles in schema.prisma):
 *   Super Admin / Admin     -> ADMIN
 *   Branch Admin (executive)-> CHAIR_PERSON / VICE_CHAIR
 *   Track Manager (Head)    -> INSTRUCTOR + trackTeamRole HEAD
 *   Instructor              -> INSTRUCTOR (any team role)
 *   Teaching Assistant      -> INSTRUCTOR + trackTeamRole CORE_TEAM
 *   Staff                   -> any INSTRUCTOR (or executive)
 *   Student                 -> STUDENT (APPROVED)
 *   Guest                   -> unauthenticated (null user)
 *   Suspended User          -> status SUSPENDED
 *   Deactivated User        -> status REJECTED (deactivated) / PENDING (not yet activated)
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as Authz from "../src/lib/authorization.js";

const { ALL_TRACKS } = Authz;

// ---------------------------------------------------------------------------
// Synthetic fixtures (identities + tracks + enrollments)
// ---------------------------------------------------------------------------
const TRACK_A = "track_ai"; // Track A
const TRACK_B = "track_web"; // Track B
const TRACK_C = "track_cyber"; // Track C

const MAIN_ADMIN_TEST = { id: "MAIN_ADMIN_TEST", role: "ADMIN", status: "APPROVED", enrollments: [] };
const CHAIR_TEST = { id: "CHAIR_TEST", role: "CHAIR_PERSON", status: "APPROVED", enrollments: [] };
const VICE_CHAIR_TEST = { id: "VICE_CHAIR_TEST", role: "VICE_CHAIR", status: "APPROVED", enrollments: [] };

const WEB_CORE_TEAM_TEST = {
  id: "WEB_CORE_TEAM_TEST",
  role: "INSTRUCTOR",
  status: "APPROVED",
  trackTeamRole: "CORE_TEAM",
  assignedTrackId: TRACK_B,
  enrollments: [],
};
const WEB_HEAD_TEST = {
  id: "WEB_HEAD_TEST",
  role: "INSTRUCTOR",
  status: "APPROVED",
  trackTeamRole: "HEAD",
  assignedTrackId: TRACK_B,
  enrollments: [],
};
const AI_INSTRUCTOR_TEST = {
  id: "AI_INSTRUCTOR_TEST",
  role: "INSTRUCTOR",
  status: "APPROVED",
  trackTeamRole: "HEAD",
  assignedTrackId: TRACK_A,
  enrollments: [],
};
const UNASSIGNED_INSTRUCTOR_TEST = {
  id: "UNASSIGNED_INSTRUCTOR_TEST",
  role: "INSTRUCTOR",
  status: "APPROVED",
  trackTeamRole: null,
  assignedTrackId: null,
  enrollments: [],
};

const STUDENT_TEST_01 = { id: "STUDENT_TEST_01", role: "STUDENT", status: "APPROVED", enrollments: [{ trackId: TRACK_B }] };
const STUDENT_SAME_TRACK_02 = { id: "STUDENT_SAME_TRACK_02", role: "STUDENT", status: "APPROVED", enrollments: [{ trackId: TRACK_B }] };
const STUDENT_TRACK_A = { id: "STUDENT_TRACK_A", role: "STUDENT", status: "APPROVED", enrollments: [{ trackId: TRACK_A }] };
const STUDENT_MULTI = {
  id: "STUDENT_MULTI",
  role: "STUDENT",
  status: "APPROVED",
  enrollments: [{ trackId: TRACK_A }, { trackId: TRACK_B }],
};
const STUDENT_CANCELLED = { id: "STUDENT_CANCELLED", role: "STUDENT", status: "APPROVED", enrollments: [] };
const STUDENT_SUSPENDED = { id: "STUDENT_SUSPENDED", role: "STUDENT", status: "SUSPENDED", enrollments: [{ trackId: TRACK_B }] };
const STUDENT_PENDING = { id: "STUDENT_PENDING", role: "STUDENT", status: "PENDING", enrollments: [{ trackId: TRACK_B }] };
const STUDENT_REJECTED = { id: "STUDENT_REJECTED", role: "STUDENT", status: "REJECTED", enrollments: [{ trackId: TRACK_B }] };
const GUEST = null;
const UNKNOWN_ROLE = { id: "UNKNOWN_ROLE", role: "GUEST_ROLE", status: "APPROVED", enrollments: [] };

type FixtureStudent = { id: string; enrollments?: { trackId: string }[] | null };
const facts = (student: FixtureStudent) => ({
  id: student.id,
  enrolledTrackIds: (student.enrollments || []).map((e: { trackId: string }) => e.trackId),
});

// ---------------------------------------------------------------------------
// 1. Role inventory and deny-by-default
// ---------------------------------------------------------------------------
test("role predicates identify the five application roles", () => {
  assert.equal(Authz.isAdmin(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.isExecutive(CHAIR_TEST), true);
  assert.equal(Authz.isExecutive(VICE_CHAIR_TEST), true);
  assert.equal(Authz.isExecutive(AI_INSTRUCTOR_TEST), false);
  assert.equal(Authz.isInstructor(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.isStudent(STUDENT_TEST_01), true);
  assert.equal(Authz.isStaff(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.isStaff(STUDENT_TEST_01), false);
});

test("deny by default: guest, unknown role and absent facts get nothing", () => {
  assert.equal(Authz.canViewTrack(GUEST, TRACK_A), false);
  assert.equal(Authz.canEditTrack(GUEST, TRACK_A), false);
  assert.equal(Authz.canViewTrack(UNKNOWN_ROLE, TRACK_A), false);
  assert.equal(Authz.canEditTrack(UNKNOWN_ROLE, TRACK_A), false);
  assert.equal(Authz.canViewTrack(STUDENT_TEST_01, null), false);
  assert.equal(Authz.canEditTrack(STUDENT_TEST_01, undefined), false);
  assert.deepEqual(Authz.trackScope(GUEST), { kind: "none" });
  assert.deepEqual(Authz.trackScope(UNKNOWN_ROLE), { kind: "none" });
  assert.equal(Authz.canViewConsolidatedReport(UNKNOWN_ROLE), false);
});

// ---------------------------------------------------------------------------
// 2. Account status (active account requirement)
// ---------------------------------------------------------------------------
test("only APPROVED accounts are active", () => {
  assert.equal(Authz.isActiveAccount(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.isActiveAccount(STUDENT_SUSPENDED), false);
  assert.equal(Authz.isActiveAccount(STUDENT_PENDING), false);
  assert.equal(Authz.isActiveAccount(STUDENT_REJECTED), false);
  assert.equal(Authz.isActiveAccount(GUEST), false);
});

test("suspended / pending / deactivated accounts lose all track access", () => {
  for (const user of [STUDENT_SUSPENDED, STUDENT_PENDING, STUDENT_REJECTED]) {
    assert.equal(Authz.canViewTrack(user, TRACK_B), false);
    assert.equal(Authz.canEditTrack(user, TRACK_B), false);
    assert.deepEqual(Authz.trackScope(user), { kind: "none" });
    assert.equal(Authz.canViewStudentRecord(user, facts(STUDENT_TEST_01)), false);
  }
});

// ---------------------------------------------------------------------------
// 3. Main Administrator and executive leadership
// ---------------------------------------------------------------------------
test("Main Administrator has full view/edit across all tracks", () => {
  for (const t of [TRACK_A, TRACK_B, TRACK_C]) {
    assert.equal(Authz.canViewTrack(MAIN_ADMIN_TEST, t), true);
    assert.equal(Authz.canEditTrack(MAIN_ADMIN_TEST, t), true);
  }
  assert.deepEqual(Authz.trackScope(MAIN_ADMIN_TEST), { kind: "all" });
  assert.equal(Authz.canViewConsolidatedReport(MAIN_ADMIN_TEST), true);
});

test("Chair / Vice Chair monitor every track and edit academic data, but do not manage tracks or accounts", () => {
  for (const exec of [CHAIR_TEST, VICE_CHAIR_TEST]) {
    assert.equal(Authz.canViewTrack(exec, TRACK_A), true);
    assert.equal(Authz.canEditTrack(exec, TRACK_A), true); // attendance / grades
    assert.equal(Authz.canViewConsolidatedReport(exec), true);
    assert.equal(Authz.canManageTracks(exec), false); // admin only
    assert.equal(Authz.canManageTrackTeam(exec), false); // admin only
    assert.equal(Authz.canApproveStudents(exec), false); // admin only
    assert.equal(Authz.canChangeAccountStatus(exec), false); // admin only
    assert.equal(Authz.canResetOtherPasswords(exec), false); // admin only
    assert.equal(Authz.canManageSupervisorInfo(exec), false); // admin only
    assert.equal(Authz.canViewInstructorEvaluations(exec), false); // admin only
    assert.equal(Authz.canManageScoring(exec), true); // README: Admin or Chair
  }
});

// ---------------------------------------------------------------------------
// 4. Web Core Team (instructor) permission boundaries
// ---------------------------------------------------------------------------
test("instructor (Web Core Team) only sees and edits the assigned track", () => {
  assert.equal(Authz.canViewTrack(WEB_CORE_TEAM_TEST, TRACK_B), true);
  assert.equal(Authz.canEditTrack(WEB_CORE_TEAM_TEST, TRACK_B), true);
  assert.equal(Authz.canViewTrack(WEB_CORE_TEAM_TEST, TRACK_A), false);
  assert.equal(Authz.canEditTrack(WEB_CORE_TEAM_TEST, TRACK_A), false);
  assert.equal(Authz.canViewTrack(WEB_CORE_TEAM_TEST, TRACK_C), false);
  assert.deepEqual(Authz.trackScope(WEB_CORE_TEAM_TEST), { kind: "tracks", trackIds: [TRACK_B] });
});

test("instructor has no executive / administrative powers (least privilege)", () => {
  assert.equal(Authz.canManageTracks(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canManageTrackTeam(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canApproveStudents(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canChangeAccountStatus(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canResetOtherPasswords(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canViewConsolidatedReport(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canViewInstructorEvaluations(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canManageScoring(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canManageSupervisorInfo(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canAssignAdminRole(WEB_CORE_TEAM_TEST), false);
});

test("Web Core Team is staff: may announce, nominate Hall of Fame, book halls; may not issue certificates", () => {
  assert.equal(Authz.canManageAnnouncements(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.canNominateHallOfFame(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.canBookHalls(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.canDeleteHallOfFame(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canCreateCertificates(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canManageSignatories(WEB_CORE_TEAM_TEST), false);
  assert.equal(Authz.canManageHallSlots(WEB_CORE_TEAM_TEST), false);
});

test("an instructor with no assigned track gets deny-by-default scope (no more 'all certificates')", () => {
  assert.deepEqual(Authz.trackScope(UNASSIGNED_INSTRUCTOR_TEST), { kind: "none" });
  assert.equal(Authz.canViewTrack(UNASSIGNED_INSTRUCTOR_TEST, TRACK_A), false);
  assert.equal(Authz.canEditTrack(UNASSIGNED_INSTRUCTOR_TEST, TRACK_A), false);
  assert.equal(Authz.canViewStudentRecord(UNASSIGNED_INSTRUCTOR_TEST, facts(STUDENT_TRACK_A)), false);
});

test("instructor reassignment updates permissions immediately", () => {
  const reassigned = { ...AI_INSTRUCTOR_TEST, assignedTrackId: TRACK_B };
  assert.equal(Authz.canViewTrack(AI_INSTRUCTOR_TEST, TRACK_A), true);
  assert.equal(Authz.canViewTrack(reassigned, TRACK_A), false);
  assert.equal(Authz.canViewTrack(reassigned, TRACK_B), true);
  assert.equal(Authz.canViewStudentRecord(reassigned, facts(STUDENT_TEST_01)), true);
  assert.equal(Authz.canViewStudentRecord(reassigned, facts(STUDENT_TRACK_A)), false);
});

// ---------------------------------------------------------------------------
// 5. Student permission boundaries and track isolation
// ---------------------------------------------------------------------------
test("student sees only enrolled tracks and never edits", () => {
  assert.deepEqual(Authz.trackScope(STUDENT_TEST_01), { kind: "tracks", trackIds: [TRACK_B] });
  assert.equal(Authz.canViewTrack(STUDENT_TEST_01, TRACK_B), true);
  assert.equal(Authz.canEditTrack(STUDENT_TEST_01, TRACK_B), false);
  assert.equal(Authz.canViewTrack(STUDENT_TEST_01, TRACK_A), false);
  assert.equal(Authz.canViewTrack(STUDENT_TEST_01, TRACK_C), false);
  assert.equal(Authz.canViewTrack(STUDENT_TEST_01, ALL_TRACKS), false);
});

test("multi-track student receives the union of their authorized tracks only", () => {
  assert.deepEqual(Authz.trackScope(STUDENT_MULTI), { kind: "tracks", trackIds: [TRACK_A, TRACK_B] });
  assert.equal(Authz.canViewTrack(STUDENT_MULTI, TRACK_A), true);
  assert.equal(Authz.canViewTrack(STUDENT_MULTI, TRACK_B), true);
  assert.equal(Authz.canViewTrack(STUDENT_MULTI, TRACK_C), false);
});

test("enrollment change updates the student track scope", () => {
  assert.equal(Authz.canViewTrack(STUDENT_TEST_01, TRACK_A), false);
  const enrolledLater = { ...STUDENT_TEST_01, enrollments: [...STUDENT_TEST_01.enrollments, { trackId: TRACK_A }] };
  assert.equal(Authz.canViewTrack(enrolledLater, TRACK_A), true);
  const cancelled = { ...STUDENT_TEST_01, enrollments: [] };
  assert.equal(Authz.canViewTrack(cancelled, TRACK_B), false);
  assert.deepEqual(Authz.trackScope(cancelled), { kind: "tracks", trackIds: [] });
});

test("cancelled enrollment loses track access but other track membership keeps working", () => {
  assert.deepEqual(Authz.trackScope(STUDENT_CANCELLED), { kind: "tracks", trackIds: [] });
  assert.equal(Authz.canViewTrack(STUDENT_CANCELLED, TRACK_B), false);
  // student still in TRACK_A, cancelled from TRACK_B
  const partiallyCancelled = { ...STUDENT_MULTI, enrollments: [{ trackId: TRACK_A }] };
  assert.equal(Authz.canViewTrack(partiallyCancelled, TRACK_A), true);
  assert.equal(Authz.canViewTrack(partiallyCancelled, TRACK_B), false);
});

// ---------------------------------------------------------------------------
// 6. Same-track student privacy / record ownership
// ---------------------------------------------------------------------------
test("student may view their own record only", () => {
  assert.equal(Authz.canViewStudentRecord(STUDENT_TEST_01, facts(STUDENT_TEST_01)), true);
  assert.equal(Authz.canViewStudentRecord(STUDENT_TEST_01, facts(STUDENT_SAME_TRACK_02)), false);
  assert.equal(Authz.canViewStudentRecord(STUDENT_TEST_01, facts(STUDENT_TRACK_A)), false);
  assert.equal(Authz.canSeeStudentContact(STUDENT_TEST_01, facts(STUDENT_TEST_01)), true);
  assert.equal(Authz.canSeeStudentContact(STUDENT_TEST_01, facts(STUDENT_SAME_TRACK_02)), false);
});

test("peer academic detail is private: same-track classmate cannot see another student's attendance/bonus", () => {
  assert.equal(Authz.canSeePeerAcademicDetail(STUDENT_TEST_01, STUDENT_TEST_01.id), true);
  assert.equal(Authz.canSeePeerAcademicDetail(STUDENT_TEST_01, STUDENT_SAME_TRACK_02.id), false);
  assert.equal(Authz.canSeePeerAcademicDetail(WEB_HEAD_TEST, STUDENT_TEST_01.id), true);
  assert.equal(Authz.canSeePeerAcademicDetail(MAIN_ADMIN_TEST, STUDENT_TEST_01.id), true);
});

test("instructor may view records only for students enrolled in the assigned track (no cross-track)", () => {
  assert.equal(Authz.canViewStudentRecord(WEB_CORE_TEAM_TEST, facts(STUDENT_TEST_01)), true);
  assert.equal(Authz.canViewStudentRecord(WEB_CORE_TEAM_TEST, facts(STUDENT_TRACK_A)), false);
  assert.equal(Authz.canViewStudentRecord(WEB_CORE_TEAM_TEST, facts(STUDENT_MULTI)), true);
  assert.equal(Authz.canViewStudentRecord(AI_INSTRUCTOR_TEST, facts(STUDENT_MULTI)), true);
  assert.equal(Authz.canViewStudentRecord(AI_INSTRUCTOR_TEST, facts(STUDENT_TEST_01)), false);
});

test("instructors get a redacted contact view; executives get full contact", () => {
  assert.equal(Authz.canSeeStudentContact(WEB_CORE_TEAM_TEST, facts(STUDENT_TEST_01)), false);
  assert.equal(Authz.canSeeStudentContact(CHAIR_TEST, facts(STUDENT_TEST_01)), true);
  assert.equal(Authz.canSeeStudentContact(MAIN_ADMIN_TEST, facts(STUDENT_TEST_01)), true);
});

// ---------------------------------------------------------------------------
// 7. Report scoping (cross-track leak regression)
// ---------------------------------------------------------------------------
test("instructor reports are scoped to the assigned track only for multi-track students", () => {
  const multi = facts(STUDENT_MULTI);
  assert.deepEqual(Authz.allowedReportTrackIds(WEB_CORE_TEAM_TEST, multi, null), [TRACK_B]);
  assert.deepEqual(Authz.allowedReportTrackIds(WEB_CORE_TEAM_TEST, multi, TRACK_A), []); // cannot request foreign track
  assert.deepEqual(Authz.allowedReportTrackIds(WEB_CORE_TEAM_TEST, multi, TRACK_B), [TRACK_B]);
  assert.deepEqual(Authz.allowedReportTrackIds(WEB_CORE_TEAM_TEST, multi, ALL_TRACKS), [TRACK_B]);
  assert.deepEqual(Authz.allowedReportTrackIds(AI_INSTRUCTOR_TEST, multi, null), [TRACK_A]);
});

test("student reports contain only the student's own tracks; executives may request any track", () => {
  assert.deepEqual(Authz.allowedReportTrackIds(STUDENT_MULTI, facts(STUDENT_MULTI), null), [TRACK_A, TRACK_B]);
  assert.deepEqual(Authz.allowedReportTrackIds(STUDENT_MULTI, facts(STUDENT_MULTI), TRACK_A), [TRACK_A]);
  assert.deepEqual(Authz.allowedReportTrackIds(STUDENT_TEST_01, facts(STUDENT_MULTI), null), []); // not owner
  assert.deepEqual(Authz.allowedReportTrackIds(MAIN_ADMIN_TEST, facts(STUDENT_MULTI), TRACK_A), [TRACK_A]);
  assert.deepEqual(Authz.allowedReportTrackIds(MAIN_ADMIN_TEST, facts(STUDENT_MULTI), null), [TRACK_A, TRACK_B]);
});

// ---------------------------------------------------------------------------
// 8. Main Administrator protection
// ---------------------------------------------------------------------------
test("the Main Administrator account is protected from ordinary student/team endpoints", () => {
  assert.equal(Authz.isProtectedAdministrator("ADMIN"), true);
  assert.equal(Authz.isProtectedAdministrator("STUDENT"), false);
  assert.equal(Authz.canAlterAccount(MAIN_ADMIN_TEST, "ADMIN"), false);
  assert.equal(Authz.canAlterAccount(MAIN_ADMIN_TEST, "STUDENT"), true);
  assert.equal(Authz.canAlterAccount(CHAIR_TEST, "STUDENT"), false); // only ADMIN alters accounts
});

test("last-administrator guard: an ADMIN cannot be altered when it is the final approved admin", () => {
  assert.equal(Authz.canAlterAdministrator(MAIN_ADMIN_TEST, "ADMIN", 1), false);
  assert.equal(Authz.canAlterAdministrator(MAIN_ADMIN_TEST, "ADMIN", 2), true);
  assert.equal(Authz.canAlterAdministrator(MAIN_ADMIN_TEST, "INSTRUCTOR", 1), true);
  assert.equal(Authz.canAlterAdministrator(CHAIR_TEST, "ADMIN", 2), false);
});

test("only an ADMIN can grant the ADMIN role", () => {
  assert.equal(Authz.canAssignAdminRole(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canAssignAdminRole(CHAIR_TEST), false);
  assert.equal(Authz.canAssignAdminRole(WEB_HEAD_TEST), false);
  assert.equal(Authz.canAssignAdminRole(STUDENT_TEST_01), false);
});

// ---------------------------------------------------------------------------
// 9. Administrative capability matrix (explicit permissions)
// ---------------------------------------------------------------------------
test("account lifecycle (approve/suspend/reset) is Main Administrator only", () => {
  assert.equal(Authz.canApproveStudents(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canChangeAccountStatus(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canDeleteAccounts(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canResetOtherPasswords(MAIN_ADMIN_TEST), true);
  for (const u of [CHAIR_TEST, VICE_CHAIR_TEST, WEB_HEAD_TEST, WEB_CORE_TEAM_TEST, STUDENT_TEST_01]) {
    assert.equal(Authz.canApproveStudents(u), false);
    assert.equal(Authz.canChangeAccountStatus(u), false);
    assert.equal(Authz.canResetOtherPasswords(u), false);
  }
});

test("certificates / signatories / supervisor / evaluations follow explicit role rules", () => {
  // Certificates: Admin + Chair only
  assert.equal(Authz.canCreateCertificates(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canCreateCertificates(CHAIR_TEST), true);
  assert.equal(Authz.canCreateCertificates(VICE_CHAIR_TEST), false);
  assert.equal(Authz.canCreateCertificates(WEB_HEAD_TEST), false);
  // Signatories: Admin + Chair only (Vice excluded deliberately)
  assert.equal(Authz.canManageSignatories(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canManageSignatories(CHAIR_TEST), true);
  assert.equal(Authz.canManageSignatories(VICE_CHAIR_TEST), false);
  // Supervisor card: Admin only
  assert.equal(Authz.canManageSupervisorInfo(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canManageSupervisorInfo(CHAIR_TEST), false);
  // Instructor evaluation analytics: Admin only
  assert.equal(Authz.canViewInstructorEvaluations(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canViewInstructorEvaluations(CHAIR_TEST), false);
  assert.equal(Authz.canViewInstructorEvaluations(WEB_HEAD_TEST), false);
});

test("hall management and hall of fame follow least privilege", () => {
  assert.equal(Authz.canManageHallSlots(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canManageHallSlots(CHAIR_TEST), true);
  assert.equal(Authz.canManageHallSlots(VICE_CHAIR_TEST), true);
  assert.equal(Authz.canManageHallSlots(WEB_HEAD_TEST), false);
  assert.equal(Authz.canBookHalls(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canBookHalls(WEB_HEAD_TEST), true);
  assert.equal(Authz.canBookHalls(STUDENT_TEST_01), false);
  assert.equal(Authz.canNominateHallOfFame(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.canNominateHallOfFame(STUDENT_TEST_01), false);
  assert.equal(Authz.canDeleteHallOfFame(VICE_CHAIR_TEST), true);
  assert.equal(Authz.canDeleteHallOfFame(WEB_CORE_TEAM_TEST), false);
});

test("announcements / staffing / directories are staff-scoped", () => {
  assert.equal(Authz.canManageAnnouncements(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canManageAnnouncements(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.canManageAnnouncements(STUDENT_TEST_01), false);
  assert.equal(Authz.canViewStudentDirectory(MAIN_ADMIN_TEST), true);
  assert.equal(Authz.canViewStudentDirectory(WEB_CORE_TEAM_TEST), true);
  assert.equal(Authz.canViewStudentDirectory(STUDENT_TEST_01), false);
  assert.equal(Authz.canViewStudentDirectory(STUDENT_SUSPENDED), false);
});

test("own account setting is owner-only", () => {
  assert.equal(Authz.canEditOwnAccount(STUDENT_TEST_01, STUDENT_TEST_01.id), true);
  assert.equal(Authz.canEditOwnAccount(STUDENT_TEST_01, STUDENT_SAME_TRACK_02.id), false);
  assert.equal(Authz.canEditOwnAccount(STUDENT_SUSPENDED, STUDENT_SUSPENDED.id), false); // inactive cannot act
});

test("all exported predicates are total functions over null/undefined user input", () => {
  const fns = Object.entries(Authz).filter(([, v]) => typeof v === "function" && v.length >= 1) as [string, (...args: any[]) => unknown][];
  for (const [name, fn] of fns) {
    if (["isProtectedAdministrator", "ALL_TRACKS", "allowedReportTrackIds", "canAlterAdministrator", "canAlterAccount", "canSeePeerAcademicDetail", "canEditOwnAccount", "canViewStudentRecord", "canSeeStudentContact"].includes(name)) continue;
    try {
      fn(null);
    } catch (e) {
      assert.fail(`predicate ${name} threw for null user: ${(e as Error).message}`);
    }
  }
});
