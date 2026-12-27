import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/permissions";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const TRACK_META_PREFIX = "track_meta:";

interface TrackMetaPayload {
  accentColor?: string | null;
  duration?: string | null;
  isActive?: boolean;
  registrationOpen?: boolean;
  displayOrder?: number;
}

async function loadTrackMetaMap(trackIds: string[]): Promise<Map<string, TrackMetaPayload>> {
  const map = new Map<string, TrackMetaPayload>();
  if (trackIds.length === 0) return map;

  const rows = await prisma.systemSetting.findMany({
    where: {
      key: { in: trackIds.map((id) => `${TRACK_META_PREFIX}${id}`) },
    },
  });

  for (const row of rows) {
    const id = row.key.slice(TRACK_META_PREFIX.length);
    try {
      map.set(id, JSON.parse(row.value));
    } catch {
      // Ignore malformed metadata
    }
  }
  return map;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const isSummary = searchParams.get("summary") === "true";
    const registrationOnly = searchParams.get("registrationOnly") === "true";

    if (isSummary) {
      const rawTracks = await prisma.track.findMany({
        orderBy: { name: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          icon: true,
          _count: {
            select: {
              enrollments: true,
              sessions: true,
              tasks: true,
              instructors: true,
            },
          },
        },
      });

      const metaMap = await loadTrackMetaMap(rawTracks.map((t) => t.id));
      const tracks = rawTracks
        .map((t) => {
          const m = metaMap.get(t.id) || {};
          return {
            ...t,
            accentColor: m.accentColor || null,
            duration: m.duration || "8 Weeks",
            isActive: m.isActive !== false,
            registrationOpen: m.registrationOpen !== false,
            displayOrder: typeof m.displayOrder === "number" ? m.displayOrder : 0,
          };
        })
        .filter((t) => (!registrationOnly ? true : t.isActive && t.registrationOpen))
        .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));

      return NextResponse.json(
        { tracks },
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    const currentUser = await getCurrentUser();
    const includeInstructorEmail = Boolean(currentUser && currentUser.role !== "STUDENT");

    const rawTracks = await prisma.track.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: {
            enrollments: true,
            sessions: true,
            tasks: true,
            instructors: true,
          },
        },
        instructors: {
          select: {
            id: true,
            name: true,
            ...(includeInstructorEmail ? { email: true } : {}),
            trackTeamRole: true,
            status: true,
          },
        },
        sessions: {
          select: {
            id: true,
            title: true,
            date: true,
            time: true,
            _count: {
              select: {
                attendance: true,
              },
            },
          },
          orderBy: { date: "desc" },
        },
      },
    });

    const metaMap = await loadTrackMetaMap(rawTracks.map((t) => t.id));
    const tracks = rawTracks
      .map((t) => {
        const m = metaMap.get(t.id) || {};
        return {
          ...t,
          accentColor: m.accentColor || null,
          duration: m.duration || "8 Weeks",
          isActive: m.isActive !== false,
          registrationOpen: m.registrationOpen !== false,
          displayOrder: typeof m.displayOrder === "number" ? m.displayOrder : 0,
        };
      })
      .filter((t) => (!registrationOnly ? true : t.isActive && t.registrationOpen))
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));

    return NextResponse.json(
      { tracks },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/tracks error:", error);
    return NextResponse.json({ error: "Failed to load tracks." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const body = await req.json();
    const {
      name,
      description,
      icon,
      accentColor,
      duration,
      isActive,
      registrationOpen,
      displayOrder,
    } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: "Track name is required." }, { status: 400 });
    }

    const existing = await prisma.track.findUnique({
      where: { name: String(name).trim() },
    });

    if (existing) {
      return NextResponse.json({ error: "A track with this name already exists." }, { status: 400 });
    }

    const track = await prisma.track.create({
      data: {
        name: String(name).trim(),
        description: description ? String(description).trim() : null,
        icon: icon ? String(icon).trim().slice(0, 40) : null,
      },
    });

    const meta: TrackMetaPayload = {
      accentColor:
        accentColor && /^#[0-9A-Fa-f]{6}$/.test(String(accentColor).trim())
          ? String(accentColor).trim()
          : null,
      duration: duration ? String(duration).trim().slice(0, 40) : "8 Weeks",
      isActive: typeof isActive === "boolean" ? isActive : true,
      registrationOpen: typeof registrationOpen === "boolean" ? registrationOpen : true,
      displayOrder: Number(displayOrder) || 0,
    };

    await prisma.systemSetting.upsert({
      where: { key: `${TRACK_META_PREFIX}${track.id}` },
      update: { value: JSON.stringify(meta) },
      create: { key: `${TRACK_META_PREFIX}${track.id}`, value: JSON.stringify(meta) },
    });

    return NextResponse.json({ success: true, track: { ...track, ...meta } });
  } catch (error) {
    console.error("POST /api/tracks error:", error);
    return NextResponse.json({ error: "Failed to create track." }, { status: 500 });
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
      description,
      icon,
      accentColor,
      duration,
      isActive,
      registrationOpen,
      displayOrder,
    } = body;

    if (!id || !name || !String(name).trim()) {
      return NextResponse.json(
        { error: "Track ID and name are required." },
        { status: 400 }
      );
    }

    const updated = await prisma.track.update({
      where: { id },
      data: {
        name: String(name).trim(),
        description: description !== undefined ? (description ? String(description).trim() : null) : undefined,
        icon: icon !== undefined ? (icon ? String(icon).trim().slice(0, 40) : null) : undefined,
      },
    });

    const existingRow = await prisma.systemSetting.findUnique({
      where: { key: `${TRACK_META_PREFIX}${id}` },
    });
    let existingMeta: TrackMetaPayload = {};
    if (existingRow?.value) {
      try {
        existingMeta = JSON.parse(existingRow.value);
      } catch {
        existingMeta = {};
      }
    }

    const meta: TrackMetaPayload = {
      accentColor:
        accentColor !== undefined
          ? accentColor && /^#[0-9A-Fa-f]{6}$/.test(String(accentColor).trim())
            ? String(accentColor).trim()
            : null
          : existingMeta.accentColor || null,
      duration:
        duration !== undefined
          ? String(duration || "8 Weeks").trim().slice(0, 40)
          : existingMeta.duration || "8 Weeks",
      isActive:
        typeof isActive === "boolean" ? isActive : existingMeta.isActive !== false,
      registrationOpen:
        typeof registrationOpen === "boolean"
          ? registrationOpen
          : existingMeta.registrationOpen !== false,
      displayOrder:
        displayOrder !== undefined
          ? Number(displayOrder) || 0
          : existingMeta.displayOrder || 0,
    };

    await prisma.systemSetting.upsert({
      where: { key: `${TRACK_META_PREFIX}${id}` },
      update: { value: JSON.stringify(meta) },
      create: { key: `${TRACK_META_PREFIX}${id}`, value: JSON.stringify(meta) },
    });

    return NextResponse.json({ success: true, track: { ...updated, ...meta } });
  } catch (error) {
    console.error("PUT /api/tracks error:", error);
    return NextResponse.json({ error: "Failed to update track." }, { status: 500 });
  }
}

export const PATCH = PUT;

export async function DELETE(req: Request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Track ID is required." }, { status: 400 });
    }

    const track = await prisma.track.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            enrollments: true,
            sessions: true,
            tasks: true,
          },
        },
      },
    });

    if (!track) {
      return NextResponse.json({ error: "Track not found." }, { status: 404 });
    }

    await prisma.user.updateMany({
      where: { assignedTrackId: id },
      data: { assignedTrackId: null, trackTeamRole: null },
    });

    await prisma.track.delete({ where: { id } });
    await prisma.systemSetting
      .delete({ where: { key: `${TRACK_META_PREFIX}${id}` } })
      .catch(() => null);

    return NextResponse.json({
      success: true,
      message: `Track "${track.name}" deleted successfully.`,
    });
  } catch (error) {
    console.error("DELETE /api/tracks error:", error);
    return NextResponse.json({ error: "Failed to delete track." }, { status: 500 });
  }
}
