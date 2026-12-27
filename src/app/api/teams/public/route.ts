import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const TRACK_META_PREFIX = "track_meta:";
const TEAM_MEMBER_META_PREFIX = "team_member_meta:";

interface TrackMeta {
  accentColor?: string | null;
  duration?: string | null;
  isActive?: boolean;
  displayOrder?: number;
}

interface TeamMemberMeta {
  photoDataUrl?: string | null;
  linkedinUrl?: string | null;
  showOnPublicPage?: boolean;
}

const ROLE_ORDER: Record<string, number> = {
  HEAD: 0,
  VICE_HEAD: 1,
  CORE_TEAM: 2,
};

/**
 * Public Track Teams directory endpoint.
 * Strictly returns non-PII public profile fields only (never emails, phones, or passwords).
 */
export async function GET() {
  try {
    const [tracks, settings] = await Promise.all([
      prisma.track.findMany({
        select: {
          id: true,
          name: true,
          description: true,
          icon: true,
          instructors: {
            where: {
              role: "INSTRUCTOR",
              status: "APPROVED",
            },
            select: {
              id: true,
              name: true,
              trackTeamRole: true,
            },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.systemSetting.findMany({
        where: {
          OR: [
            { key: { startsWith: TRACK_META_PREFIX } },
            { key: { startsWith: TEAM_MEMBER_META_PREFIX } },
          ],
        },
      }),
    ]);

    const trackMetaMap = new Map<string, TrackMeta>();
    const memberMetaMap = new Map<string, TeamMemberMeta>();

    for (const row of settings) {
      try {
        if (row.key.startsWith(TRACK_META_PREFIX)) {
          trackMetaMap.set(row.key.slice(TRACK_META_PREFIX.length), JSON.parse(row.value));
        } else if (row.key.startsWith(TEAM_MEMBER_META_PREFIX)) {
          memberMetaMap.set(row.key.slice(TEAM_MEMBER_META_PREFIX.length), JSON.parse(row.value));
        }
      } catch {
        // Ignore malformed metadata
      }
    }

    const publicTracks = tracks
      .map((t) => {
        const meta = trackMetaMap.get(t.id) || {};
        const isActive = meta.isActive !== false;
        const displayOrder = typeof meta.displayOrder === "number" ? meta.displayOrder : 999;

        const members = t.instructors
          .map((inst) => {
            const mMeta = memberMetaMap.get(inst.id) || {};
            if (mMeta.showOnPublicPage === false) return null;
            return {
              id: inst.id,
              name: inst.name,
              trackTeamRole: inst.trackTeamRole || "CORE_TEAM",
              photoDataUrl: mMeta.photoDataUrl || null,
              linkedinUrl: mMeta.linkedinUrl || null,
            };
          })
          .filter((m): m is NonNullable<typeof m> => m !== null)
          .sort((a, b) => {
            const ra = ROLE_ORDER[a.trackTeamRole] ?? 3;
            const rb = ROLE_ORDER[b.trackTeamRole] ?? 3;
            if (ra !== rb) return ra - rb;
            return a.name.localeCompare(b.name);
          });

        return {
          id: t.id,
          name: t.name,
          description: t.description,
          icon: t.icon,
          accentColor: meta.accentColor || null,
          duration: meta.duration || null,
          isActive,
          displayOrder,
          members,
        };
      })
      .filter((t) => t.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));

    return NextResponse.json(
      { tracks: publicTracks },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("GET /api/teams/public error:", error);
    return NextResponse.json({ error: "Failed to load track teams." }, { status: 500 });
  }
}
