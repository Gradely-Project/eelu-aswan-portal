"use client";

import { Suspense, useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import StudentPortalView from "@/components/StudentPortalView";
import StudentManagementView from "@/components/StudentManagementView";
import BranchSupervisorCard from "@/components/BranchSupervisorCard";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import {
  Users,
  Layers,
  Calendar,
  FileCheck2,
  FilePlus2,
  Megaphone,
  ClipboardList,
  UserPlus,
  ChevronRight,
  ChevronDown,
  Check,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  GraduationCap,
  X,
  Info,
} from "lucide-react";

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  assignedTrack?: { id: string; name: string } | null;
  enrollments?: Array<{ track: { id: string; name: string } }>;
}

interface TrackSummary {
  id: string;
  name: string;
  description?: string | null;
  _count?: {
    enrollments?: number;
    sessions?: number;
    tasks?: number;
    instructors?: number;
  };
}

interface SessionItem {
  id: string;
  trackId: string;
  title: string;
  description?: string | null;
  date: string; // YYYY-MM-DD
  time?: string | null;
  location?: string | null;
  checkInCode?: string | null;
  codeExpiresAt?: string | null;
  track?: { id: string; name: string } | null;
}

interface TaskSummaryItem {
  id: string;
  trackId: string;
  title: string;
  deadline: string;
  isClosed?: boolean;
  ungradedCount?: number;
  _count?: { submissions?: number };
}

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category?: string;
  targetAudience?: string;
  trackId?: string | null;
  authorName?: string;
  createdAt: string;
}

interface StudentCounts {
  totalCount: number;
  pendingCount: number;
  approvedCount: number;
  suspendedCount: number;
  rejectedCount: number;
}

function getCairoTodayYmd(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }
}

function getCairoMinutesNow(): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Cairo",
      hour: "numeric",
      minute: "numeric",
      hour12: false,
    }).formatToParts(new Date());
    const h = Number(parts.find((p) => p.type === "hour")?.value || "0") % 24;
    const m = Number(parts.find((p) => p.type === "minute")?.value || "0");
    return h * 60 + m;
  } catch {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
}

/**
 * Parses optional human time strings like "2:00 PM", "14:30", "04:00 pm" into minutes since 00:00.
 * Returns null when time is absent or unparseable (never invents 00:00 midnight).
 */
function parseTimeMinutes(raw?: string | null): number | null {
  if (!raw) return null;
  const clean = raw.trim();
  if (!clean) return null;
  const m12 = clean.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const mins = parseInt(m12[2] || "0", 10);
    const mer = m12[3].toUpperCase();
    if (h === 12) h = 0;
    if (mer === "PM") h += 12;
    return h * 60 + mins;
  }
  const m24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h = parseInt(m24[1], 10);
    const mins = parseInt(m24[2], 10);
    if (h >= 0 && h < 24 && mins >= 0 && mins < 60) {
      return h * 60 + mins;
    }
  }
  return null;
}

/**
 * Formats YYYY-MM-DD safely without UTC timezone shifting.
 */
