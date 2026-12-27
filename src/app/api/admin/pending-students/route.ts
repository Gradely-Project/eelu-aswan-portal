import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/securityLog";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    if (!["ADMIN", "CHAIR_PERSON", "VICE_CHAIR", "INSTRUCTOR"].includes(user.role)) {
      return NextResponse.json({ error: "Access restricted to authorized branch staff." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const filterStatus = searchParams.get("status"); // "PENDING", "APPROVED", "SUSPENDED", "REJECTED", or null for all
    const filterTrackId = searchParams.get("trackId");

    const whereClause: any = { role: "STUDENT" };
    const ALLOWED_STATUSES = ["PENDING", "APPROVED", "SUSPENDED", "REJECTED", "ALL"];
    if (filterStatus && filterStatus !== "ALL") {
      if (!ALLOWED_STATUSES.includes(filterStatus)) {
        return NextResponse.json({ error: "Invalid status filter." }, { status: 400 });
      }
      whereClause.status = filterStatus;
    }

    const baseStatsWhere: any = { role: "STUDENT" };

    // If INSTRUCTOR, strictly restrict to students enrolled in their assigned track
    if (user.role === "INSTRUCTOR") {
      if (!user.assignedTrackId) {
        return NextResponse.json({
          students: [],
          stats: { totalCount: 0, pendingCount: 0, approvedCount: 0, suspendedCount: 0, rejectedCount: 0 },
        });
      }
      whereClause.enrollments = {
        some: { trackId: user.assignedTrackId },
      };
      baseStatsWhere.enrollments = {
        some: { trackId: user.assignedTrackId },
      };
    } else if (filterTrackId && filterTrackId !== "ALL") {
      whereClause.enrollments = {
        some: { trackId: filterTrackId },
      };
      baseStatsWhere.enrollments = {
        some: { trackId: filterTrackId },
      };
    }

    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");
    const usePagination = Boolean(pageParam || limitParam);
    const page = Math.max(1, parseInt(pageParam || "1", 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(limitParam || "50", 10) || 50));

    const [students, statusCounts] = await Promise.all([
      prisma.user.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        ...(usePagination ? { skip: (page - 1) * limit, take: limit } : {}),
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          college: true,
          academicYear: true,
          universityId: true,
          universityEmail: true,
          assignedTrackId: true,
          lastLoginAt: true,
          createdAt: true,
          enrollments: {
            select: {
              id: true,
              trackId: true,
              track: {
                select: { id: true, name: true },
              },
            },
          },
        },
      }),
      prisma.user.groupBy({
        by: ["status"],
        where: baseStatsWhere,
        _count: { _all: true },
      }),
    ]);

    const countMap = new Map(statusCounts.map((row) => [row.status, row._count._all]));
    const pendingCount = countMap.get("PENDING") || 0;
    const approvedCount = countMap.get("APPROVED") || 0;
    const suspendedCount = countMap.get("SUSPENDED") || 0;
    const rejectedCount = countMap.get("REJECTED") || 0;
    const totalCount = pendingCount + approvedCount + suspendedCount + rejectedCount;

    const isExecutive = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(user.role);

    // Privacy protection: Restrict personal phone numbers and personal emails to executive leadership
    const sanitizedStudents = students.map((st) => {
      if (isExecutive) {
        return st;
      }
      return {
        ...st,
        phone: null, // Keep personal WhatsApp/phone confidential from peer track heads
        email: st.universityEmail || "confidential@student.eelu.edu.eg",
      };
    });

    return NextResponse.json(
      {
        students: sanitizedStudents,
        stats: {
          totalCount,
          pendingCount,
          approvedCount,
          suspendedCount,
          rejectedCount,
        },
      },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/admin/pending-students error:", error);
    return NextResponse.json({ error: "Failed to fetch student directory." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { error, user } = await requireAdmin();
    if (error || !user) return error;

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");

    if (!studentId) {
      return NextResponse.json({ error: "Student ID is required." }, { status: 400 });
    }

    const targetStudent = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, name: true, role: true },
    });

    if (!targetStudent) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    if (targetStudent.role === "ADMIN") {
      return NextResponse.json({ error: "Cannot delete an Administrator account." }, { status: 400 });
    }

    // Permanently delete all cascading records atomically
    await prisma.$transaction([
      prisma.attendanceRecord.deleteMany({ where: { studentId } }),
      prisma.taskSubmission.deleteMany({ where: { studentId } }),
      prisma.bonusPoint.deleteMany({ where: { studentId } }),
      prisma.trackEnrollment.deleteMany({ where: { userId: studentId } }),
      prisma.sessionEvaluation.deleteMany({ where: { studentId } }),
      prisma.certificate.deleteMany({ where: { studentId } }),
      prisma.user.delete({ where: { id: studentId } }),
    ]);

    logSecurityEvent(
      "STUDENT_DELETED",
      { actorId: user.id, targetUserId: studentId },
      "SECURITY_WARN"
    );

    return NextResponse.json({
      success: true,
      message: `Account for "${targetStudent.name}" permanently deleted from database.`,
    });
  } catch (error) {
    console.error("DELETE /api/admin/pending-students error:", error);
    return NextResponse.json({ error: "Failed to permanently delete student." }, { status: 500 });
  }
}
