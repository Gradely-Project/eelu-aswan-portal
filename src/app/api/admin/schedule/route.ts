import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error || NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const { searchParams } = new URL(req.url);
    const requestedTrackId = searchParams.get("trackId");

    const whereClause: any = {};

    if (user.role === "INSTRUCTOR") {
      // Strictly restrict instructors to their assigned track
      if (!user.assignedTrackId) {
        return NextResponse.json({ schedules: [] });
      }
      if (requestedTrackId && requestedTrackId !== "ALL" && requestedTrackId !== user.assignedTrackId) {
        return NextResponse.json(
          { error: "Unauthorized: You can only view schedules for your assigned track." },
          { status: 403 }
        );
      }
      whereClause.trackId = user.assignedTrackId;
    } else if (user.role === "STUDENT") {
      // Strictly restrict students to their enrolled tracks (L-03)
      const enrolledTrackIds = (user.enrollments || []).map((e) => e.trackId);
      if (enrolledTrackIds.length === 0) {
        return NextResponse.json({ schedules: [] });
      }
      if (requestedTrackId && requestedTrackId !== "ALL") {
        if (!enrolledTrackIds.includes(requestedTrackId)) {
          return NextResponse.json(
            { error: "Unauthorized: You can only view schedules for tracks you are enrolled in." },
            { status: 403 }
          );
        }
        whereClause.trackId = requestedTrackId;
      } else {
        whereClause.trackId = { in: enrolledTrackIds };
      }
    } else if (requestedTrackId && requestedTrackId !== "ALL") {
      whereClause.trackId = requestedTrackId;
    }

    const schedules = await prisma.weeklySchedule.findMany({
      where: whereClause,
      include: {
        track: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ schedules });
  } catch (error) {
    console.error("GET /api/admin/schedule error:", error);
    return NextResponse.json({ error: "Failed to fetch schedules." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error || NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const { action, scheduleId, trackId, dayOfWeek, time, location, topic, sendEmail } = body;

    // Check permissions
    const isLeadership = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(user.role);
    const isInstructor = user.role === "INSTRUCTOR";

    if (!isLeadership && !isInstructor) {
      return NextResponse.json({ error: "Unauthorized access." }, { status: 403 });
    }

    // Broadcast email to students for an existing schedule
    if (action === "BROADCAST") {
      const schedule = await prisma.weeklySchedule.findUnique({
        where: { id: scheduleId },
        include: {
          track: {
            include: {
              enrollments: {
                where: { user: { status: "APPROVED" } },
                include: { user: { select: { id: true, email: true } } },
              },
            },
          },
        },
      });

      if (!schedule) {
        return NextResponse.json({ error: "Schedule not found." }, { status: 404 });
      }

      // If instructor, ensure it's their track
      if (isInstructor && schedule.trackId !== user.assignedTrackId) {
        return NextResponse.json(
          { error: "Instructors can only broadcast to their assigned track." },
          { status: 403 }
        );
      }

      await prisma.announcement.create({
        data: {
          title: `Schedule Broadcast: ${schedule.track.name} Lecture`,
          content: `Official reminder: Lecture scheduled on ${schedule.dayOfWeek} at ${schedule.time}. Topic: "${schedule.topic}". Location: ${schedule.location}.`,
          category: "SCHEDULE",
          targetAudience: "ALL",
          trackId: schedule.trackId,
          authorName: user.name || "Academic Operations",
        },
      });

      await prisma.weeklySchedule.update({
        where: { id: scheduleId },
        data: { emailSent: true },
      });

      return NextResponse.json({
        success: true,
        recipientCount: schedule.track.enrollments.length,
        message: `In-app announcement broadcast sent to all ${schedule.track.enrollments.length} enrolled students in ${schedule.track.name}.`,
      });
    }

    // Creating a new schedule
    if (!trackId || !dayOfWeek || !time || !topic) {
      return NextResponse.json(
        { error: "Track, day, time, and lecture topic are required." },
        { status: 400 }
      );
    }

    // If instructor, enforce that trackId is their assigned track
    if (isInstructor && trackId !== user.assignedTrackId) {
      return NextResponse.json(
        { error: "Instructors can only publish schedules for their assigned track." },
        { status: 403 }
      );
    }

    const schedule = await prisma.weeklySchedule.create({
      data: {
        trackId,
        dayOfWeek,
        time: time.trim(),
        location: location ? location.trim() : "Campus Lab & Online Meet",
        topic: topic.trim(),
        emailSent: !!sendEmail,
      },
      include: {
        track: {
          include: {
            enrollments: {
              where: { user: { status: "APPROVED" } },
              include: { user: { select: { id: true, email: true } } },
            },
          },
        },
      },
    });

    // Also publish to Announcements feed & platform notifications
    await prisma.announcement.create({
      data: {
        title: `Upcoming Lecture: ${topic.trim()} (${schedule.track.name})`,
        content: `Scheduled for ${dayOfWeek} at ${time.trim()}.\nLocation: ${location ? location.trim() : "Campus Lab & Online Meet"}\nTopic: ${topic.trim()}`,
        category: "SCHEDULE",
        trackId: schedule.trackId,
        authorName: `${user.name} (${user.role === "INSTRUCTOR" ? "Track Lead" : "Branch Administration"})`,
      },
    });

    const enrolledStudents = schedule.track.enrollments.map((e) => e.user.email);

    return NextResponse.json({
      success: true,
      schedule,
      recipientCount: enrolledStudents.length,
      message: sendEmail
        ? `Schedule created and broadcast sent to ${enrolledStudents.length} students in ${schedule.track.name}.`
        : `Schedule created for ${schedule.track.name}.`,
    });
  } catch (error) {
    console.error("POST /api/admin/schedule error:", error);
    return NextResponse.json({ error: "Failed to manage schedule." }, { status: 500 });
  }
}
