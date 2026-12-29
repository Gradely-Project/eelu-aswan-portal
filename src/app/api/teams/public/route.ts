import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PUBLIC_TEAM_MEMBERS_KEY, type CustomPublicTeamMember } from "@/app/api/admin/public-teams/route";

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
 * Merges visible official track instructors + Admin-managed custom public team members.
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
            { key: PUBLIC_TEAM_MEMBERS_KEY },
          ],
        },
      }),
    ]);

    const trackMetaMap = new Map<string, TrackMeta>();
    const memberMetaMap = new Map<string, TeamMemberMeta>();
    let customMembers: CustomPublicTeamMember[] = [];

    for (const row of settings) {
      try {
        if (row.key === PUBLIC_TEAM_MEMBERS_KEY) {
          const parsed = JSON.parse(row.value);
          if (Array.isArray(parsed)) customMembers = parsed;
        } else if (row.key.startsWith(TRACK_META_PREFIX)) {
          trackMetaMap.set(row.key.slice(TRACK_META_PREFIX.length), JSON.parse(row.value));
        } else if (row.key.startsWith(TEAM_MEMBER_META_PREFIX)) {
          memberMetaMap.set(row.key.slice(TEAM_MEMBER_META_PREFIX.length), JSON.parse(row.value));
        }
      } catch {
        // Ignore malformed metadata
      }
    }

    const customByTrack = new Map<string, CustomPublicTeamMember[]>();
    for (const cm of customMembers) {
      if (cm.isVisible === false) continue;
      const arr = customByTrack.get(cm.trackId) || [];
      arr.push(cm);
      customByTrack.set(cm.trackId, arr);
    }

    const publicTracks = tracks
      .map((t) => {
        const meta = trackMetaMap.get(t.id) || {};
        const isActive = meta.isActive !== false;
        const displayOrder = typeof meta.displayOrder === "number" ? meta.displayOrder : 999;

        const official = t.instructors
          .map((inst) => {
            const mMeta = memberMetaMap.get(inst.id) || {};
            if (mMeta.showOnPublicPage === false) return null;
            return {
              id: inst.id,
              name: inst.name,
              trackTeamRole: inst.trackTeamRole || "CORE_TEAM",
              photoDataUrl: mMeta.photoDataUrl || null,
              linkedinUrl: mMeta.linkedinUrl || null,
              order: 0,
            };
          })
          .filter((m): m is NonNullable<typeof m> => m !== null);

        const custom = (customByTrack.get(t.id) || []).map((cm) => ({
          id: cm.id,
          name: cm.name,
          trackTeamRole: cm.trackTeamRole || "CORE_TEAM",
          photoDataUrl: cm.photoDataUrl || null,
          linkedinUrl: cm.linkedinUrl || null,
          order: cm.displayOrder ?? 100,
        }));

        const members = [...official, ...custom]
          .sort((a, b) => {
            const ra = ROLE_ORDER[a.trackTeamRole] ?? 3;
            const rb = ROLE_ORDER[b.trackTeamRole] ?? 3;
            if (ra !== rb) return ra - rb;
            if (a.order !== b.order) return a.order - b.order;
            return a.name.localeCompare(b.name);
          })
          .map(({ order: _o, ...rest }) => rest);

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
