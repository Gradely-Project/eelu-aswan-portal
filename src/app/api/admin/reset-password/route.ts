import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/securityLog";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAdmin();
    if (error || !user) return error;

    const body = await req.json();
    const { studentId, newPassword } = body;

    if (
      !studentId ||
      typeof studentId !== "string" ||
      !newPassword ||
      typeof newPassword !== "string" ||
      newPassword.trim().length < 6
    ) {
      return NextResponse.json(
        { error: "Please provide the student ID and a new password with at least 6 characters." },
        { status: 400 }
      );
    }

    if (newPassword.trim().length > 128) {
      return NextResponse.json(
        { error: "Password exceeds maximum allowable length (128 characters)." },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: studentId },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Student not found." }, { status: 404 });
    }

    if (targetUser.role === "ADMIN") {
      return NextResponse.json(
        { error: "Cannot reset Main Administrator password via student reset endpoint. Please use Settings in the navigation bar." },
        { status: 403 }
      );
    }

    const hashedPassword = await bcrypt.hash(newPassword.trim(), 10);

    await prisma.user.update({
      where: { id: studentId },
      data: {
        password: hashedPassword,
      },
    });

    logSecurityEvent(
      "PASSWORD_RESET",
      {
        actorId: user.id,
        targetUserId: targetUser.id,
      },
      "SECURITY_INFO"
    );

    return NextResponse.json({
      success: true,
      message: `Password for "${targetUser.name}" has been updated successfully.`,
    });
  } catch (error) {
    console.error("POST /api/admin/reset-password error:", error);
    return NextResponse.json({ error: "Failed to reset password." }, { status: 500 });
  }
}
