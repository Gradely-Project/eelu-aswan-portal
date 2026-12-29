"use client";

/**
 * Lightweight in-memory client request deduplication & short-TTL cache.
 * Prevents duplicate /api/auth/me, /api/tracks, and /api/announcements calls
 * between TopNav and page components, drastically reducing Supabase pool pressure
 * and eliminating transient 500 role-downgrade glitches.
 */

export interface CachedUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  assignedTrack?: { id: string; name: string } | null;
  enrollments?: Array<{ id?: string; trackId: string; track: { id: string; name: string } }>;
  college?: string | null;
  academicYear?: string | null;
}

export interface MeResult {
  status: number;
  user: CachedUser | null;
  isSuspended?: boolean;
}

const TTL_MS = 60_000; // 60 seconds across SPA tab navigations

let meCache: { data: MeResult; ts: number } | null = null;
let meInFlight: Promise<MeResult> | null = null;

let tracksSummaryCache: { data: any[]; ts: number } | null = null;
let tracksSummaryInFlight: Promise<any[]> | null = null;

let announcementsCache: { data: any[]; ts: number } | null = null;
let announcementsInFlight: Promise<any[]> | null = null;

export function getCachedUserSync(): CachedUser | null {
  if (meCache?.data?.user) return meCache.data.user;
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("eelu_user");
    if (raw) return JSON.parse(raw) as CachedUser;
  } catch {}
  return null;
}

export function invalidateClientCaches() {
  meCache = null;
  meInFlight = null;
  tracksSummaryCache = null;
  tracksSummaryInFlight = null;
  announcementsCache = null;
  announcementsInFlight = null;
}

export async function fetchWithRetry(
  url: string,
  init?: RequestInit,
  retries = 1
): Promise<Response> {
  let lastRes: Response | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.status < 500 || attempt === retries) {
        return res;
      }
      lastRes = res;
    } catch (err) {
      if (attempt === retries) throw err;
    }
    await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
  }
  return lastRes!;
}

export async function fetchMeCached(forceRefresh = false): Promise<MeResult> {
  const now = Date.now();
  if (!forceRefresh && meCache && now - meCache.ts < TTL_MS) {
    return meCache.data;
  }
  if (!forceRefresh && meInFlight) {
    return meInFlight;
  }

  meInFlight = (async () => {
    try {
      const res = await fetchWithRetry("/api/auth/me", { cache: "no-store" }, 1);
      if (res.status === 403) {
        const result: MeResult = { status: 403, user: null, isSuspended: true };
        meCache = null;
        return result;
      }
      if (res.status === 401) {
        const result: MeResult = { status: 401, user: null };
        meCache = null;
        return result;
      }
      if (!res.ok) {
        // Transient 5xx: preserve cached user instead of downgrading to STUDENT
        const fallbackUser = getCachedUserSync();
        return { status: res.status, user: fallbackUser };
      }
      const json = await res.json();
      const user: CachedUser | null = json?.user || null;
      const result: MeResult = { status: 200, user };
      if (user) {
        meCache = { data: result, ts: Date.now() };
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("eelu_user", JSON.stringify(user));
            localStorage.setItem("eelu_user_role", user.role);
          } catch {}
        }
      }
      return result;
    } catch {
      const fallbackUser = getCachedUserSync();
      return { status: 500, user: fallbackUser };
    } finally {
      meInFlight = null;
    }
  })();

  return meInFlight;
}

export async function fetchTracksSummaryCached(forceRefresh = false): Promise<any[]> {
  const now = Date.now();
  if (!forceRefresh && tracksSummaryCache && now - tracksSummaryCache.ts < TTL_MS) {
    return tracksSummaryCache.data;
  }
  if (!forceRefresh && tracksSummaryInFlight) {
    return tracksSummaryInFlight;
  }

  tracksSummaryInFlight = (async () => {
    try {
      const res = await fetchWithRetry("/api/tracks?summary=true", undefined, 1);
      if (!res.ok) {
        if (typeof window !== "undefined") {
          try {
            const cached = localStorage.getItem("eelu_tracks_cache");
            if (cached) return JSON.parse(cached);
          } catch {}
        }
        return [];
      }
      const data = await res.json();
      const list = Array.isArray(data?.tracks) ? data.tracks : [];
      tracksSummaryCache = { data: list, ts: Date.now() };
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("eelu_tracks_cache", JSON.stringify(list));
        } catch {}
      }
      return list;
    } catch {
      return tracksSummaryCache?.data || [];
    } finally {
      tracksSummaryInFlight = null;
    }
  })();

  return tracksSummaryInFlight;
}

export async function fetchAnnouncementsCached(forceRefresh = false): Promise<any[]> {
  const now = Date.now();
  if (!forceRefresh && announcementsCache && now - announcementsCache.ts < TTL_MS) {
    return announcementsCache.data;
  }
  if (!forceRefresh && announcementsInFlight) {
    return announcementsInFlight;
  }

  announcementsInFlight = (async () => {
    try {
      const res = await fetchWithRetry("/api/announcements", { cache: "no-store" }, 1);
      if (!res.ok) return announcementsCache?.data || [];
      const data = await res.json();
      const list = Array.isArray(data?.announcements) ? data.announcements : [];
      announcementsCache = { data: list, ts: Date.now() };
      return list;
    } catch {
      return announcementsCache?.data || [];
    } finally {
      announcementsInFlight = null;
    }
  })();

  return announcementsInFlight;
}
