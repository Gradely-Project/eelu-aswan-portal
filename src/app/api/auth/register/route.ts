import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent } from "@/lib/securityLog";

// Sliding window anti-spam rate limiter for registration
interface RegRateRecord {
  count: number;
  firstAttempt: number;
}
const regRateLimitMap = new Map<string, RegRateRecord>();

function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

function cleanExpiredRegRecords() {
  const now = Date.now();
  regRateLimitMap.forEach((record, key) => {
    if (now - record.firstAttempt > 10 * 60 * 1000) {
      regRateLimitMap.delete(key);
    }
  });
}

export async function POST(req: Request) {
  try {
    cleanExpiredRegRecords();

    const clientIp = getClientIp(req);
    const now = Date.now();
    const rateRecord = regRateLimitMap.get(clientIp);

    if (rateRecord) {
      if (rateRecord.count >= 5 && now - rateRecord.firstAttempt < 10 * 60 * 1000) {
        const remainingMinutes = Math.ceil((10 * 60 * 1000 - (now - rateRecord.firstAttempt)) / 60000);
        logSecurityEvent("REGISTER_RATE_LIMITED", { ip: clientIp });
        return NextResponse.json(
          {
            error: `تم تجاوز الحد المسموح به لطلبات التسجيل من نفس الجهاز. يرجى الانتظار ${remainingMinutes} دقيقة قبل المحاولة مجدداً.`,
          },
          { status: 429 }
        );
      }
    }

    const body = await req.json();
    const {
      name,
      email,
      password,
      phone,
      college,
      academicYear,
      universityEmail,
      universityId,
      trackIds,
    } = body;

    if (
      !name ||
      !email ||
      !password ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return NextResponse.json(
        { error: "Please enter your full name, personal email address, and password." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json(
        { error: "Please provide a valid personal email address." },
        { status: 400 }
      );
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "Password must be between 6 and 128 characters." },
        { status: 400 }
      );
    }

    if (name.trim().length > 100) {
      return NextResponse.json(
        { error: "Name is too long (maximum 100 characters)." },
        { status: 400 }
      );
    }

    if (!phone || String(phone).trim().length > 30) {
      return NextResponse.json(
        { error: "Please provide a valid phone / WhatsApp number (max 30 characters)." },
        { status: 400 }
      );
    }

    if (!college || String(college).trim().length > 100) {
      return NextResponse.json(
        { error: "Please select a valid faculty (IT or BA)." },
        { status: 400 }
      );
    }

    if (!academicYear || String(academicYear).trim().length > 50) {
      return NextResponse.json(
        { error: "Please select a valid academic year." },
        { status: 400 }
      );
    }

    if (!universityId || String(universityId).trim().length > 50) {
      return NextResponse.json(
        { error: "Please enter a valid University Student ID (max 50 characters)." },
        { status: 400 }
      );
    }

    const normalizedUniEmail = (universityEmail || "").trim().toLowerCase();
    if (!normalizedUniEmail) {
      return NextResponse.json(
        { error: "البريد الجامعي الرسمي مطلوب كشرط أساسي للتسجيل والتحقق الأكاديمي." },
        { status: 400 }
      );
    }

    if (!normalizedUniEmail.endsWith("@eelu.edu.eg")) {
      return NextResponse.json(
        { error: "يجب أن ينتهي البريد الجامعي بنطاق الجامعة الرسمي: @eelu.edu.eg (مثال: student_id@eelu.edu.eg)" },
        { status: 400 }
      );
    }

    if (!trackIds || !Array.isArray(trackIds) || trackIds.length === 0) {
      return NextResponse.json(
        { error: "Please select at least one track to enroll in." },
        { status: 400 }
      );
    }

    const uniqueTrackIds = Array.from(
      new Set(trackIds.filter((id: unknown): id is string => typeof id === "string" && id.trim().length > 0))
    );
    if (uniqueTrackIds.length === 0 || uniqueTrackIds.length > 20) {
      return NextResponse.json(
        { error: "Please select valid tracks to enroll in." },
        { status: 400 }
      );
    }

    const validTracks = await prisma.track.findMany({
      where: { id: { in: uniqueTrackIds } },
      select: { id: true },
    });
    if (validTracks.length !== uniqueTrackIds.length) {
      return NextResponse.json(
        { error: "One or more selected tracks are invalid." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            "Unable to complete registration with these details. If you already have an account, please sign in or contact branch administration.",
        },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create student with PENDING status
    const student = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        phone: phone.trim(),
        college: college.trim(),
        academicYear: academicYear.trim(),
        universityEmail: universityEmail ? universityEmail.trim().toLowerCase() : null,
        universityId: universityId.trim(),
        role: "STUDENT",
        status: "PENDING", // Wait for Main Admin approval
        enrollments: {
          create: uniqueTrackIds.map((trackId: string) => ({
            trackId,
          })),
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
      },
    });

    // Record registration attempt count for rate limiting
    const existingRec = regRateLimitMap.get(clientIp);
    if (existingRec) {
      existingRec.count += 1;
    } else {
      regRateLimitMap.set(clientIp, { count: 1, firstAttempt: now });
    }

    return NextResponse.json({
      success: true,
      message:
        "Registration submitted successfully! Your account is pending administrator review and will be activated once approved.",
      user: {
        id: student.id,
        name: student.name,
        email: student.email,
        status: student.status,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred during registration. Please try again." },
      { status: 500 }
    );
  }
}
