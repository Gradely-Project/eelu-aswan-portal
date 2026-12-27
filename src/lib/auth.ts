import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("CRITICAL SECURITY ERROR: JWT_SECRET environment variable is missing or too short in production.");
  }
  return "dev-only-local-jwt-secret-change-in-prod";
}

export const COOKIE_NAME = "branch_session";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  pwdHash?: string;
  jti?: string;
}

export function signJwtToken(payload: SessionPayload): string {
  const tokenPayload = {
    ...payload,
    jti: payload.jti || crypto.randomUUID(),
  };
  return jwt.sign(tokenPayload, getJwtSecret(), {
    algorithm: "HS256",
    expiresIn: "7d",
    issuer: "eelu-aswan-branch",
    audience: "eelu-portal-users",
  });
}

export function verifyJwtToken(token: string): SessionPayload | null {
  const secret = getJwtSecret();
  try {
    return jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: "eelu-aswan-branch",
      audience: "eelu-portal-users",
    }) as SessionPayload;
  } catch {
    // Fallback verification for active sessions created prior to issuer/audience configuration
    try {
      return jwt.verify(token, secret, { algorithms: ["HS256"] }) as SessionPayload;
    } catch {
      return null;
    }
  }
}

export async function getCurrentUser() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const decoded = verifyJwtToken(token);
    if (!decoded || !decoded.userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        phone: true,
        college: true,
        academicYear: true,
        universityId: true,
        universityEmail: true,
        role: true,
        status: true,
        trackTeamRole: true,
        assignedTrackId: true,
        assignedTrack: {
          select: {
            id: true,
            name: true,
          },
        },
        enrollments: {
          select: {
            id: true,
            trackId: true,
            track: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!user || user.status !== "APPROVED") return null;

    // Session Invalidation: If token carries a password hash stamp and it differs from current password, invalidate session
    if (decoded.pwdHash && user.password && user.password.substring(0, 10) !== decoded.pwdHash) {
      return null;
    }

    // Never return password hash to downstream callers
    const { password: _passwordHash, ...safeUser } = user;
    void _passwordHash;
    return safeUser;
  } catch (error) {
    console.error("getCurrentUser error:", error);
    return null;
  }
}
