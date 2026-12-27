/**
 * Central authorization policy layer (single source of truth).
 *
 * This module is intentionally free of framework / database imports so every
 * policy can be unit-tested with synthetic fixtures (see tests/authorization.test.ts).
 * Route handlers and the request-level helpers in src/lib/permissions.ts delegate
 * their decisions to these pure functions instead of re-implementing role checks.
 *
 * Business rules are derived from README.md:
 *  - ADMIN: manages tracks, approves/suspends accounts, forms each track's team,
 *    scoring settings, and owns the whole portal.
 *  - CHAIR_PERSON / VICE_CHAIR: branch-wide monitoring + attendance / score powers,
 *    without team-management or account-approval powers.
 *  - INSTRUCTOR (track team: HEAD / VICE_HEAD / CORE_TEAM): only inside the
 *    assigned track; sees and edits only their track's students.
 *  - STUDENT: only enrolled tracks and only their own private records.
 *  - Deny by default: unknown roles / missing facts fall through to false.
 */

export type AppRole = "ADMIN" | "CHAIR_PERSON" | "VICE_CHAIR" | "INSTRUCTOR" | "STUDENT";
export type AccountStatus = "PENDING" | "APPROVED" | "SUSPENDED" | "REJECTED";
export type TrackTeamRole = "HEAD" | "VICE_HEAD" | "CORE_TEAM";

/** The pseudo track id that represents "every track" in report / list APIs. */
export const ALL_TRACKS = "ALL";

export interface AuthUser {
  id: string;
  role?: string | null;
  status?: string | null;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  enrollments?: { trackId: string }[] | null;
}

export interface StudentFacts {
  id: string;
  enrolledTrackIds: string[];
}

export type TrackScope =
  | { kind: "all" }
  | { kind: "tracks"; trackIds: string[] }
  | { kind: "none" };

export const EXECUTIVE_ROLES: readonly string[] = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"];
export const STAFF_ROLES: readonly string[] = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR", "INSTRUCTOR"];

/** Account must be explicitly APPROVED before any portal permission applies. */
export function isActiveAccount(user: AuthUser | null | undefined): boolean {
  return !!user && user.status === "APPROVED";
}

export function isAdmin(user: AuthUser | null | undefined): boolean {
  return !!user && user.role === "ADMIN";
}

export function isChairPerson(user: AuthUser | null | undefined): boolean {
  return !!user && user.role === "CHAIR_PERSON";
}

export function isViceChair(user: AuthUser | null | undefined): boolean {
  return !!user && user.role === "VICE_CHAIR";
}

/** ADMIN, CHAIR_PERSON, VICE_CHAIR. */
export function isExecutive(user: AuthUser | null | undefined): boolean {
  return !!user && EXECUTIVE_ROLES.includes(user.role as string);
}

export function isInstructor(user: AuthUser | null | undefined): boolean {
  return !!user && user.role === "INSTRUCTOR";
}

export function isStudent(user: AuthUser | null | undefined): boolean {
  return !!user && user.role === "STUDENT";
}

/** Executive leadership plus track instructors. */
export function isStaff(user: AuthUser | null | undefined): boolean {
  return !!user && STAFF_ROLES.includes(user.role as string);
}

/** Track-team members only (HEAD / VICE_HEAD / CORE_TEAM of assigned track). */
export function isTrackTeamMember(user: AuthUser | null | undefined): boolean {
  return isInstructor(user) && !!user?.assignedTrackId;
}

export function isEnrolledInTrack(user: AuthUser | null | undefined, trackId: string): boolean {
  if (!isStudent(user)) return false;
  return !!user?.enrollments?.some((e) => e.trackId === trackId);
}

/** Instructor is assigned to this exact track. */
export function isAssignedTrackInstructor(user: AuthUser | null | undefined, trackId: string): boolean {
  return isInstructor(user) && !!user?.assignedTrackId && user.assignedTrackId === trackId;
}

