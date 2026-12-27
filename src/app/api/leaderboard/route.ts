import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireTrackAccess, requireAuth } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const trackId = searchParams.get("trackId");

    if (!trackId) {
      return NextResponse.json({ error: "Track ID is required." }, { status: 400 });
    }

    const { error, user } = await requireTrackAccess(trackId);
    if (error || !user) return error;

    // Run metadata, counts, and student scoring data concurrently in 1 parallel batch
    const [track, anonSetting, settings, totalSessions, totalTasks, students] = await Promise.all([
      prisma.track.findUnique({
        where: { id: trackId },
        select: { id: true, name: true, description: true },
      }),
      prisma.systemSetting.findUnique({
        where: { key: "leaderboard_anonymous_mode" },
        select: { value: true },
      }),
      prisma.scoreSetting.upsert({
        where: { id: "default" },
        update: {},
        create: {
          id: "default",
          attendancePoints: 10.0,
          taskWeight: 1.0,
          bonusWeight: 1.0,
        },
      }),
      prisma.session.count({ where: { trackId } }),
      prisma.task.count({ where: { trackId } }),
      prisma.user.findMany({
        where: {
          role: "STUDENT",
          status: "APPROVED",
          enrollments: {
            some: { trackId },
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          universityEmail: true,
          phone: true,
          college: true,
          academicYear: true,
          attendances: {
            where: {
              session: { trackId },
            },
            select: {
              status: true,
            },
          },
          taskSubmissions: {
            where: {
              task: { trackId },
              score: { not: null },
            },
            select: {
              score: true,
              task: { select: { title: true, maxScore: true } },
            },
          },
          bonusPoints: {
            where: { trackId },
            select: {
              id: true,
              points: true,
              reason: true,
              awardedBy: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
          },
        },
      }),
    ]);

    if (!track) {
      return NextResponse.json({ error: "Track not found." }, { status: 404 });
    }

    const isAnonymousMode = anonSetting?.value === "true";

    // Calculate scores for each student
    const leaderboard = students.map((st) => {
      // Attendance
      const presentCount = st.attendances.filter((a) => a.status === "PRESENT").length;
      const absentCount = st.attendances.filter((a) => a.status === "ABSENT").length;
      const excusedCount = st.attendances.filter((a) => a.status === "EXCUSED").length;
      const attendanceScore = presentCount * settings.attendancePoints;
      const attendanceRate = totalSessions > 0 ? Math.round((presentCount / totalSessions) * 100) : 100;

      // Tasks
      const tasksSum = st.taskSubmissions.reduce((sum, sub) => sum + (sub.score || 0), 0);
      const tasksScore = Math.round(tasksSum * settings.taskWeight * 10) / 10;
      const submittedTasksCount = st.taskSubmissions.length;

      // Bonus
      const bonusSum = st.bonusPoints.reduce((sum, b) => sum + b.points, 0);
      const bonusScore = Math.round(bonusSum * settings.bonusWeight * 10) / 10;

      // Total
      const totalScore = Math.round((attendanceScore + tasksScore + bonusScore) * 10) / 10;

      return {
        id: st.id,
        name: st.name,
        email: st.email,
        universityEmail: st.universityEmail,
        phone: st.phone,
        college: st.college,
        academicYear: st.academicYear,
        presentCount,
        absentCount,
        excusedCount,
        attendanceRate,
        attendanceScore,
        submittedTasksCount,
        tasksScore,
        bonusScore,
        bonusList: st.bonusPoints,
        totalScore,
      };
    });

    // Sort descending by total score, then tiebreak by tasks, then attendance, then name
    leaderboard.sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (b.tasksScore !== a.tasksScore) return b.tasksScore - a.tasksScore;
      if (b.attendanceScore !== a.attendanceScore) return b.attendanceScore - a.attendanceScore;
      return a.name.localeCompare(b.name);
    });

    // Assign Fair Competition Ranking (Students with identical scores share the exact same rank)
    let currentRank = 1;
    const rankedLeaderboard = leaderboard.map((st, index, arr) => {
      if (index > 0 && st.totalScore === arr[index - 1].totalScore) {
        // Shared rank with predecessor
      } else {
        currentRank = index + 1;
      }
      return {
        ...st,
        rank: currentRank,
      };
    });

    // Privacy protection: Mask personal/sensitive peer details for students and align instructor contact masking (L-06, PRV-01, PRV-02)
    const finalLeaderboard = rankedLeaderboard.map((st) => {
      const { universityEmail, ...rest } = st;
      if (user.role === "STUDENT" && st.id !== user.id) {
        if (isAnonymousMode) {
          return {
            ...rest,
            name: `Participant #${st.rank} (مشارك)`,
            email: "masked@academy.internal",
            phone: null,
            college: "Confidential",
            academicYear: "-",
            presentCount: 0,
            absentCount: 0,
            excusedCount: 0,
            attendanceRate: 0,
            bonusList: [],
          };
        }
        return {
          ...rest,
          phone: null, // Keep personal WhatsApp/phone private among peers
          email: "confidential@student.eelu.edu.eg",
          presentCount: 0, // Protect private absence/attendance counts from peer harvesting
          absentCount: 0,
          excusedCount: 0,
          attendanceRate: 0,
          bonusList: [],
        };
      }
      if (user.role === "INSTRUCTOR") {
        return {
          ...rest,
          phone: null,
          email: universityEmail || "confidential@student.eelu.edu.eg",
        };
      }
      return rest;
    });

    return NextResponse.json(
      {
        track,
        settings,
        isAnonymousMode,
        stats: {
          totalStudents: students.length,
          totalSessions,
          totalTasks,
        },
        leaderboard: finalLeaderboard,
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/leaderboard error:", error);
    return NextResponse.json({ error: "Failed to load leaderboard." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    if (user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Unauthorized: Only Main Administrator can configure leaderboard anonymous mode." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { anonymousMode } = body;

    await prisma.systemSetting.upsert({
      where: { key: "leaderboard_anonymous_mode" },
      update: { value: anonymousMode ? "true" : "false" },
      create: { key: "leaderboard_anonymous_mode", value: anonymousMode ? "true" : "false" },
    });

    return NextResponse.json({
      success: true,
      anonymousMode: !!anonymousMode,
      message: anonymousMode
        ? "Anonymous Leaderboard Mode enabled. Other students are now masked from student view."
        : "Standard Leaderboard Mode restored. Student names are now visible to everyone.",
    });
  } catch (error) {
    console.error("POST /api/leaderboard error:", error);
    return NextResponse.json({ error: "Failed to update leaderboard settings." }, { status: 500 });
  }
}
