import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/permissions";
import { signJwtToken, COOKIE_NAME } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

// Anti-abuse rate limiter for profile & password updates
const changePasswordRateLimitMap = new Map<string, { count: number; firstAttempt: number }>();

function cleanExpiredChangePasswordRecords() {
  const now = Date.now();
  changePasswordRateLimitMap.forEach((record, key) => {
    if (now - record.firstAttempt > 5 * 60 * 1000) {
      changePasswordRateLimitMap.delete(key);
    }
  });
}

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    cleanExpiredChangePasswordRecords();
    const now = Date.now();
    const rateRecord = changePasswordRateLimitMap.get(user.id);
    if (rateRecord) {
      if (rateRecord.count >= 5 && now - rateRecord.firstAttempt < 5 * 60 * 1000) {
        const remainingSeconds = Math.ceil((5 * 60 * 1000 - (now - rateRecord.firstAttempt)) / 1000);
        return NextResponse.json(
          {
            error: `تم تجاوز الحد المسموح به لتعديل البيانات. يرجى الانتظار ${remainingSeconds} ثانية والمحاولة مجدداً.`,
          },
          { status: 429 }
        );
      }
    }

    const body = await req.json();
    const { currentPassword, newPassword, confirmPassword, phone } = body;

    const updateData: any = {};
    let isPasswordChanging = false;

    // Update phone if supplied
    if (phone !== undefined) {
      updateData.phone = String(phone).trim().substring(0, 30);
    }

    // Update password if supplied
    if (newPassword && typeof newPassword === "string" && newPassword.trim() !== "") {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.id },
        select: { password: true },
      });

      if (!dbUser) {
        return NextResponse.json({ error: "User account not found." }, { status: 404 });
      }

      if (!currentPassword) {
        return NextResponse.json(
          { error: "يرجى إدخال كلمة المرور الحالية لتأكيد التغيير وحماية حسابك." },
          { status: 400 }
        );
      }

      const isCurrentValid = await bcrypt.compare(String(currentPassword), dbUser.password);
      if (!isCurrentValid) {
        return NextResponse.json(
          { error: "كلمة المرور الحالية غير صحيحة. يرجى التحقق وإعادة المحاولة." },
          { status: 400 }
        );
      }

      if (newPassword.length < 6 || newPassword.length > 128) {
        return NextResponse.json(
          { error: "New password must be between 6 and 128 characters." },
          { status: 400 }
        );
      }

      if (confirmPassword && newPassword !== confirmPassword) {
        return NextResponse.json(
          { error: "New passwords do not match." },
          { status: 400 }
        );
      }

      updateData.password = await bcrypt.hash(newPassword, 10);
      isPasswordChanging = true;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: "Please provide a new password or phone number to update." },
        { status: 400 }
      );
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        trackTeamRole: true,
        assignedTrackId: true,
      },
    });

    const existingRec = changePasswordRateLimitMap.get(user.id);
    if (existingRec) {
      existingRec.count += 1;
    } else {
      changePasswordRateLimitMap.set(user.id, { count: 1, firstAttempt: now });
    }

    await logAudit({
      actorId: user.id,
      actorRole: user.role,
      action: isPasswordChanging ? "PASSWORD_CHANGED" : "PROFILE_UPDATED",
      resourceType: "USER",
      resourceId: user.id,
    });

    const response = NextResponse.json({
      success: true,
      user: updatedUser,
      message: "Account profile and credentials updated successfully.",
    });

    // Session Invalidation: If password changed, issue a fresh token with updated hash fingerprint
    // All other sessions across devices with previous password hash are instantly invalidated
    if (isPasswordChanging && updateData.password) {
      const newToken = signJwtToken({
        userId: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        trackTeamRole: updatedUser.trackTeamRole,
        assignedTrackId: updatedUser.assignedTrackId,
        pwdHash: updateData.password.substring(0, 10),
      });

      response.cookies.set({
        name: COOKIE_NAME,
        value: newToken,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7, // 7 days
      });
    }

    return response;
  } catch (err) {
    console.error("Profile/password update error:", err);
    return NextResponse.json(
      { error: "Failed to update account details." },
      { status: 500 }
    );
  }
}