/** Track ids the student may see (never includes a wildcard). */
export function enrolledTrackIds(user: AuthUser | null | undefined): string[] {
  if (!isStudent(user)) return [];
  return (user?.enrollments || []).map((e) => e.trackId);
}

/**
 * What tracks a user is allowed to read:
 *  - executive: all tracks
 *  - instructor: only the assigned track
 *  - student: only enrolled tracks
 *  - anything else: none (deny by default)
 */
export function trackScope(user: AuthUser | null | undefined): TrackScope {
  if (!isActiveAccount(user)) return { kind: "none" };
  if (isExecutive(user)) return { kind: "all" };
  if (isInstructor(user)) {
    return user?.assignedTrackId ? { kind: "tracks", trackIds: [user.assignedTrackId] } : { kind: "none" };
  }
  if (isStudent(user)) return { kind: "tracks", trackIds: enrolledTrackIds(user) };
  return { kind: "none" };
}

export function canViewTrack(user: AuthUser | null | undefined, trackId: string | null | undefined): boolean {
  if (!isActiveAccount(user) || !trackId) return false;
  const scope = trackScope(user);
  if (scope.kind === "all") return true;
  if (scope.kind === "tracks") return scope.trackIds.includes(trackId);
  return false;
}

/** Student never edits; instructor edits only own track; executives edit any. */
export function canEditTrack(user: AuthUser | null | undefined, trackId: string | null | undefined): boolean {
  if (!isActiveAccount(user) || !trackId) return false;
  if (isExecutive(user)) return true;
  if (isInstructor(user)) return isAssignedTrackInstructor(user, trackId);
  return false;
}

/** Consolidated ("ALL" / cross-track) reports: executives only. */
export function canViewConsolidatedReport(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && isExecutive(user);
}

// ---------------------------------------------------------------------------
// Administrative powers (Main Administrator protection)
// ---------------------------------------------------------------------------

