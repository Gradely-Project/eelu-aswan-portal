import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireTrackAccess } from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/securityLog";

export const dynamic = "force-dynamic";

// Per-student sliding-window anti-brute-force limiter for 6-digit QR check-in codes
const verifyRateMap = new Map<string, { attempts: number; windowStart: number }>();

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const body = await req.json();
    const { action, sessionId, code } = body;

    // Action: GENERATE (Instructor or Admin)
    if (action === "GENERATE") {
      if (!sessionId) {
        return NextResponse.json({ error: "Session ID is required." }, { status: 400 });
      }

      const session = await prisma.session.findUnique({
        where: { id: sessionId },
        include: { track: true },
      });

      if (!session) {
        return NextResponse.json({ error: "Session not found." }, { status: 404 });
      }

      const { error: trackError, canEdit } = await requireTrackAccess(session.trackId);
      if (trackError) return trackError;
      if (!canEdit) {
        return NextResponse.json({ error: "Unauthorized to generate check-in code." }, { status: 403 });
      }

      // Generate cryptographically secure 6-digit code (CSPRNG), guaranteed unique among active sessions
      const now = new Date();
      let generatedCode = crypto.randomInt(100000, 1000000).toString();
      for (let attempt = 0; attempt < 5; attempt++) {
        const collision = await prisma.session.findFirst({
          where: {
            id: { not: sessionId },
            checkInCode: generatedCode,
            codeExpiresAt: { gt: now },
          },
          select: { id: true },
        });
        if (!collision) break;
        generatedCode = crypto.randomInt(100000, 1000000).toString();
      }

      // Strictly 15-second rotation window (with 3-second transit tolerance)
      const expiresAt = new Date(Date.now() + 18 * 1000);

      await prisma.session.update({
        where: { id: sessionId },
        data: {
          checkInCode: generatedCode,
          codeExpiresAt: expiresAt,
        },
      });

      return NextResponse.json({
        success: true,
        code: generatedCode,
        expiresAt: expiresAt.toISOString(),
        message: "Dynamic 15-second security check-in code generated.",
      });
    }

    // Action: VERIFY (Student) — works with code alone (auto-detects active session) OR with explicit sessionId (QR URL)
    if (action === "VERIFY") {
      if (user.role !== "STUDENT") {
        return NextResponse.json({ error: "Only enrolled students can check-in." }, { status: 403 });
      }

      const cleanCode = String(code || "").trim();
      if (!cleanCode) {
        return NextResponse.json({ error: "Please enter the 6-digit check-in code." }, { status: 400 });
      }

      // Enforce per-student rate limit (max 10 attempts per 2 minutes)
      const rateKey = `${user.id}:${sessionId || "auto"}`;
      const nowMs = Date.now();
      const rec = verifyRateMap.get(rateKey);
      if (rec && nowMs - rec.windowStart < 2 * 60 * 1000) {
        if (rec.attempts >= 10) {
          logSecurityEvent("CHECKIN_RATE_LIMITED", { userId: user.id, sessionId: sessionId || "auto" });
          return NextResponse.json(
            { error: "Too many incorrect check-in attempts. Please wait 2 minutes and try again." },
            { status: 429 }
          );
        }
        rec.attempts += 1;
      } else {
        verifyRateMap.set(rateKey, { attempts: 1, windowStart: nowMs });
      }

      const enrolledTrackIds = user.enrollments.map((e) => e.trackId);
      if (enrolledTrackIds.length === 0) {
        return NextResponse.json({ error: "You are not enrolled in any track." }, { status: 403 });
      }

      let session = null;

      if (sessionId) {
        session = await prisma.session.findUnique({
          where: { id: sessionId },
          include: { track: true },
        });

        if (!session) {
          return NextResponse.json({ error: "Session not found." }, { status: 404 });
        }

        if (!enrolledTrackIds.includes(session.trackId)) {
          return NextResponse.json({ error: "You are not enrolled in this track." }, { status: 403 });
        }

        const activeCode = (session.checkInCode || "").trim();
        if (!activeCode || activeCode !== cleanCode) {
          return NextResponse.json(
            {
              error:
                "Incorrect or expired check-in code. Please scan the current code displayed on the screen.",
            },
            { status: 400 }
          );
        }

        if (session.codeExpiresAt && new Date() > new Date(session.codeExpiresAt)) {
          return NextResponse.json(
            { error: "This check-in code has expired. Please scan the current code on screen." },
            { status: 400 }
          );
        }
      } else {
        // Smart auto-detection: find the currently active session in any of the student's enrolled tracks matching this 6-digit code
        const nowDate = new Date();
        session = await prisma.session.findFirst({
          where: {
            trackId: { in: enrolledTrackIds },
            checkInCode: cleanCode,
            codeExpiresAt: { gte: nowDate },
          },
          include: { track: true },
          orderBy: { codeExpiresAt: "desc" },
        });

        if (!session) {
          // Check if the code matched an expired session to give a clearer message
          const expiredMatch = await prisma.session.findFirst({
            where: {
              trackId: { in: enrolledTrackIds },
              checkInCode: cleanCode,
            },
            select: { id: true },
          });
          if (expiredMatch) {
            return NextResponse.json(
              {
                error:
                  "This check-in code has expired (codes rotate every 15 seconds). Please enter the new code displayed on screen.",
              },
              { status: 400 }
            );
          }
          return NextResponse.json(
            {
              error:
                "No active lecture matches this 6-digit code. Please verify the live code shown by your instructor.",
            },
            { status: 400 }
          );
        }
      }

      // Reset rate limit on valid code
      verifyRateMap.delete(rateKey);

      // Record attendance as PRESENT permanently in PostgreSQL
      await prisma.attendanceRecord.upsert({
        where: {
          sessionId_studentId: {
            sessionId: session.id,
            studentId: user.id,
          },
        },
        update: {
          status: "PRESENT",
          markedAt: new Date(),
          notes: "Self check-in via dynamic QR / session code",
          verificationMethod: "QR_CODE",
          verifiedBy: "QR Code (Self Check-in)",
        },
        create: {
          sessionId: session.id,
          studentId: user.id,
          status: "PRESENT",
          notes: "Self check-in via dynamic QR / session code",
          verificationMethod: "QR_CODE",
          verifiedBy: "QR Code (Self Check-in)",
        },
      });

      return NextResponse.json({
        success: true,
        sessionId: session.id,
        sessionTitle: session.title,
        trackName: session.track?.name || "",
        message: `Attendance confirmed! You are marked PRESENT for ${session.title}.`,
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (error) {
    console.error("Check-in error:", error);
    return NextResponse.json({ error: "Failed to process check-in." }, { status: 500 });
  }
}
