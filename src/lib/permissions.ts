import { getCurrentUser } from "./auth";
import { NextResponse } from "next/server";
import {
  ALL_TRACKS,
  canEditTrack,
  canViewConsolidatedReport,
  canViewTrack,
  isExecutive,
  isInstructor,
  isStaff,
  isStudent,
} from "./authorization";

/**
 * Request-level authorization helpers.
 * All decisions are delegated to the central policies in src/lib/authorization.ts
 * so that API routes, server components and the unit tests share one source of truth.
 */

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 }), user: null };
  }
  return { error: null, user };
}

/** Generic "one of these roles" gate. Deny by default for unknown roles. */
export async function requireRoles(roles: string[], forbiddenMessage = "Access denied for your role.") {
  const { error, user } = await requireAuth();
  if (error || !user) return { error, user: null };

  if (!roles.includes(user.role)) {
    return {
      error: NextResponse.json({ error: forbiddenMessage }, { status: 403 }),
      user: null,
    };
  }
  return { error: null, user };
}

export async function requireAdmin() {
  const { error, user } = await requireAuth();
  if (error || !user) return { error, user: null };

  if (user.role !== "ADMIN") {
    return {
      error: NextResponse.json({ error: "Access restricted to Main Administrator." }, { status: 403 }),
      user: null,
    };
  }
  return { error: null, user };
}

/** ADMIN, CHAIR_PERSON, VICE_CHAIR. */
export async function requireAdminOrChair() {
  const { error, user } = await requireAuth();
  if (error || !user) return { error, user: null };

  if (!isExecutive(user)) {
    return {
      error: NextResponse.json({ error: "Access restricted to Executive Leadership." }, { status: 403 }),
      user: null,
    };
  }
  return { error: null, user };
}

export async function requireExecutive() {
  return requireAdminOrChair();
}

/** Any authenticated staff member (executive or instructor). */
export async function requireStaff() {
  const { error, user } = await requireAuth();
  if (error || !user) return { error, user: null };

  if (!isStaff(user)) {
    return {
      error: NextResponse.json({ error: "Access restricted to staff members." }, { status: 403 }),
      user: null,
    };
  }
  return { error: null, user };
}

/**
 * Track-scoped access gate.
 *  - Executive leadership: view + edit every track
 *  - Instructor: only the assigned track (view + edit)
 *  - Student: only enrolled tracks (view only)
 *  - "ALL" pseudo track: executives only (consolidated report)
 */
export async function requireTrackAccess(trackId: string) {
  const { error, user } = await requireAuth();
  if (error || !user) return { error, user: null, canEdit: false };

  if (trackId === ALL_TRACKS) {
    if (!canViewConsolidatedReport(user)) {
      return {
        error: NextResponse.json(
          { error: "Unauthorized: consolidated track reports are restricted to Executive Leadership." },
          { status: 403 }
        ),
        user: null,
        canEdit: false,
      };
    }
    return { error: null, user, canEdit: true };
  }

  // Main Admin has full edit & attendance permissions across all tracks
  if (canEditTrack(user, trackId)) {
    return { error: null, user, canEdit: true };
  }

  if (canViewTrack(user, trackId)) {
    return { error: null, user, canEdit: false };
  }

  // Deny by default, preserving the existing client-facing messages
  if (isInstructor(user)) {
    return {
      error: NextResponse.json({ error: "Unauthorized: You can only access your assigned track." }, { status: 403 }),
      user: null,
      canEdit: false,
    };
  }

  if (isStudent(user)) {
    return {
      error: NextResponse.json({ error: "You are not enrolled in this track." }, { status: 403 }),
      user: null,
      canEdit: false,
    };
  }

  return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }), user: null, canEdit: false };
}
