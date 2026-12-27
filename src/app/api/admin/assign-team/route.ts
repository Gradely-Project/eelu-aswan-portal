import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/securityLog";

export const dynamic = "force-dynamic";

const TEAM_MEMBER_META_PREFIX = "team_member_meta:";

export async function GET() {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const [instructors, metaRows] = await Promise.all([
      prisma.user.findMany({
        where: {
          role: "INSTRUCTOR",
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          trackTeamRole: true,
          assignedTrackId: true,
          assignedTrack: {
            select: {
              id: true,
              name: true,
            },
          },
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.systemSetting.findMany({
        where: { key: { startsWith: TEAM_MEMBER_META_PREFIX } },
      }),
    ]);

    const memberMeta: Record<
      string,
      { photoDataUrl?: string | null; linkedinUrl?: string | null; showOnPublicPage?: boolean }
    > = {};
    for (const row of metaRows) {
      try {
        memberMeta[row.key.slice(TEAM_MEMBER_META_PREFIX.length)] = JSON.parse(row.value);
      } catch {}
    }

    return NextResponse.json({ instructors, memberMeta });
  } catch (error) {
    console.error("GET /api/admin/assign-team error:", error);
    return NextResponse.json({ error: "Failed to fetch instructors directory." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { error, user: actor } = await requireAdmin();
    if (error || !actor) return error;

    const body = await req.json();
    const { userId, photoDataUrl, linkedinUrl, showOnPublicPage } = body;

    if (!userId || typeof userId !== "string") {
      return NextResponse.json({ error: "Team member ID is required." }, { status: 400 });
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, role: true },
    });
    if (!target || target.role !== "INSTRUCTOR") {
      return NextResponse.json({ error: "Track team member not found." }, { status: 404 });
    }

    let safePhoto: string | null = null;
    if (photoDataUrl !== undefined && photoDataUrl !== null && String(photoDataUrl).trim() !== "") {
      const rawPhoto = String(photoDataUrl).trim();
      if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(rawPhoto)) {
        return NextResponse.json(
          { error: "Unsupported photo format. Please upload a JPG, PNG, or WebP image." },
          { status: 400 }
        );
      }
      if (rawPhoto.length > 550_000) {
        return NextResponse.json(
          { error: "Cropped photo is too large. Please choose a smaller image." },
          { status: 400 }
        );
      }
      safePhoto = rawPhoto;
    }

    let safeLinkedin: string | null = null;
    if (linkedinUrl !== undefined && linkedinUrl !== null && String(linkedinUrl).trim() !== "") {
      const rawUrl = String(linkedinUrl).trim();
      if (/^(javascript|data|vbscript|file):/i.test(rawUrl)) {
        return NextResponse.json({ error: "Invalid LinkedIn URL protocol." }, { status: 400 });
      }
      const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
      try {
        const parsed = new URL(candidate);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          return NextResponse.json({ error: "Invalid LinkedIn URL protocol." }, { status: 400 });
        }
        safeLinkedin = parsed.toString().slice(0, 300);
      } catch {
        return NextResponse.json({ error: "Please provide a valid LinkedIn URL." }, { status: 400 });
      }
    }

    const payload = {
      photoDataUrl: safePhoto,
      linkedinUrl: safeLinkedin,
      showOnPublicPage: showOnPublicPage !== false,
    };

    await prisma.systemSetting.upsert({
      where: { key: `${TEAM_MEMBER_META_PREFIX}${userId}` },
      update: { value: JSON.stringify(payload) },
      create: { key: `${TEAM_MEMBER_META_PREFIX}${userId}`, value: JSON.stringify(payload) },
    });

    logSecurityEvent(
      "CONFIG_UPDATED",
      { actorId: actor.id, targetUserId: userId, scope: "team_member_meta" },
      "SECURITY_INFO"
    );

    return NextResponse.json({
      success: true,
      meta: payload,
      message: `Public profile updated for ${target.name}.`,
    });
  } catch (error) {
    console.error("PATCH /api/admin/assign-team error:", error);
    return NextResponse.json({ error: "Failed to update team member profile." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { error, user: actor } = await requireAdmin();
    if (error || !actor) return error;

    const body = await req.json();
    const { name, email, password, trackId, trackTeamRole, removeUserId } = body;

    // Handle removal of instructor
    if (removeUserId) {
      const targetUser = await prisma.user.findUnique({
        where: { id: removeUserId },
        select: { role: true },
      });

      if (targetUser?.role === "ADMIN") {
        return NextResponse.json(
          { error: "Cannot demote or remove the Main Administrator account." },
          { status: 400 }
        );
      }

      await prisma.user.update({
        where: { id: removeUserId },
        data: {
          assignedTrackId: null,
          trackTeamRole: null,
          role: "STUDENT",
        },
      });
      logSecurityEvent(
        "ROLE_CHANGED",
        { actorId: actor.id, targetUserId: removeUserId, newRole: "STUDENT", action: "REMOVE_TEAM" },
        "SECURITY_INFO"
      );
      return NextResponse.json({ success: true, message: "Member removed from track leadership team successfully." });
    }

    if (!name || !email || !trackId || !trackTeamRole) {
      return NextResponse.json(
        { error: "Please provide all required fields (Name, Email, Track, and Team Role)." },
        { status: 400 }
      );
    }

    const validRoles = ["HEAD", "VICE_HEAD", "CORE_TEAM"];
    if (!validRoles.includes(trackTeamRole)) {
      return NextResponse.json(
        { error: "Invalid role selected. Valid roles: Head, Vice Head, Core Team." },
        { status: 400 }
      );
    }

    // Check track existence
    const track = await prisma.track.findUnique({ where: { id: trackId } });
    if (!track) {
      return NextResponse.json({ error: "The selected track does not exist." }, { status: 404 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      if (existing.role === "ADMIN") {
        return NextResponse.json(
          { error: "Cannot alter or convert the Main Administrator account into a track instructor." },
          { status: 400 }
        );
      }
      // Update existing user into instructor and update password if provided
      const updateData: any = {
        name: name.trim(),
        role: "INSTRUCTOR",
        trackTeamRole,
        assignedTrackId: trackId,
        status: "APPROVED",
      };

      if (password && password.trim().length >= 6) {
        updateData.password = await bcrypt.hash(password.trim(), 10);
      }

      const updated = await prisma.user.update({
        where: { id: existing.id },
        data: updateData,
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          trackTeamRole: true,
          assignedTrackId: true,
          assignedTrack: { select: { id: true, name: true } },
        },
      });

      logSecurityEvent(
        "ROLE_CHANGED",
        { actorId: actor.id, targetUserId: updated.id, newRole: "INSTRUCTOR", trackTeamRole, trackId, action: "UPDATE_TEAM" },
        "SECURITY_INFO"
      );

      return NextResponse.json({
        success: true,
        message: `Assigned ${updated.name} as ${trackTeamRole} in ${track.name} successfully.`,
        user: updated,
      });
    } else {
      // Create new instructor user
      if (!password || password.length < 6) {
        return NextResponse.json(
          { error: "Password must be at least 6 characters long." },
          { status: 400 }
        );
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const newUser = await prisma.user.create({
        data: {
          name: name.trim(),
          email: normalizedEmail,
          password: hashedPassword,
          role: "INSTRUCTOR",
          trackTeamRole,
          assignedTrackId: trackId,
          status: "APPROVED",
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          trackTeamRole: true,
          assignedTrackId: true,
          assignedTrack: { select: { id: true, name: true } },
        },
      });

      logSecurityEvent(
        "ROLE_CHANGED",
        { actorId: actor.id, targetUserId: newUser.id, newRole: "INSTRUCTOR", trackTeamRole, trackId, action: "CREATE_TEAM_MEMBER" },
        "SECURITY_INFO"
      );

      return NextResponse.json({
        success: true,
        message: `Account created for ${newUser.name} and assigned as ${trackTeamRole} in ${track.name}.`,
        user: newUser,
      });
    }
  } catch (error) {
    console.error("POST /api/admin/assign-team error:", error);
    return NextResponse.json({ error: "Failed to assign track team member." }, { status: 500 });
  }
}