/** Track creation / rename / deletion and team formation. */
export function canManageTracks(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

export function canManageTrackTeam(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

export function canApproveStudents(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

/** Account activation / suspension / deletion of students and staff. */
export function canChangeAccountStatus(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

export function canDeleteAccounts(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

export function canResetOtherPasswords(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

/** Score weights are editable by Admin and Chair/Vice (README: "Admin or Chair"). */
export function canManageScoring(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && isExecutive(user);
}

/** Report / certificate signatories: Admin + Chairperson only. */
export function canManageSignatories(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && (isAdmin(user) || isChairPerson(user));
}

export function canManageSupervisorInfo(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

export function canViewInstructorEvaluations(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

export function canManageAnnouncements(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && isStaff(user);
}

export function canCreateCertificates(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && (isAdmin(user) || isChairPerson(user));
}

export function canDeleteCertificates(user: AuthUser | null | undefined): boolean {
  return canCreateCertificates(user);
}

/** Hall slot creation/edit, and hall booking. */
export function canManageHallSlots(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && isExecutive(user);
}

export function canBookHalls(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && (isExecutive(user) || isInstructor(user));
}

export function canNominateHallOfFame(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && isStaff(user);
}

export function canDeleteHallOfFame(user: AuthUser | null | undefined): boolean {
  return isExecutive(user) && isActiveAccount(user);
}

export function canConfigureLeaderboardAnonymity(user: AuthUser | null | undefined): boolean {
  return isAdmin(user);
}

/** Student directory (pending / approved list). Staff only; instructors are scoped. */
export function canViewStudentDirectory(user: AuthUser | null | undefined): boolean {
  return isActiveAccount(user) && isStaff(user);
}

/**
 * The Main Administrator account is immutable through the ordinary
 * student / team endpoints. Only the ADMIN account itself (or DB-level
 * maintenance) may change it, so a mis-click can never demote or suspend
 * the final administrator.
 */
export function isProtectedAdministrator(targetRole: string | null | undefined): boolean {
  return targetRole === "ADMIN";
}

export function canAlterAccount(user: AuthUser | null | undefined, targetRole: string | null | undefined): boolean {
  if (!isAdmin(user)) return false;
  return !isProtectedAdministrator(targetRole);
}

/**
 * "Last administrator" guard: an ADMIN account may only be changed when at least
 * one other approved ADMIN exists. (Ordinary endpoints already block ADMIN
 * targets; this covers future admin-management screens.)
 */
export function canAlterAdministrator(actor: AuthUser | null | undefined, targetRole: string | null | undefined, approvedAdminCount: number): boolean {
  if (!isAdmin(actor)) return false;
  if (!isProtectedAdministrator(targetRole)) return true;
  return approvedAdminCount > 1;
}

/** Only an ADMIN may grant or revoke the ADMIN role. */
export function canAssignAdminRole(actor: AuthUser | null | undefined): boolean {
  return isAdmin(actor);
}

// ---------------------------------------------------------------------------
// Student records / privacy
// ---------------------------------------------------------------------------

/**
 * Can `viewer` read the private academic record of the student described by `student`?
 *  - executives: any student
 *  - instructor: only a student enrolled in the instructor's assigned track
 *  - student: only themselves
 *  - deny by default otherwise
 */
export function canViewStudentRecord(viewer: AuthUser | null | undefined, student: StudentFacts | null | undefined): boolean {
  if (!isActiveAccount(viewer) || !student) return false;
  if (isExecutive(viewer)) return true;
  if (isInstructor(viewer)) {
    return !!viewer?.assignedTrackId && student.enrolledTrackIds.includes(viewer.assignedTrackId);
  }
  if (isStudent(viewer)) return viewer?.id === student.id;
  return false;
}

/**
 * Track ids that may be included in a student's report for this viewer.
 * Executives: every requested track. Instructor: their assigned track only.
 * Student (self): every own track. `requested` is honoured only if allowed.
 */
export function allowedReportTrackIds(viewer: AuthUser | null | undefined, student: StudentFacts, requested: string | null | undefined): string[] | null {
  if (!isActiveAccount(viewer)) return [];
  const requestedIds = requested && requested !== ALL_TRACKS ? [requested] : null;
  if (isExecutive(viewer)) return requestedIds ?? student.enrolledTrackIds;
  if (isInstructor(viewer)) {
    const assigned = viewer?.assignedTrackId;
    if (!assigned || !student.enrolledTrackIds.includes(assigned)) return [];
    if (requestedIds && !requestedIds.includes(assigned)) return [];
    return [assigned];
  }
  if (isStudent(viewer) && viewer?.id === student.id) {
    if (requestedIds) return student.enrolledTrackIds.filter((id) => requestedIds.includes(id));
    return student.enrolledTrackIds;
  }
  return [];
}

/**
 * Whether the viewer is allowed to see the student's personal contact fields
 * (personal email + phone). Instructors get a redacted view (university email
 * only), executives get the full record, students only their own record.
 */
export function canSeeStudentContact(viewer: AuthUser | null | undefined, student: StudentFacts): boolean {
  if (!isActiveAccount(viewer)) return false;
  if (isExecutive(viewer)) return true;
  if (isStudent(viewer)) return viewer?.id === student.id;
  return false; // instructors: redacted
}

/**
 * Leaders in the same track must not see each other's private attendance / bonus
 * details in the leaderboard. Only the viewer themselves gets the full detail.
 */
export function canSeePeerAcademicDetail(viewer: AuthUser | null | undefined, targetStudentId: string): boolean {
  if (!isActiveAccount(viewer)) return false;
  if (isStudent(viewer)) return viewer?.id === targetStudentId;
  return isStaff(viewer);
}

/** Only the owner (or an executive) may edit a student's own account settings. */
export function canEditOwnAccount(user: AuthUser | null | undefined, ownerId: string): boolean {
  if (!isActiveAccount(user)) return false;
  return user?.id === ownerId;
}