function formatDateTile(ymd: string): { month: string; day: string; full: string } {
  const match = (ymd || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const monthIdx = Number(match[2]) - 1;
    const dayNum = Number(match[3]);
    const localDate = new Date(year, monthIdx, dayNum);
    return {
      month: localDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      day: String(dayNum),
      full: localDate.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
  }
  const fallback = new Date(ymd);
  if (!isNaN(fallback.getTime())) {
    return {
      month: fallback.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      day: String(fallback.getDate()),
      full: fallback.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
    };
  }
  return { month: "DATE", day: "—", full: ymd || "—" };
}

function stripHtmlPlain(text?: string | null): string {
  return (text || "").replace(/<[^>]*>/g, "").trim();
}

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewParam = searchParams.get("view");
  const statusQuery = searchParams.get("status") || "ALL";
  const trackQuery = searchParams.get("trackId");

  const [user, setUser] = useState<UserData | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("eelu_user");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return null;
  });

  const [selectedTrackId, setSelectedTrackId] = useState<string>(() => {
    if (trackQuery) return trackQuery;
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem("eelu_staff_track_filter");
        if (saved) return saved;
      } catch {}
    }
    return "ALL";
  });

  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  // Scoped Data States (null = unavailable/error so we never confuse unavailable with 0)
  const [tracks, setTracks] = useState<TrackSummary[]>([]);
  const [studentCounts, setStudentCounts] = useState<StudentCounts | null>(null);
  const [sessions, setSessions] = useState<SessionItem[] | null>(null);
  const [tasks, setTasks] = useState<TaskSummaryItem[] | null>(null);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);

  // UI Interaction States
  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [expandedAnnouncementId, setExpandedAnnouncementId] = useState<string | null>(null);
  const [expandedTrackDescId, setExpandedTrackDescId] = useState<string | null>(null);

  // Broadcast Announcement Modal
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastContent, setBroadcastContent] = useState("");
  const [broadcastCategory, setBroadcastCategory] = useState("GENERAL");
  const [broadcastAudience, setBroadcastAudience] = useState("ALL");
  const [broadcastTrackId, setBroadcastTrackId] = useState("ALL");
  const [broadcasting, setBroadcasting] = useState(false);

  // Create Task Modal
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [taskTrackId, setTaskTrackId] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskMaxScore, setTaskMaxScore] = useState(100);
  const [taskDeadline, setTaskDeadline] = useState("");
  const [taskMaterialsLink, setTaskMaterialsLink] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);
  const [createTaskError, setCreateTaskError] = useState<string | null>(null);

  const scopeReqSeq = useRef(0);
  const scopeAbortRef = useRef<AbortController | null>(null);

  // Close modals on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (showBroadcastModal && !broadcasting) setShowBroadcastModal(false);
        if (showCreateTaskModal && !creatingTask) setShowCreateTaskModal(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showBroadcastModal, broadcasting, showCreateTaskModal, creatingTask]);

  // 1. Authenticate user once on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        let meRes = await fetch("/api/auth/me", { cache: "no-store" });
        if (meRes.status >= 500) {
          await new Promise((r) => setTimeout(r, 650));
          meRes = await fetch("/api/auth/me", { cache: "no-store" });
        }
        if (meRes.status === 403) {
          localStorage.removeItem("eelu_user");
          localStorage.removeItem("eelu_user_role");
          window.location.href = "/login?suspended=1";
          return;
        }
        if (meRes.status === 401) {
          window.location.href = "/login";
          return;
        }
        if (!meRes.ok) {
          if (!cancelled) {
            setRefreshError("Could not verify session. Please retry.");
            setLoading(false);
          }
          return;
        }
        const meData = await meRes.json();
        if (!meData?.user) {
          window.location.href = "/login";
          return;
        }
        if (cancelled) return;

        setUser(meData.user);
        try {
          localStorage.setItem("eelu_user", JSON.stringify(meData.user));
          localStorage.setItem("eelu_user_role", meData.user.role);
        } catch {}

        if (meData.user.role === "INSTRUCTOR" && meData.user.assignedTrackId) {
          setSelectedTrackId(meData.user.assignedTrackId);
        }

        if (meData.user.role === "STUDENT") {
          setAuthReady(true);
          setLoading(false);
          return;
        }

        // Load tracks summary
        const trkRes = await fetch("/api/tracks?summary=true");
        if (trkRes.ok && !cancelled) {
          const trkData = await trkRes.json();
          const list = trkData.tracks || [];
          setTracks(list);
          try {
            localStorage.setItem("eelu_tracks_cache", JSON.stringify(list));
          } catch {}
        }

        if (!cancelled) {
          setAuthReady(true);
        }
      } catch {
        if (!cancelled) {
          setRefreshError("Network error while connecting to portal.");
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const isExec =
    user?.role === "ADMIN" ||
    user?.role === "CHAIR_PERSON" ||
    user?.role === "VICE_CHAIR";
  const isAdmin = user?.role === "ADMIN";
  const isInstructor = user?.role === "INSTRUCTOR";

  // Redirect Executive roles using ?view=students to the canonical protected /admin/students route
  useEffect(() => {
    if (authReady && isExec && viewParam === "students") {
      const qs = new URLSearchParams();
      if (statusQuery && statusQuery !== "ALL") qs.set("status", statusQuery);
      if (selectedTrackId && selectedTrackId !== "ALL") qs.set("trackId", selectedTrackId);
      const suffix = qs.toString() ? `?${qs.toString()}` : "";
      router.replace(`/admin/students${suffix}`);
    }
  }, [authReady, isExec, viewParam, statusQuery, selectedTrackId, router]);

  const effectiveTrackId = useMemo(() => {
    if (isInstructor) return user?.assignedTrackId || "NONE";
    return selectedTrackId || "ALL";
  }, [isInstructor, user?.assignedTrackId, selectedTrackId]);

  const handleTrackChange = (nextTrackId: string) => {
    if (isInstructor) return;
    setSelectedTrackId(nextTrackId);
    try {
      sessionStorage.setItem("eelu_staff_track_filter", nextTrackId);
    } catch {}
  };

  // 2. Fetch track-scoped operational data with stale-response protection
  const loadScopedOverview = useCallback(async () => {
    if (!authReady || !user || user.role === "STUDENT") return;
    if (viewParam === "students") return;

    const reqId = ++scopeReqSeq.current;
    if (scopeAbortRef.current) {
      scopeAbortRef.current.abort();
    }
    const controller = new AbortController();
    scopeAbortRef.current = controller;

    setLoading(true);
    setRefreshError(null);

    const trackParam =
      effectiveTrackId && effectiveTrackId !== "ALL" && effectiveTrackId !== "NONE"
        ? `trackId=${encodeURIComponent(effectiveTrackId)}`
        : "trackId=ALL";

    try {
      const [stRes, sessRes, tasksRes, annRes] = await Promise.all([
        fetch(`/api/admin/pending-students?status=APPROVED&limit=1&${trackParam}`, {
          cache: "no-store",
          signal: controller.signal,
        }).catch(() => null),
        fetch(`/api/sessions?${trackParam}`, {
          cache: "no-store",
          signal: controller.signal,
        }).catch(() => null),
        fetch(`/api/tasks?${trackParam}`, {
          cache: "no-store",
          signal: controller.signal,
        }).catch(() => null),
        fetch(`/api/announcements?${trackParam}`, {
          cache: "no-store",
          signal: controller.signal,
        }).catch(() => null),
      ]);

      if (controller.signal.aborted || reqId !== scopeReqSeq.current) return;

      if (stRes && stRes.ok) {
        const stData = await stRes.json();
        setStudentCounts(stData.stats || null);
      } else {
        setStudentCounts(null);
      }

      if (sessRes && sessRes.ok) {
        const sessData = await sessRes.json();
        setSessions(sessData.sessions || []);
      } else {
        setSessions(null);
      }

      if (tasksRes && tasksRes.ok) {
        const tData = await tasksRes.json();
        setTasks(tData.tasks || []);
      } else {
        setTasks(null);
      }

      if (annRes && annRes.ok) {
        const annData = await annRes.json();
        setAnnouncements(annData.announcements || []);
      }

      if (
        (!stRes || !stRes.ok) &&
        (!sessRes || !sessRes.ok) &&
        (!tasksRes || !tasksRes.ok)
      ) {
        setRefreshError("Some dashboard metrics could not be loaded.");
      }
    } catch (err: any) {
      if (err?.name === "AbortError") return;
      if (reqId === scopeReqSeq.current) {
        setRefreshError("Network error while refreshing dashboard.");
      }
    } finally {
      if (reqId === scopeReqSeq.current) {
        setLoading(false);
      }
    }
  }, [authReady, user, effectiveTrackId, viewParam]);

  useEffect(() => {
    loadScopedOverview();
  }, [loadScopedOverview]);

  // Scoped tracks list
  const authorizedTracks = useMemo(() => {
    if (isInstructor) {
      return user?.assignedTrackId
        ? tracks.filter((t) => t.id === user.assignedTrackId)
        : [];
    }
    return tracks;
  }, [tracks, isInstructor, user?.assignedTrackId]);

  const scopedTracks = useMemo(() => {
    if (effectiveTrackId && effectiveTrackId !== "ALL" && effectiveTrackId !== "NONE") {
      return authorizedTracks.filter((t) => t.id === effectiveTrackId);
    }
    return authorizedTracks;
  }, [authorizedTracks, effectiveTrackId]);

  // Verified KPI & Queue Metrics
  const enrolledStudentsKpi =
    studentCounts !== null ? String(studentCounts.approvedCount) : loading ? "…" : "—";

  const activeTracksKpi = String(scopedTracks.length);

  const totalSessionsKpi = useMemo(() => {
    if (sessions !== null) return String(sessions.length);
    if (scopedTracks.length > 0) {
      const hasCounts = scopedTracks.every((t) => typeof t._count?.sessions === "number");
      if (hasCounts) {
        return String(
          scopedTracks.reduce((sum, t) => sum + (t._count?.sessions || 0), 0)
        );
      }
    }
    return loading ? "…" : "—";
  }, [sessions, scopedTracks, loading]);

  const totalSubmissionsKpi = useMemo(() => {
    if (tasks === null) return loading ? "…" : "—";
    return String(
      tasks.reduce((sum, t) => sum + (t._count?.submissions || 0), 0)
    );
  }, [tasks, loading]);

  const ungradedSubmissionsCount = useMemo<number | null>(() => {
    if (tasks === null) return null;
    return tasks.reduce((sum, t) => sum + (t.ungradedCount || 0), 0);
  }, [tasks]);

  const firstUngradedTask = useMemo(() => {
    if (!tasks) return null;
    const withUngraded = tasks.filter((t) => (t.ungradedCount || 0) > 0);
    return withUngraded.length === 1 ? withUngraded[0] : null;
  }, [tasks]);

  // Session Schedule Classification (Open Check-In vs Upcoming/Scheduled vs Completed)
  const classifiedSchedule = useMemo(() => {
    if (!sessions) {
      return { openSessions: [], upcomingSessions: [], pastSessions: [] };
    }
    const nowMs = Date.now();
    const todayYmd = getCairoTodayYmd();
    const nowMins = getCairoMinutesNow();

    const openSessions: SessionItem[] = [];
    const upcomingSessions: SessionItem[] = [];
    const pastSessions: SessionItem[] = [];

    for (const s of sessions) {
      const isCodeOpen = Boolean(
        s.checkInCode &&
          (!s.codeExpiresAt || new Date(s.codeExpiresAt).getTime() > nowMs)
      );
      if (isCodeOpen) {
        openSessions.push(s);
        continue;
      }

      const sDate = (s.date || "").trim();
      if (sDate > todayYmd) {
        upcomingSessions.push(s);
      } else if (sDate === todayYmd) {
        const startMins = parseTimeMinutes(s.time);
        // Keep today's session under scheduled unless an explicit time ended >2.5 hours ago
        if (startMins === null || nowMins <= startMins + 150) {
          upcomingSessions.push(s);
        } else {
          pastSessions.push(s);
        }
      } else {
        pastSessions.push(s);
      }
    }

    // Sort upcoming earliest first (date ASC, then parsed time ASC, missing times after explicit times on same day)
    upcomingSessions.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const ma = parseTimeMinutes(a.time);
      const mb = parseTimeMinutes(b.time);
      if (ma === null && mb === null) return 0;
      if (ma === null) return 1;
      if (mb === null) return -1;
      return ma - mb;
    });

    // Sort past latest first
    pastSessions.sort((a, b) => b.date.localeCompare(a.date));

    return { openSessions, upcomingSessions, pastSessions };
  }, [sessions]);

  const studentManagementHref = (opts?: { status?: string; trackId?: string }) => {
    const targetTrack = opts?.trackId ?? effectiveTrackId;
    const targetStatus = opts?.status;
    const qs = new URLSearchParams();
    if (targetStatus && targetStatus !== "ALL") qs.set("status", targetStatus);
    if (targetTrack && targetTrack !== "ALL" && targetTrack !== "NONE") {
      qs.set("trackId", targetTrack);
    }

    if (isInstructor) {
      qs.set("view", "students");
      return `/dashboard?${qs.toString()}`;
    }
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return `/admin/students${suffix}`;
  };

  const openBroadcastDialog = () => {
    setBroadcastTrackId(
      isInstructor
        ? user?.assignedTrackId || "ALL"
        : effectiveTrackId && effectiveTrackId !== "NONE"
        ? effectiveTrackId
        : "ALL"
    );
    setShowBroadcastModal(true);
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastContent.trim() || broadcasting) return;
    setBroadcasting(true);

    const targetTrackId = isInstructor
      ? user?.assignedTrackId
      : broadcastTrackId === "ALL"
      ? null
      : broadcastTrackId;

    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: broadcastTitle.trim(),
          content: broadcastContent.trim(),
          category: broadcastCategory,
          targetAudience: broadcastAudience,
          trackId: targetTrackId,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          text: data.message || "Announcement published successfully.",
        });
        setShowBroadcastModal(false);
        setBroadcastTitle("");
        setBroadcastContent("");
        setBroadcastCategory("GENERAL");
        setBroadcastAudience("ALL");
        await loadScopedOverview();
      } else {
        setFeedback({
          text: data.error || "Failed to publish announcement.",
          isError: true,
        });
      }
    } catch {
      setFeedback({ text: "Network error while publishing announcement.", isError: true });
    } finally {
      setBroadcasting(false);
    }
  };

  const openCreateTaskDialog = () => {
    setCreateTaskError(null);
    const defaultTrack = isInstructor
      ? user?.assignedTrackId || ""
      : effectiveTrackId && effectiveTrackId !== "ALL" && effectiveTrackId !== "NONE"
      ? effectiveTrackId
      : authorizedTracks[0]?.id || "";
    setTaskTrackId(defaultTrack);

    if (!taskDeadline) {
      const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const offset = nextWeek.getTimezoneOffset() * 60000;
      setTaskDeadline(new Date(nextWeek.getTime() - offset).toISOString().slice(0, 16));
    }
    setShowCreateTaskModal(true);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingTask) return;
    setCreateTaskError(null);

    if (!taskTrackId || !taskTitle.trim() || !taskDescription.trim() || !taskDeadline) {
      setCreateTaskError("Please complete the track, title, description, and deadline.");
      return;
    }

    setCreatingTask(true);
    try {
      const parsedDeadline = new Date(taskDeadline);
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: taskTrackId,
          title: taskTitle.trim(),
          description: taskDescription.trim(),
          maxScore: Number(taskMaxScore) || 100,
          deadline: isNaN(parsedDeadline.getTime())
            ? taskDeadline
            : parsedDeadline.toISOString(),
          materialsLink: taskMaterialsLink.trim() || null,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          text: `Task "${taskTitle.trim()}" created successfully.`,
        });
        setShowCreateTaskModal(false);
        setTaskTitle("");
        setTaskDescription("");
        setTaskMaxScore(100);
        setTaskMaterialsLink("");
        await loadScopedOverview();
      } else {
        setCreateTaskError(data.error || "Failed to create task.");
      }
    } catch {
      setCreateTaskError("Network error while creating task.");
    } finally {
      setCreatingTask(false);
    }
  };

  if (!authReady && !user) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ backgroundColor: "var(--sp-bg)", color: "var(--sp-muted)" }}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-3 border-[#FFBE38] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium">Loading portal...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  // Student experience remains 100% preserved
  if (user.role === "STUDENT") {
    return (
      <div
        className="w-full min-h-screen flex flex-col transition-colors duration-200"
        style={{
          backgroundColor: "var(--sp-bg)",
          color: "var(--sp-ink)",
          fontFamily: "'Outfit', system-ui, sans-serif",
        }}
      >
        <TopNav
          selectedTrackId={selectedTrackId}
          onTrackChange={(id) => setSelectedTrackId(id)}
        />
        <main className="flex-1 w-full">
          <StudentPortalView user={user} selectedTrackId={selectedTrackId} />
        </main>
      </div>
    );
  }

  // Authorized Instructor full-width Student Management subview
  if (isInstructor && viewParam === "students") {
    return (
      <StudentManagementView
        initialStatus={statusQuery}
        initialTrackId={user.assignedTrackId || undefined}
        backHref="/dashboard"
      />
    );
  }

  const staffPortalEyebrow = isAdmin
    ? "ADMIN PORTAL"
    : isExec
    ? "EXECUTIVE PORTAL"
    : "INSTRUCTOR PORTAL";

  const activeScopeTrackName =
    effectiveTrackId && effectiveTrackId !== "ALL" && effectiveTrackId !== "NONE"
      ? tracks.find((t) => t.id === effectiveTrackId)?.name ||
        user?.assignedTrack?.name ||
        null
      : null;

  const trackNameById = new Map(tracks.map((t) => [t.id, t.name]));

  const pendingAdmissionsVal = studentCounts?.pendingCount ?? null;
  const hasAnyPendingAttention =
    (ungradedSubmissionsCount !== null && ungradedSubmissionsCount > 0) ||
    (pendingAdmissionsVal !== null && pendingAdmissionsVal > 0);

  return (
    <div
      className="w-full min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav
        selectedTrackId={effectiveTrackId}
        onTrackChange={isExec ? handleTrackChange : undefined}
      />

      <main className="flex-1 w-full min-w-0">
        {/* 01. Compact Shared Aswan Panorama Banner (~165px desktop) */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-7 min-h-[150px] sm:min-h-[174px] flex flex-col justify-center">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] sm:text-[12.5px] font-bold uppercase tracking-[2px]">
              <GraduationCap className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>{staffPortalEyebrow}</span>
            </div>

            <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
              <h1 className="att-banner-title text-[clamp(1.9rem,3.4vw,2.85rem)] font-extrabold leading-[1.06] tracking-[-0.028em]">
                {isInstructor ? "Track" : "Branch"}{" "}
                <span
                  className="att-banner-accent"
                  style={{ color: "#FFBE38" }}
                >
                  Overview
                </span>
              </h1>

              {activeScopeTrackName && (
                <span
                  className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12.5px] font-semibold"
                  style={{
                    backgroundColor: "rgba(13, 32, 53, 0.82)",
                    borderColor: "rgba(255, 190, 56, 0.4)",
                    color: "#F8FAFC",
                  }}
                >
                  <span>{activeScopeTrackName}</span>
                  {isExec && (
                    <button
                      type="button"
                      onClick={() => handleTrackChange("ALL")}
                      aria-label="Clear track filter"
                      className="text-[#FFBE38] hover:underline cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </span>
              )}
            </div>
          </div>
        </section>

        <div className="portal-shell-container pt-6 pb-12 space-y-6">
          {/* Mobile Track Selector (< 768px for Exec roles) */}
          {isExec && tracks.length > 0 && (
            <div className="md:hidden relative">
              <select
                aria-label="Filter dashboard by track"
                value={effectiveTrackId}
                onChange={(e) => handleTrackChange(e.target.value)}
                className="w-full appearance-none min-h-[44px] rounded-[11px] border px-3.5 pr-9 text-[14px] font-medium focus:outline-none focus:border-[#FFBE38]"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              >
                <option value="ALL">All Tracks</option>
                {tracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-[var(--sp-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          {/* Feedback / Error Banner */}
          {feedback && (
            <div
              role="status"
              className={`rounded-[12px] border px-4 py-3 text-[13.5px] font-medium flex items-center justify-between gap-3 ${
                feedback.isError
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                  : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.isError ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss notification"
                className="p-1 rounded hover:bg-black/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {refreshError && (
            <div
              className="rounded-[12px] border p-4 flex flex-wrap items-center justify-between gap-3"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <div className="flex items-center gap-2.5 text-[13.5px]">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{refreshError}</span>
              </div>
              <button
                type="button"
                onClick={loadScopedOverview}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-[9px] border text-[13px] font-semibold hover:border-[#FFBE38] cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* 02. Unified 4-Column KPI Strip */}
          <section
            aria-label="Key branch metrics"
            className="rounded-[14px] border overflow-hidden"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
            }}
          >
            <div className="grid grid-cols-2 lg:grid-cols-4">
              {/* KPI 1: Unique Enrolled (Approved) Students */}
              <Link
                href={studentManagementHref({ status: "APPROVED" })}
                className="group flex items-center gap-3.5 sm:gap-4 px-4 sm:px-6 py-4 sm:py-5 min-h-[84px] border-b lg:border-b-0 border-r transition-colors hover:bg-white/[0.025]"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <Users
                  className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-[var(--sp-gold)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[26px] sm:text-[31px] font-extrabold leading-none tracking-[-0.02em] text-[var(--sp-ink)]">
                    {enrolledStudentsKpi}
                  </span>
                  <span className="mt-1.5 block text-[13px] sm:text-[14px] font-medium text-[var(--sp-muted)] group-hover:text-[var(--sp-ink)] transition-colors truncate">
                    Enrolled students
                  </span>
                </div>
              </Link>

              {/* KPI 2: Active Tracks */}
              <Link
                href={isAdmin ? "/admin/tracks" : "#active-tracks"}
                className="group flex items-center gap-3.5 sm:gap-4 px-4 sm:px-6 py-4 sm:py-5 min-h-[84px] border-b lg:border-b-0 lg:border-r transition-colors hover:bg-white/[0.025]"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <Layers
                  className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-[var(--sp-gold)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[26px] sm:text-[31px] font-extrabold leading-none tracking-[-0.02em] text-[var(--sp-ink)]">
                    {activeTracksKpi}
                  </span>
                  <span className="mt-1.5 block text-[13px] sm:text-[14px] font-medium text-[var(--sp-muted)] group-hover:text-[var(--sp-ink)] transition-colors truncate">
                    {isInstructor ? "Assigned track" : "Active tracks"}
                  </span>
                </div>
              </Link>

              {/* KPI 3: Total Sessions */}
              <Link
                href="/sessions"
                className="group flex items-center gap-3.5 sm:gap-4 px-4 sm:px-6 py-4 sm:py-5 min-h-[84px] border-r transition-colors hover:bg-white/[0.025]"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <Calendar
                  className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-[var(--sp-gold)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[26px] sm:text-[31px] font-extrabold leading-none tracking-[-0.02em] text-[var(--sp-ink)]">
                    {totalSessionsKpi}
                  </span>
                  <span className="mt-1.5 block text-[13px] sm:text-[14px] font-medium text-[var(--sp-muted)] group-hover:text-[var(--sp-ink)] transition-colors truncate">
                    Total sessions
                  </span>
                </div>
              </Link>

              {/* KPI 4: Task Submissions */}
              <Link
                href="/tasks"
                className="group flex items-center gap-3.5 sm:gap-4 px-4 sm:px-6 py-4 sm:py-5 min-h-[84px] transition-colors hover:bg-white/[0.025]"
              >
                <FileCheck2
                  className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 text-[var(--sp-gold)]"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <span className="block text-[26px] sm:text-[31px] font-extrabold leading-none tracking-[-0.02em] text-[var(--sp-ink)]">
                    {totalSubmissionsKpi}
                  </span>
                  <span className="mt-1.5 block text-[13px] sm:text-[14px] font-medium text-[var(--sp-muted)] group-hover:text-[var(--sp-ink)] transition-colors truncate">
                    Task submissions
                  </span>
                </div>
              </Link>
            </div>
          </section>

          {/* 03. Reorganized 4-Button Quick Actions Row */}
          <section
            aria-label="Quick administrative actions"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
          >
            <button
              type="button"
              onClick={openBroadcastDialog}
              className="min-h-[48px] px-4 rounded-[11px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold text-[14.5px] inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              style={{ color: "#061321" }}
            >
              <Megaphone className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>Send announcement</span>
            </button>

            <Link
              href={studentManagementHref()}
              className="min-h-[48px] px-4 rounded-[11px] border font-semibold text-[14.5px] inline-flex items-center justify-center gap-2.5 hover:border-[#FFBE38] transition-colors"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
                color: "var(--sp-ink)",
              }}
            >
              <Users className="w-[18px] h-[18px] shrink-0 text-[var(--sp-muted)]" strokeWidth={1.85} />
              <span>{isAdmin ? "Manage students" : "View students"}</span>
            </Link>

            <button
              type="button"
              onClick={openCreateTaskDialog}
              className="min-h-[48px] px-4 rounded-[11px] border font-semibold text-[14.5px] inline-flex items-center justify-center gap-2.5 hover:border-[#FFBE38] transition-colors cursor-pointer"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
                color: "var(--sp-ink)",
              }}
            >
              <FilePlus2 className="w-[18px] h-[18px] shrink-0 text-[var(--sp-muted)]" strokeWidth={1.85} />
              <span>Create task</span>
            </button>

            <Link
              href="/sessions"
              className="min-h-[48px] px-4 rounded-[11px] border font-semibold text-[14.5px] inline-flex items-center justify-center gap-2.5 hover:border-[#FFBE38] transition-colors"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
                color: "var(--sp-ink)",
              }}
            >
              <Calendar className="w-[18px] h-[18px] shrink-0 text-[var(--sp-muted)]" strokeWidth={1.85} />
              <span>Manage sessions</span>
            </Link>
          </section>

          {/* 04. Two-Column Operational Row: Session Schedule + Needs Attention */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {/* Left Panel: Session Schedule */}
            <section
              aria-labelledby="session-schedule-heading"
              className="rounded-[14px] border p-5 flex flex-col justify-between"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <h2
                    id="session-schedule-heading"
                    className="text-[18px] font-bold tracking-[-0.015em] text-[var(--sp-ink)]"
                  >
                    Session schedule
                  </h2>
                  <Link
                    href="/sessions"
                    className="text-[13.5px] font-semibold text-[#946000] dark:text-[#FFBE38] hover:underline"
                  >
                    View all
                  </Link>
                </div>

                {sessions === null ? (
                  <p className="py-6 text-[14px] text-[var(--sp-muted)]">
                    {loading ? "Loading session schedule..." : "Session schedule unavailable."}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {/* Genuinely Open Live Attendance Sessions (Prioritized) */}
                    {classifiedSchedule.openSessions.map((sess) => {
                      const tile = formatDateTile(sess.date);
                      const meta = [
                        sess.track?.name || trackNameById.get(sess.trackId),
                        sess.time || null,
                        sess.location || null,
                      ]
                        .filter(Boolean)
                        .join(" · ");

                      return (
                        <div
                          key={sess.id}
                          className="rounded-[12px] border border-emerald-500/40 bg-emerald-500/[0.07] p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className="w-[52px] h-[54px] rounded-[10px] border flex flex-col items-center justify-center shrink-0 text-center"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--sp-muted)] leading-none">
                                {tile.month}
                              </span>
                              <span className="text-[19px] font-extrabold leading-tight mt-0.5 text-[var(--sp-ink)]">
                                {tile.day}
                              </span>
                            </div>

                            <div className="min-w-0">
                              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-500 mb-0.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                Attendance check-in open
                              </span>
                              <p
                                dir="auto"
                                className="text-[15.5px] font-bold text-[var(--sp-ink)] truncate"
                              >
                                {sess.title}
                              </p>
                              {meta && (
                                <p className="text-[13px] text-[var(--sp-muted)] truncate">
                                  {meta}
                                </p>
                              )}
                            </div>
                          </div>

                          <Link
                            href={`/attendance/${sess.id}`}
                            className="min-h-[42px] px-4 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[13.5px] font-bold inline-flex items-center justify-center shrink-0 transition-colors"
                            style={{ color: "#061321" }}
                          >
                            Take attendance
                          </Link>
                        </div>
                      );
                    })}

                    {/* Upcoming / Today Scheduled Sessions (Earliest First) */}
                    {classifiedSchedule.upcomingSessions.length > 0 ? (
                      <div
                        className="divide-y"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        {classifiedSchedule.upcomingSessions.slice(0, 3).map((sess, idx) => {
                          const tile = formatDateTile(sess.date);
                          const meta = [
                            sess.track?.name || trackNameById.get(sess.trackId),
                            sess.time || null,
                            sess.location || null,
                          ]
                            .filter(Boolean)
                            .join(" · ");

                          return (
                            <div
                              key={sess.id}
                              className={`flex items-center justify-between gap-3 ${
                                idx === 0 ? "pb-3" : "py-3"
                              }`}
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div
                                  className="w-[52px] h-[54px] rounded-[10px] border flex flex-col items-center justify-center shrink-0 text-center"
                                  style={{
                                    backgroundColor: "var(--sp-chip)",
                                    borderColor: "var(--sp-line)",
                                  }}
                                >
                                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--sp-muted)] leading-none">
                                    {tile.month}
                                  </span>
                                  <span className="text-[19px] font-extrabold leading-tight mt-0.5 text-[var(--sp-ink)]">
                                    {tile.day}
                                  </span>
                                </div>

                                <div className="min-w-0">
                                  <p
                                    dir="auto"
                                    className="text-[15.5px] font-bold text-[var(--sp-ink)] truncate"
                                  >
                                    {sess.title}
                                  </p>
                                  <p className="text-[13.5px] text-[var(--sp-muted)] mt-0.5 truncate">
                                    {meta || tile.full}
                                  </p>
                                </div>
                              </div>

                              <Link
                                href={`/attendance/${sess.id}`}
                                className="min-h-[38px] px-3 rounded-[9px] border text-[12.5px] font-semibold hover:border-[#FFBE38] shrink-0 inline-flex items-center transition-colors"
                                style={{
                                  borderColor: "var(--sp-line)",
                                  color: "var(--sp-ink)",
                                }}
                              >
                                Attendance
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      classifiedSchedule.openSessions.length === 0 && (
                        <div className="py-2">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-[var(--sp-muted)]">
                            <span>No upcoming sessions scheduled.</span>
                            <Link
                              href="/sessions"
                              className="font-semibold text-[#946000] dark:text-[#FFBE38] hover:underline"
                            >
                              Schedule a session →
                            </Link>
                          </div>

                          {/* Clearly Separated Past/Completed Sessions for Retrospective Attendance */}
                          {classifiedSchedule.pastSessions.length > 0 && (
                            <div
                              className="mt-3.5 pt-3 border-t space-y-2.5"
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <span className="block text-[11.5px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                                Recent completed sessions
                              </span>
                              {classifiedSchedule.pastSessions.slice(0, 2).map((sess) => {
                                const tile = formatDateTile(sess.date);
                                const meta = [
                                  sess.track?.name || trackNameById.get(sess.trackId),
                                  sess.time || null,
                                  "Completed",
                                ]
                                  .filter(Boolean)
                                  .join(" · ");

                                return (
                                  <div
                                    key={sess.id}
                                    className="flex items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div
                                        className="w-[46px] h-[48px] rounded-[9px] border flex flex-col items-center justify-center shrink-0 text-center opacity-80"
                                        style={{
                                          backgroundColor: "var(--sp-bg)",
                                          borderColor: "var(--sp-line)",
                                        }}
                                      >
                                        <span className="text-[10px] font-bold uppercase text-[var(--sp-muted)] leading-none">
                                          {tile.month}
                                        </span>
                                        <span className="text-[16px] font-bold leading-tight mt-0.5 text-[var(--sp-ink)]">
                                          {tile.day}
                                        </span>
                                      </div>

                                      <div className="min-w-0">
                                        <p
                                          dir="auto"
                                          className="text-[14.5px] font-semibold text-[var(--sp-ink)] truncate"
                                        >
                                          {sess.title}
                                        </p>
                                        <p className="text-[12.5px] text-[var(--sp-muted)] truncate">
                                          {meta}
                                        </p>
                                      </div>
                                    </div>

                                    <Link
                                      href={`/attendance/${sess.id}`}
                                      className="min-h-[36px] px-3 rounded-[8px] border text-[12.5px] font-medium hover:border-[#FFBE38] shrink-0 inline-flex items-center transition-colors"
                                      style={{
                                        borderColor: "var(--sp-line)",
                                        color: "var(--sp-ink)",
                                      }}
                                    >
                                      Attendance
                                    </Link>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Right Panel: Needs Attention */}
            <section
              aria-labelledby="needs-attention-heading"
              className="rounded-[14px] border p-5 flex flex-col justify-between"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-3">
                  <h2
                    id="needs-attention-heading"
                    className="text-[18px] font-bold tracking-[-0.015em] text-[var(--sp-ink)]"
                  >
                    Needs attention
                  </h2>
                  {!loading &&
                    ungradedSubmissionsCount === 0 &&
                    pendingAdmissionsVal === 0 && (
                      <span className="text-[12.5px] font-medium text-emerald-600 dark:text-emerald-400">
                        All caught up
                      </span>
                    )}
                </div>

                <div>
                  {/* Actionable Queue 1: Ungraded Task Submissions */}
                  <Link
                    href={firstUngradedTask ? `/tasks/${firstUngradedTask.id}` : "/tasks"}
                    className="group min-h-[58px] py-3.5 flex items-center justify-between gap-4 border-b transition-colors hover:opacity-95"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <ClipboardList
                        className="w-[22px] h-[22px] shrink-0 text-[var(--sp-gold)]"
                        strokeWidth={1.85}
                        aria-hidden="true"
                      />
                      <span className="text-[15.5px] font-semibold text-[var(--sp-ink)]">
                        Submissions to grade
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {ungradedSubmissionsCount === null ? (
                        <span className="text-[18px] font-bold text-[var(--sp-muted)]">
                          {loading ? "…" : "—"}
                        </span>
                      ) : ungradedSubmissionsCount > 0 ? (
                        <>
                          <span className="text-[22px] font-extrabold text-[#946000] dark:text-[#FFBE38]">
                            {ungradedSubmissionsCount}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[var(--sp-muted)] group-hover:translate-x-0.5 transition-transform" />
                        </>
                      ) : (
                        <>
                          <span className="text-[21px] font-bold text-[var(--sp-muted)]">
                            0
                          </span>
                          <Check className="w-4 h-4 text-[var(--sp-muted)]" />
                        </>
                      )}
                    </div>
                  </Link>

                  {/* Actionable Queue 2: Pending Student Admissions */}
                  <Link
                    href={studentManagementHref({ status: "PENDING" })}
                    className="group min-h-[58px] py-3.5 flex items-center justify-between gap-4 transition-colors hover:opacity-95"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <UserPlus
                        className="w-[22px] h-[22px] shrink-0 text-[var(--sp-gold)]"
                        strokeWidth={1.85}
                        aria-hidden="true"
                      />
                      <span className="text-[15.5px] font-semibold text-[var(--sp-ink)]">
                        Pending admissions
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {pendingAdmissionsVal === null ? (
                        <span className="text-[18px] font-bold text-[var(--sp-muted)]">
                          {loading ? "…" : "—"}
                        </span>
                      ) : pendingAdmissionsVal > 0 ? (
                        <>
                          <span className="text-[22px] font-extrabold text-[#946000] dark:text-[#FFBE38]">
                            {pendingAdmissionsVal}
                          </span>
                          <ChevronRight className="w-4 h-4 text-[var(--sp-muted)] group-hover:translate-x-0.5 transition-transform" />
                        </>
                      ) : (
                        <>
                          <span className="text-[21px] font-bold text-[var(--sp-muted)]">
                            0
                          </span>
                          <Check className="w-4 h-4 text-[var(--sp-muted)]" />
                        </>
                      )}
                    </div>
                  </Link>
                </div>
              </div>

              {!loading &&
                !hasAnyPendingAttention &&
                ungradedSubmissionsCount !== null &&
                pendingAdmissionsVal !== null && (
                  <p className="pt-2 text-[12.5px] text-[var(--sp-muted)]">
                    No ungraded submissions or pending admission requests in the current scope.
                  </p>
                )}
            </section>
          </div>

          {/* 05. Active Tracks Compact Table */}
          <section id="active-tracks" aria-labelledby="active-tracks-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="active-tracks-heading"
                className="text-[20px] font-bold tracking-[-0.018em] text-[var(--sp-ink)]"
              >
                {isInstructor ? "Assigned track" : "Active tracks"}
              </h2>
              <Link
                href={isAdmin ? "/admin/tracks" : "/sessions"}
                className="text-[13.5px] font-semibold text-[#946000] dark:text-[#FFBE38] hover:underline"
              >
                {isAdmin ? "View all tracks" : "All sessions"}
              </Link>
            </div>

            {scopedTracks.length === 0 ? (
              <div
                className="rounded-[14px] border p-8 text-center text-[14px] text-[var(--sp-muted)]"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                {loading ? "Loading tracks..." : "No tracks available in this scope."}
              </div>
            ) : (
              <>
                {/* Desktop & Tablet Compact Table */}
                <div
                  className="hidden sm:block rounded-[14px] border overflow-hidden"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <table className="w-full text-left border-collapse">
                    <thead className="att-thead">
                      <tr
                        className="border-b text-[13.5px] font-semibold"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <th className="py-3 pl-6 pr-4">Track</th>
                        <th className="py-3 px-4 text-center">Enrollments</th>
                        <th className="py-3 px-4 text-center">Sessions</th>
                        <th className="py-3 pl-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scopedTracks.map((trk, idx) => {
                        const enrollmentsCount = trk._count?.enrollments ?? 0;
                        const sessionsCount = trk._count?.sessions ?? 0;
                        const isLast = idx === scopedTracks.length - 1;
                        const isDescOpen = expandedTrackDescId === trk.id;

                        return (
                          <tr
                            key={trk.id}
                            className={`transition-colors hover:bg-white/[0.025] ${
                              !isLast ? "border-b" : ""
                            }`}
                            style={{ borderColor: "var(--sp-line)" }}
                          >
                            <td className="py-3.5 pl-6 pr-4">
                              <div className="flex items-center gap-3">
                                <TrackBadgeIcon name={trk.name} />
                                <span className="text-[15px] font-bold text-[var(--sp-ink)]">
                                  {trk.name}
                                </span>
                                {trk.description && (
                                  <button
                                    type="button"
                                    aria-expanded={isDescOpen}
                                    aria-label={`Track description for ${trk.name}`}
                                    onClick={() =>
                                      setExpandedTrackDescId(isDescOpen ? null : trk.id)
                                    }
                                    className="p-1 rounded text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                                  >
                                    <Info className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                              {isDescOpen && trk.description && (
                                <p className="mt-1.5 pl-8 text-[13px] text-[var(--sp-muted)] max-w-xl">
                                  {trk.description}
                                </p>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-center text-[15px] font-bold text-[var(--sp-ink)]">
                              {enrollmentsCount}
                            </td>

                            <td className="py-3.5 px-4 text-center text-[15px] font-bold text-[var(--sp-ink)]">
                              {sessionsCount}
                            </td>

                            <td className="py-3.5 pl-4 pr-6 text-right">
                              <div className="inline-flex items-center justify-end gap-5">
                                <Link
                                  href={studentManagementHref({ trackId: trk.id })}
                                  onClick={() => {
                                    if (isExec) {
                                      try {
                                        sessionStorage.setItem("eelu_staff_track_filter", trk.id);
                                      } catch {}
                                    }
                                  }}
                                  className="min-h-[38px] inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] transition-colors"
                                >
                                  <Users className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                                  <span>Students</span>
                                </Link>

                                <Link
                                  href="/sessions"
                                  onClick={() => {
                                    if (isExec) {
                                      try {
                                        sessionStorage.setItem("eelu_staff_track_filter", trk.id);
                                      } catch {}
                                    }
                                  }}
                                  className="min-h-[38px] inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] transition-colors"
                                >
                                  <Calendar className="w-4 h-4 shrink-0" strokeWidth={1.85} />
                                  <span>Sessions</span>
                                </Link>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Labeled Cards (< 640px) */}
                <div className="sm:hidden space-y-2.5">
                  {scopedTracks.map((trk) => {
                    const enrollmentsCount = trk._count?.enrollments ?? 0;
                    const sessionsCount = trk._count?.sessions ?? 0;
                    return (
                      <div
                        key={trk.id}
                        className="rounded-[13px] border p-4 space-y-3"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <TrackBadgeIcon name={trk.name} />
                          <span className="text-[15.5px] font-bold text-[var(--sp-ink)]">
                            {trk.name}
                          </span>
                        </div>
                        {trk.description && (
                          <p className="text-[12.5px] text-[var(--sp-muted)] line-clamp-2">
                            {trk.description}
                          </p>
                        )}
                        <div className="flex items-center gap-5 text-[13px] text-[var(--sp-muted)]">
                          <span>
                            Enrollments:{" "}
                            <strong className="text-[var(--sp-ink)]">
                              {enrollmentsCount}
                            </strong>
                          </span>
                          <span>
                            Sessions:{" "}
                            <strong className="text-[var(--sp-ink)]">
                              {sessionsCount}
                            </strong>
                          </span>
                        </div>
                        <div
                          className="pt-2.5 border-t grid grid-cols-2 gap-2"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <Link
                            href={studentManagementHref({ trackId: trk.id })}
                            className="min-h-[44px] rounded-[9px] border inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold"
                            style={{ borderColor: "var(--sp-line)" }}
                          >
                            <Users className="w-4 h-4" />
                            <span>Students</span>
                          </Link>
                          <Link
                            href="/sessions"
                            className="min-h-[44px] rounded-[9px] border inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold"
                            style={{ borderColor: "var(--sp-line)" }}
                          >
                            <Calendar className="w-4 h-4" />
                            <span>Sessions</span>
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </section>

          {/* 06. Latest Announcements Compact Expandable Rows */}
          <section aria-labelledby="latest-announcements-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="latest-announcements-heading"
                className="text-[20px] font-bold tracking-[-0.018em] text-[var(--sp-ink)]"
              >
                Latest announcements
              </h2>
              <Link
                href="/announcements"
                className="text-[13.5px] font-semibold text-[#946000] dark:text-[#FFBE38] hover:underline"
              >
                View all
              </Link>
            </div>

            {announcements.length === 0 ? (
              <div
                className="rounded-[12px] border px-5 py-4 text-[14px] text-[var(--sp-muted)]"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                No announcements published in this scope yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {announcements.slice(0, 3).map((ann) => {
                  const rawTitle = stripHtmlPlain(ann.title) || "Untitled announcement";
                  const rawBody = stripHtmlPlain(ann.content);
                  const isExpanded = expandedAnnouncementId === ann.id;
                  const scopeLabel = ann.trackId
                    ? trackNameById.get(ann.trackId) || null
                    : "Branch-wide";
                  const pubDate = new Date(ann.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  });

                  return (
                    <div
                      key={ann.id}
                      className="rounded-[12px] border transition-colors"
                      style={{
                        backgroundColor: "var(--sp-panel)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedAnnouncementId(isExpanded ? null : ann.id)
                        }
                        className="w-full min-h-[52px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Megaphone
                            className="w-[18px] h-[18px] shrink-0 text-[var(--sp-gold)]"
                            strokeWidth={1.9}
                            aria-hidden="true"
                          />
                          <span
                            dir="auto"
                            className="text-[15px] font-bold text-[var(--sp-ink)] truncate"
                          >
                            {rawTitle}
                          </span>
                          {scopeLabel && (
                            <span
                              className="hidden sm:inline-flex items-center rounded-md border px-2 py-0.5 text-[11.5px] font-medium shrink-0"
                              style={{
                                backgroundColor: "var(--sp-bg)",
                                borderColor: "var(--sp-line)",
                                color: "var(--sp-muted)",
                              }}
                            >
                              {scopeLabel}
                            </span>
                          )}
                        </div>

                        <span className="text-[13.5px] font-medium text-[var(--sp-muted)] shrink-0">
                          {pubDate}
                        </span>
                      </button>

                      {isExpanded && (
                        <div
                          className="px-4 sm:px-5 pb-4 pt-2 border-t text-[13.5px] space-y-1.5"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          {rawBody && (
                            <p
                              dir="auto"
                              className="text-[var(--sp-ink)] opacity-90 whitespace-pre-line leading-relaxed"
                            >
                              {rawBody}
                            </p>
                          )}
                          <p className="text-[12px] text-[var(--sp-muted)]">
                            {scopeLabel ? `${scopeLabel} · ` : ""}
                            {ann.authorName ? `Published by ${ann.authorName}` : ""}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Branch Supervisor Card (Approved Overview requirement) */}
          <div className="pt-2">
            <BranchSupervisorCard />
          </div>
        </div>

        <footer
          className="mt-auto border-t"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="portal-shell-container py-5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--sp-muted)]">
            <span>© 2026 EELU Aswan Student Branch</span>
            <span>Official Branch Management Portal · 2026–2027</span>
          </div>
        </footer>
      </main>

      {/* Dialog 1: Send Announcement (Preserves audience, category, and track scope) */}
      {showBroadcastModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="broadcast-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-lg rounded-[16px] border p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="flex items-center gap-2.5">
                <Megaphone className="w-5 h-5 text-[var(--sp-gold)]" />
                <h3 id="broadcast-modal-title" className="text-[18px] font-bold">
                  Send announcement
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowBroadcastModal(false)}
                aria-label="Close announcement dialog"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendBroadcast} className="space-y-4 text-[13.5px]">
              <div>
                <label className="block font-semibold mb-1.5">
                  Announcement title *
                </label>
                <input
                  type="text"
                  required
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  placeholder="e.g. Upcoming project presentations"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5">Category</label>
                  <select
                    value={broadcastCategory}
                    onChange={(e) => setBroadcastCategory(e.target.value)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3 focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <option value="GENERAL">General</option>
                    <option value="SCHEDULE">Schedule</option>
                    <option value="TASK">Assignment</option>
                    <option value="URGENT">Important</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">Audience</label>
                  <select
                    value={broadcastAudience}
                    onChange={(e) => setBroadcastAudience(e.target.value)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3 focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <option value="ALL">All members</option>
                    <option value="STUDENTS_ONLY">Students only</option>
                    <option value="STAFF_ONLY">Staff only</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">Track scope</label>
                  {isInstructor ? (
                    <div
                      className="min-h-[44px] rounded-[10px] border px-3 flex items-center text-[13px] font-medium truncate"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      {user?.assignedTrack?.name || "Assigned track"}
                    </div>
                  ) : (
                    <select
                      value={broadcastTrackId}
                      onChange={(e) => setBroadcastTrackId(e.target.value)}
                      className="w-full min-h-[44px] rounded-[10px] border px-3 focus:outline-none focus:border-[#FFBE38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    >
                      <option value="ALL">Branch-wide (All)</option>
                      {tracks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Message *</label>
                <textarea
                  required
                  rows={4}
                  value={broadcastContent}
                  onChange={(e) => setBroadcastContent(e.target.value)}
                  placeholder="Write announcement details..."
                  className="w-full rounded-[10px] border p-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  disabled={broadcasting}
                  onClick={() => setShowBroadcastModal(false)}
                  className="min-h-[44px] px-4 rounded-[10px] border font-medium cursor-pointer"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={broadcasting}
                  className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {broadcasting ? "Publishing..." : "Publish announcement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dialog 2: Create Task (Uses real POST /api/tasks handler & validations) */}
      {showCreateTaskModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-task-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-lg rounded-[16px] border p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div
              className="flex items-center justify-between pb-3 border-b"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="flex items-center gap-2.5">
                <FilePlus2 className="w-5 h-5 text-[var(--sp-gold)]" />
                <h3 id="create-task-modal-title" className="text-[18px] font-bold">
                  Create task
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateTaskModal(false)}
                aria-label="Close create task dialog"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createTaskError && (
              <div className="rounded-[10px] border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-[13px] text-rose-400">
                {createTaskError}
              </div>
            )}

            <form onSubmit={handleCreateTask} className="space-y-4 text-[13.5px]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5">Track *</label>
                  {isInstructor ? (
                    <div
                      className="min-h-[44px] rounded-[10px] border px-3.5 flex items-center font-medium"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      {user?.assignedTrack?.name || "Assigned track"}
                    </div>
                  ) : (
                    <select
                      required
                      value={taskTrackId}
                      onChange={(e) => setTaskTrackId(e.target.value)}
                      className="w-full min-h-[44px] rounded-[10px] border px-3 focus:outline-none focus:border-[#FFBE38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    >
                      <option value="">Select track...</option>
                      {authorizedTracks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1.5">Max score *</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    required
                    value={taskMaxScore}
                    onChange={(e) => setTaskMaxScore(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Task title *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g. Responsive Layout Project"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">
                  Submission deadline *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={taskDeadline}
                  onChange={(e) => setTaskDeadline(e.target.value)}
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">
                  Requirements &amp; instructions *
                </label>
                <textarea
                  required
                  rows={3}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Describe task deliverables and grading criteria..."
                  className="w-full rounded-[10px] border p-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">
                  Reference materials URL (optional)
                </label>
                <input
                  type="url"
                  value={taskMaterialsLink}
                  onChange={(e) => setTaskMaterialsLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <Link
                  href="/tasks"
                  className="text-[13px] font-semibold text-[#946000] dark:text-[#FFBE38] hover:underline"
                >
                  Open full tasks manager →
                </Link>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={creatingTask}
                    onClick={() => setShowCreateTaskModal(false)}
                    className="min-h-[44px] px-4 rounded-[10px] border font-medium cursor-pointer"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingTask}
                    className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold cursor-pointer disabled:opacity-50"
                    style={{ color: "#061321" }}
                  >
                    {creatingTask ? "Creating..." : "Create task"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center text-sm"
          style={{ backgroundColor: "var(--sp-bg)", color: "var(--sp-muted)" }}
        >
          Loading Overview...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
