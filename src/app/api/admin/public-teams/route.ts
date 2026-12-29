import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/securityLog";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export const PUBLIC_TEAM_MEMBERS_KEY = "public_track_team_members";
const TEAM_MEMBER_META_PREFIX = "team_member_meta:";

export interface CustomPublicTeamMember {
  id: string;
  trackId: string;
  name: string;
  trackTeamRole: "HEAD" | "VICE_HEAD" | "CORE_TEAM";
  photoDataUrl: string | null;
  linkedinUrl: string | null;
  isVisible: boolean;
  displayOrder: number;
}

const VALID_ROLES = new Set(["HEAD", "VICE_HEAD", "CORE_TEAM"]);

function sanitizePhoto(raw: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return { ok: true, value: null };
  }
  const str = String(raw).trim();
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(str)) {
    return { ok: false, error: "Unsupported photo format. Please upload JPG, PNG, or WebP." };
  }
  if (str.length > 550_000) {
    return { ok: false, error: "Cropped photo is too large. Please choose a smaller image." };
  }
  return { ok: true, value: str };
}

function sanitizeLinkedin(raw: unknown): { ok: true; value: string | null } | { ok: false; error: string } {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return { ok: true, value: null };
  }
  const str = String(raw).trim();
  if (/^(javascript|data|vbscript|file):/i.test(str)) {
    return { ok: false, error: "Invalid LinkedIn URL protocol." };
  }
  const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(str) ? str : `https://${str}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { ok: false, error: "Invalid LinkedIn URL protocol." };
    }
    return { ok: true, value: parsed.toString().slice(0, 300) };
  } catch {
    return { ok: false, error: "Please enter a valid LinkedIn URL." };
  }
}

async function readCustomMembers(): Promise<CustomPublicTeamMember[]> {
  const row = await prisma.systemSetting.findUnique({
    where: { key: PUBLIC_TEAM_MEMBERS_KEY },
  });
  if (!row?.value) return [];
  try {
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeCustomMembers(list: CustomPublicTeamMember[]) {
  await prisma.systemSetting.upsert({
    where: { key: PUBLIC_TEAM_MEMBERS_KEY },
    update: { value: JSON.stringify(list) },
    create: { key: PUBLIC_TEAM_MEMBERS_KEY, value: JSON.stringify(list) },
  });
}

export async function GET() {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const [customMembers, instructors, metaRows] = await Promise.all([
      readCustomMembers(),
      prisma.user.findMany({
        where: { role: "INSTRUCTOR", status: "APPROVED" },
        select: {
          id: true,
          name: true,
          trackTeamRole: true,
          assignedTrackId: true,
        },
        orderBy: { name: "asc" },
      }),
      prisma.systemSetting.findMany({
        where: { key: { startsWith: TEAM_MEMBER_META_PREFIX } },
      }),
    ]);

    const metaMap = new Map<
      string,
      { photoDataUrl?: string | null; linkedinUrl?: string | null; showOnPublicPage?: boolean }
    >();
    for (const row of metaRows) {
      try {
        metaMap.set(row.key.slice(TEAM_MEMBER_META_PREFIX.length), JSON.parse(row.value));
      } catch {}
    }

    const officialMembers = instructors
      .filter((i) => i.assignedTrackId)
      .map((i) => {
        const meta = metaMap.get(i.id) || {};
        return {
          id: i.id,
          source: "INSTRUCTOR" as const,
          trackId: i.assignedTrackId!,
          name: i.name,
          trackTeamRole: (i.trackTeamRole || "CORE_TEAM") as "HEAD" | "VICE_HEAD" | "CORE_TEAM",
          photoDataUrl: meta.photoDataUrl || null,
          linkedinUrl: meta.linkedinUrl || null,
          isVisible: meta.showOnPublicPage !== false,
          displayOrder: 0,
        };
      });

    const taggedCustom = customMembers.map((m) => ({
      ...m,
      source: "CUSTOM" as const,
    }));

    return NextResponse.json(
      { members: [...officialMembers, ...taggedCustom] },
      { headers: { "Cache-Control": "private, no-store, no-cache, must-revalidate" } }
    );
  } catch (err) {
    console.error("GET /api/admin/public-teams error:", err);
    return NextResponse.json({ error: "Failed to load public teams directory." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { error, user: actor } = await requireAdmin();
    if (error || !actor) return error;

    const body = await req.json();
    const { trackId, name, trackTeamRole, photoDataUrl, linkedinUrl, isVisible, displayOrder } = body;

    if (!trackId || typeof trackId !== "string") {
      return NextResponse.json({ error: "Please select a track." }, { status: 400 });
    }
    if (!name || typeof name !== "string" || name.trim().length < 2 || name.trim().length > 100) {
      return NextResponse.json({ error: "Please enter a valid member name (2–100 characters)." }, { status: 400 });
    }
    const role = String(trackTeamRole || "CORE_TEAM").toUpperCase();
    if (!VALID_ROLES.has(role)) {
      return NextResponse.json({ error: "Invalid role. Choose HEAD, VICE_HEAD, or CORE_TEAM." }, { status: 400 });
    }

    const track = await prisma.track.findUnique({ where: { id: trackId }, select: { id: true, name: true } });
    if (!track) {
      return NextResponse.json({ error: "Selected track not found." }, { status: 404 });
    }

    const photoRes = sanitizePhoto(photoDataUrl);
    if (!photoRes.ok) return NextResponse.json({ error: photoRes.error }, { status: 400 });

    const linkRes = sanitizeLinkedin(linkedinUrl);
    if (!linkRes.ok) return NextResponse.json({ error: linkRes.error }, { status: 400 });

    const list = await readCustomMembers();
    const newMember: CustomPublicTeamMember = {
      id: `pub_${crypto.randomBytes(6).toString("hex")}`,
      trackId,
      name: name.trim(),
      trackTeamRole: role as "HEAD" | "VICE_HEAD" | "CORE_TEAM",
      photoDataUrl: photoRes.value,
      linkedinUrl: linkRes.value,
      isVisible: isVisible !== false,
      displayOrder: typeof displayOrder === "number" ? displayOrder : list.length + 1,
    };

    list.push(newMember);
    await writeCustomMembers(list);

    logSecurityEvent(
      "CONFIG_UPDATED",
      { actorId: actor.id, scope: "public_track_team_add", trackId, memberId: newMember.id },
      "SECURITY_INFO"
    );

    return NextResponse.json({
      success: true,
      member: { ...newMember, source: "CUSTOM" },
      message: `${newMember.name} added to ${track.name} public team.`,
    });
  } catch (err) {
    console.error("POST /api/admin/public-teams error:", err);
    return NextResponse.json({ error: "Failed to add public team member." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const { error, user: actor } = await requireAdmin();
    if (error || !actor) return error;

    const body = await req.json();
    const { id, source, trackId, name, trackTeamRole, photoDataUrl, linkedinUrl, isVisible, displayOrder } = body;

    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Member ID is required." }, { status: 400 });
    }

    const photoRes = sanitizePhoto(photoDataUrl);
    if (!photoRes.ok) return NextResponse.json({ error: photoRes.error }, { status: 400 });

    const linkRes = sanitizeLinkedin(linkedinUrl);
    if (!linkRes.ok) return NextResponse.json({ error: linkRes.error }, { status: 400 });

    // Official Instructor account profile override
    if (source === "INSTRUCTOR" || !id.startsWith("pub_")) {
      const inst = await prisma.user.findUnique({
        where: { id },
        select: { id: true, name: true, role: true },
      });
      if (!inst || inst.role !== "INSTRUCTOR") {
        return NextResponse.json({ error: "Instructor not found." }, { status: 404 });
      }
      const payload = {
        photoDataUrl: photoRes.value,
        linkedinUrl: linkRes.value,
        showOnPublicPage: isVisible !== false,
      };
      await prisma.systemSetting.upsert({
        where: { key: `${TEAM_MEMBER_META_PREFIX}${id}` },
        update: { value: JSON.stringify(payload) },
        create: { key: `${TEAM_MEMBER_META_PREFIX}${id}`, value: JSON.stringify(payload) },
      });
      logSecurityEvent(
        "CONFIG_UPDATED",
        { actorId: actor.id, scope: "public_track_team_update_inst", targetUserId: id },
        "SECURITY_INFO"
      );
      return NextResponse.json({
        success: true,
        message: `Updated public display for ${inst.name}.`,
      });
    }

    // Custom Public Directory member update
    const list = await readCustomMembers();
    const idx = list.findIndex((m) => m.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Public team member not found." }, { status: 404 });
    }

    const current = list[idx];
    const nextRole = trackTeamRole ? String(trackTeamRole).toUpperCase() : current.trackTeamRole;
    if (!VALID_ROLES.has(nextRole)) {
      return NextResponse.json({ error: "Invalid role." }, { status: 400 });
    }

    list[idx] = {
      ...current,
      trackId: typeof trackId === "string" && trackId ? trackId : current.trackId,
      name: typeof name === "string" && name.trim().length >= 2 ? name.trim().slice(0, 100) : current.name,
      trackTeamRole: nextRole as "HEAD" | "VICE_HEAD" | "CORE_TEAM",
      photoDataUrl: photoDataUrl !== undefined ? photoRes.value : current.photoDataUrl,
      linkedinUrl: linkedinUrl !== undefined ? linkRes.value : current.linkedinUrl,
      isVisible: isVisible !== undefined ? Boolean(isVisible) : current.isVisible,
      displayOrder: typeof displayOrder === "number" ? displayOrder : current.displayOrder,
    };

    await writeCustomMembers(list);

    logSecurityEvent(
      "CONFIG_UPDATED",
      { actorId: actor.id, scope: "public_track_team_update", memberId: id },
      "SECURITY_INFO"
    );

    return NextResponse.json({
      success: true,
      member: { ...list[idx], source: "CUSTOM" },
      message: `Updated ${list[idx].name} successfully.`,
    });
  } catch (err) {
    console.error("PATCH /api/admin/public-teams error:", err);
    return NextResponse.json({ error: "Failed to update public team member." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { error, user: actor } = await requireAdmin();
    if (error || !actor) return error;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Member ID is required." }, { status: 400 });
    }

    const list = await readCustomMembers();
    const next = list.filter((m) => m.id !== id);
    if (next.length === list.length) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    await writeCustomMembers(next);

    logSecurityEvent(
      "CONFIG_UPDATED",
      { actorId: actor.id, scope: "public_track_team_delete", memberId: id },
      "SECURITY_INFO"
    );

    return NextResponse.json({
      success: true,
      message: "Member removed from public Track Teams page.",
    });
  } catch (err) {
    console.error("DELETE /api/admin/public-teams error:", err);
    return NextResponse.json({ error: "Failed to remove member." }, { status: 500 });
  }
}
