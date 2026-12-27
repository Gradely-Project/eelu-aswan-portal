import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const LEADER_META_PREFIX = "leader_meta:";
const MAX_PHOTO_DATA_URL_LEN = 600_000; // ~450KB base64 JPEG/PNG/WebP

export interface LeaderMeta {
  category: string;
  isVisible: boolean;
  academicSeason: string | null;
  photoDataUrl: string | null;
}

function inferDefaultCategory(roleTitle: string): string {
  const r = (roleTitle || "").toLowerCase();
  if (
    r.includes("supervisor") ||
    r.includes("advisor") ||
    r.includes("dean") ||
    r.includes("professor") ||
    r.includes("faculty") ||
    r.includes("academic") ||
    r.includes("manager")
  ) {
    return "Academic Supervision";
  }
  return "Executive Leadership";
}

function isValidPhotoDataUrl(val: unknown): val is string {
  if (typeof val !== "string") return false;
  if (val.length > MAX_PHOTO_DATA_URL_LEN) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(val);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const wantHidden = searchParams.get("includeHidden") === "true";

    let allowHidden = false;
    if (wantHidden) {
      const user = await getCurrentUser();
      allowHidden = user?.role === "ADMIN";
    }

    const leaders = await prisma.branchLeader.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });

    const metaKeys = leaders.map((l) => `${LEADER_META_PREFIX}${l.id}`);
    const metaRows =
      metaKeys.length > 0
        ? await prisma.systemSetting.findMany({
            where: { key: { in: metaKeys } },
          })
        : [];

    const metaMap = new Map<string, Partial<LeaderMeta>>();
    for (const row of metaRows) {
      const id = row.key.slice(LEADER_META_PREFIX.length);
      try {
        metaMap.set(id, JSON.parse(row.value));
      } catch {
        // Ignore malformed metadata
      }
    }

    const enriched = leaders
      .map((l) => {
        const m = metaMap.get(l.id);
        return {
          ...l,
          category:
            m?.category && m.category.trim().length > 0
              ? m.category.trim()
              : inferDefaultCategory(l.roleTitle),
          isVisible: m?.isVisible !== false,
          academicSeason: m?.academicSeason || null,
          photoDataUrl: m?.photoDataUrl || null,
        };
      })
      .filter((l) => allowHidden || l.isVisible);

    return NextResponse.json(
      { leaders: enriched },
      {
        headers: allowHidden
          ? { "Cache-Control": "no-store" }
          : {
              "Cache-Control":
                "public, s-maxage=60, stale-while-revalidate=180",
            },
      }
    );
  } catch (error) {
    console.error("GET /api/leadership error:", error);
    return NextResponse.json(
      { error: "Failed to load branch leadership." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const body = await req.json();
    const {
      name,
      roleTitle,
      affiliation,
      contactLink,
      displayOrder,
      category,
      isVisible,
      academicSeason,
      photoDataUrl,
    } = body;

    if (!name || !roleTitle) {
      return NextResponse.json(
        { error: "Full name and position are required." },
        { status: 400 }
      );
    }

    const cleanContact = contactLink ? String(contactLink).trim() : null;
    if (
      cleanContact &&
      (cleanContact.toLowerCase().startsWith("javascript:") ||
        cleanContact.toLowerCase().startsWith("data:"))
    ) {
      return NextResponse.json(
        { error: "Invalid link protocol." },
        { status: 400 }
      );
    }

    const leader = await prisma.branchLeader.create({
      data: {
        name: String(name).trim().substring(0, 100),
        roleTitle: String(roleTitle).trim().substring(0, 100),
        affiliation: affiliation ? String(affiliation).trim().substring(0, 200) : null,
        contactLink: cleanContact ? cleanContact.substring(0, 300) : null,
        displayOrder: Number(displayOrder) || 0,
      },
    });

    const meta: LeaderMeta = {
      category:
        category && String(category).trim()
          ? String(category).trim().substring(0, 60)
          : inferDefaultCategory(leader.roleTitle),
      isVisible: typeof isVisible === "boolean" ? isVisible : true,
      academicSeason: academicSeason
        ? String(academicSeason).trim().substring(0, 30)
        : null,
      photoDataUrl: isValidPhotoDataUrl(photoDataUrl) ? photoDataUrl : null,
    };

    await prisma.systemSetting.upsert({
      where: { key: `${LEADER_META_PREFIX}${leader.id}` },
      update: { value: JSON.stringify(meta) },
      create: {
        key: `${LEADER_META_PREFIX}${leader.id}`,
        value: JSON.stringify(meta),
      },
    });

    return NextResponse.json({
      success: true,
      leader: { ...leader, ...meta },
    });
  } catch (error) {
    console.error("POST /api/leadership error:", error);
    return NextResponse.json(
      { error: "Failed to create leadership member." },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const body = await req.json();
    const {
      id,
      name,
      roleTitle,
      affiliation,
      contactLink,
      displayOrder,
      category,
      isVisible,
      academicSeason,
      photoDataUrl,
    } = body;

    if (!id || !name || !roleTitle) {
      return NextResponse.json(
        { error: "Leader ID, full name, and position are required." },
        { status: 400 }
      );
    }

    const cleanContact = contactLink ? String(contactLink).trim() : null;
    if (
      cleanContact &&
      (cleanContact.toLowerCase().startsWith("javascript:") ||
        cleanContact.toLowerCase().startsWith("data:"))
    ) {
      return NextResponse.json(
        { error: "Invalid link protocol." },
        { status: 400 }
      );
    }

    const leader = await prisma.branchLeader.update({
      where: { id },
      data: {
        name: String(name).trim().substring(0, 100),
        roleTitle: String(roleTitle).trim().substring(0, 100),
        affiliation: affiliation ? String(affiliation).trim().substring(0, 200) : null,
        contactLink: cleanContact ? cleanContact.substring(0, 300) : null,
        displayOrder: Number(displayOrder) || 0,
      },
    });

    const existingMetaRow = await prisma.systemSetting.findUnique({
      where: { key: `${LEADER_META_PREFIX}${id}` },
    });
    let existingMeta: Partial<LeaderMeta> = {};
    if (existingMetaRow?.value) {
      try {
        existingMeta = JSON.parse(existingMetaRow.value);
      } catch {
        existingMeta = {};
      }
    }

    const resolvedPhoto =
      photoDataUrl === null
        ? null
        : isValidPhotoDataUrl(photoDataUrl)
        ? photoDataUrl
        : existingMeta.photoDataUrl || null;

    const meta: LeaderMeta = {
      category:
        category !== undefined && String(category).trim()
          ? String(category).trim().substring(0, 60)
          : existingMeta.category || inferDefaultCategory(leader.roleTitle),
      isVisible:
        typeof isVisible === "boolean"
          ? isVisible
          : existingMeta.isVisible !== false,
      academicSeason:
        academicSeason !== undefined
          ? academicSeason
            ? String(academicSeason).trim().substring(0, 30)
            : null
          : existingMeta.academicSeason || null,
      photoDataUrl: resolvedPhoto,
    };

    await prisma.systemSetting.upsert({
      where: { key: `${LEADER_META_PREFIX}${id}` },
      update: { value: JSON.stringify(meta) },
      create: {
        key: `${LEADER_META_PREFIX}${id}`,
        value: JSON.stringify(meta),
      },
    });

    return NextResponse.json({
      success: true,
      leader: { ...leader, ...meta },
    });
  } catch (error) {
    console.error("PUT /api/leadership error:", error);
    return NextResponse.json(
      { error: "Failed to update leadership member." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Leader ID is required." },
        { status: 400 }
      );
    }

    try {
      await prisma.branchLeader.delete({ where: { id } });
    } catch (err: unknown) {
      if ((err as { code?: string })?.code === "P2025") {
        return NextResponse.json({
          success: true,
          message: "Leadership member already deleted.",
        });
      }
      throw err;
    }

    await prisma.systemSetting
      .delete({ where: { key: `${LEADER_META_PREFIX}${id}` } })
      .catch(() => null);

    return NextResponse.json({
      success: true,
      message: "Leadership member deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE /api/leadership error:", error);
    return NextResponse.json(
      { error: "Failed to delete leadership member." },
      { status: 500 }
    );
  }
}
