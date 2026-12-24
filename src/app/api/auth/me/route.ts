import { NextResponse } from "next/server";
import { verifyJwtToken, COOKIE_NAME } from "@/lib/auth";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const decoded = verifyJwtToken(token);
    if (!decoded?.userId) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    // Single DB query covering suspension check, password-hash invalidation, and profile payload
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

    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    if (user.status === "SUSPENDED") {
      const resp = NextResponse.json(
        {
          user: null,
          isSuspended: true,
          error: "تم تجميد حسابك بواسطة إدارة الفرع.",
        },
        { status: 403 }
      );
      resp.cookies.delete(COOKIE_NAME);
      return resp;
    }

    if (user.status !== "APPROVED") {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    if (decoded.pwdHash && user.password && user.password.substring(0, 10) !== decoded.pwdHash) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          college: user.college,
          academicYear: user.academicYear,
          role: user.role,
          trackTeamRole: user.trackTeamRole,
          assignedTrackId: user.assignedTrackId,
          assignedTrack: user.assignedTrack,
          enrollments: user.enrollments,
        },
      },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Auth me error:", error);
    return NextResponse.json({ error: "Failed to fetch user" }, { status: 500 });
  }
}
