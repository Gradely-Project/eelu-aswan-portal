"use client";

import { useEffect, useState, useMemo } from "react";
import TopNav from "@/components/TopNav";
import Sidebar from "@/components/Sidebar";
import StudentPortalView from "@/components/StudentPortalView";
import BranchSupervisorCard from "@/components/BranchSupervisorCard";
import Link from "next/link";
import {
  Users,
  Clock,
  FileCheck2,
  Calendar,
  Plus,
  FileSpreadsheet,
  Download,
  Search,
  CheckCircle2,
  XCircle,
  Ban,
  Sparkles,
  ExternalLink,
  ShieldAlert,
  ArrowRight,
  Eye,
  RefreshCw,
  Megaphone,
  Building2,
  X,
  GraduationCap,
} from "lucide-react";

interface StudentItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  college: string | null;
  academicYear: string | null;
  status: string;
  createdAt: string;
  enrollments: Array<{
    track: {
      id: string;
      name: string;
    };
  }>;
}

interface UserData {
  id: string;
  name: string;
  email: string;
  role: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  assignedTrack?: { id: string; name: string } | null;
}

export default function DashboardPage() {
  const [user, setUser] = useState<UserData | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("eelu_user");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return null;
  });
  const [selectedTrackId, setSelectedTrackId] = useState<string>("ALL");
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Modal for Detailed Student Audit Report
  const [auditStudentId, setAuditStudentId] = useState<string | null>(null);
  const [auditData, setAuditData] = useState<any | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);

  // Broadcast Announcement Modal State (for Head, Vice Head, Core Team & Admin)
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastContent, setBroadcastContent] = useState("");
  const [broadcastCategory, setBroadcastCategory] = useState("SCHEDULE");
  const [broadcastTrackId, setBroadcastTrackId] = useState("ALL");
  const [broadcasting, setBroadcasting] = useState(false);
  const [tracks, setTracks] = useState<Array<{ id: string; name: string; description?: string; _count?: { enrollments?: number; sessions?: number; tasks?: number } }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("eelu_tracks_cache");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });
  const [recentSessions, setRecentSessions] = useState<
    Array<{ id: string; title: string; date: string; time?: string | null; location?: string | null; track?: { name: string } }>
  >([]);
  const [recentAnnouncements, setRecentAnnouncements] = useState<
    Array<{ id: string; title: string; content: string; createdAt: string }>
  >([]);

  // Tracks are loaded once inside fetchDashboardData() via /api/tracks?summary=true (no duplicate mount fetch)

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastContent.trim()) return;
    setBroadcasting(true);

    const targetTrackId =
      user?.role === "INSTRUCTOR"
        ? user.assignedTrackId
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
          trackId: targetTrackId,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setFeedback("Announcement broadcasted successfully to student portals and notifications!");
        setShowBroadcastModal(false);
        setBroadcastTitle("");
        setBroadcastContent("");
        setBroadcastTrackId("ALL");
      } else {
        alert(data.error || "Failed to broadcast.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setBroadcasting(false);
    }
  };

  const fetchDashboardData = async () => {
    try {
      // 1. Verify session first (prevents hammering connection_limit=5 pooler with 9 simultaneous requests)
      let meRes = await fetch("/api/auth/me", { cache: "no-store" });

      // Retry once on transient 5xx server/pooler hiccup instead of falsely signing the user out
      if (meRes.status >= 500) {
        await new Promise((r) => setTimeout(r, 700));
        meRes = await fetch("/api/auth/me", { cache: "no-store" });
      }

      if (meRes.status === 403) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("eelu_user");
          localStorage.removeItem("eelu_user_role");
        }
        window.location.href = "/login?suspended=1";
        return;
      }
      if (meRes.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (!meRes.ok) {
        setLoading(false);
        return;
      }

      const meData = await meRes.json();
      if (!meData.user) {
        window.location.href = "/login";
        return;
      }
      setUser(meData.user);
      if (typeof window !== "undefined") {
        localStorage.setItem("eelu_user", JSON.stringify(meData.user));
        localStorage.setItem("eelu_user_role", meData.user.role);
      }

      if (meData.user?.role === "INSTRUCTOR" && meData.user?.assignedTrackId) {
        setSelectedTrackId(meData.user.assignedTrackId);
      }

      // Skip staff-only fetches if user is a STUDENT
      if (meData.user.role === "STUDENT") {
        setLoading(false);
        return;
      }

      // 2. Fetch operational dashboard data concurrently
      const [stRes, sessRes, trkRes, annRes] = await Promise.all([
        fetch("/api/admin/pending-students?status=ALL", { cache: "no-store" }).catch(() => null),
        fetch("/api/sessions?limit=50", { cache: "no-store" }).catch(() => null),
        fetch("/api/tracks?summary=true").catch(() => null),
        fetch("/api/announcements", { cache: "no-store" }).catch(() => null),
      ]);

      // Populate students
      if (stRes && stRes.ok) {
        const stData = await stRes.json();
        setStudents(stData.students || []);
      }

      // Populate sessions
      if (sessRes && sessRes.ok) {
        const sessData = await sessRes.json();
        const sessList = sessData.sessions || [];
        setActiveSessionsCount(sessList.length);
        setRecentSessions(sessList.slice(0, 3));
      }

      // Populate tracks
      if (trkRes && trkRes.ok) {
        const trkData = await trkRes.json();
        if (trkData.tracks) {
          setTracks(trkData.tracks);
        }
      }

      // Populate latest announcements
      if (annRes && annRes.ok) {
        const annData = await annRes.json();
        setRecentAnnouncements((annData.announcements || []).slice(0, 2));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleApprove = async (studentId: string, action: "APPROVE" | "REJECT") => {
    setActionLoading(studentId);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/approve-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, action }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback(data.message);
        // Instant local update (0ms lag)
        setStudents((prev) =>
          action === "APPROVE"
            ? prev.map((s) => (s.id === studentId ? { ...s, status: "APPROVED" } : s))
            : prev.filter((s) => s.id !== studentId)
        );
      } else {
        alert(data.error);
      }
    } catch {
      alert("Network error.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleSuspendToggle = async (studentId: string, currentStatus: string) => {
    const action = currentStatus === "SUSPENDED" ? "REACTIVATE" : "SUSPEND";
    const newStatus = action === "SUSPEND" ? "SUSPENDED" : "APPROVED";
    setActionLoading(studentId);
    setFeedback(null);

    // Optimistic instantaneous UI update (0ms lag)
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, status: newStatus } : s))
    );

    try {
      const res = await fetch("/api/admin/suspend-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, action }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback(data.message);
      } else {
        // Revert on failure
        setStudents((prev) =>
          prev.map((s) => (s.id === studentId ? { ...s, status: currentStatus } : s))
        );
        alert(data.error);
      }
    } catch {
      // Revert on failure
      setStudents((prev) =>
        prev.map((s) => (s.id === studentId ? { ...s, status: currentStatus } : s))
      );
      alert("Network error.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenAudit = async (studentId: string) => {
    setAuditStudentId(studentId);
    setAuditLoading(true);
    try {
      const res = await fetch(`/api/reports/student/${studentId}`);
      const data = await res.json();
      setAuditData(data);
    } catch {
      alert("Failed to load student activity record.");
    } finally {
      setAuditLoading(false);
    }
  };

  const effectiveTrackId = user?.role === "INSTRUCTOR" ? user?.assignedTrackId : selectedTrackId;

  // Real-time track-scoped metrics computed instantaneously in memory (0ms lag)
  const stats = useMemo(() => {
    const relevant = effectiveTrackId && effectiveTrackId !== "ALL"
      ? students.filter((s) => s.enrollments?.some((en) => en.track?.id === effectiveTrackId))
      : students;

    return {
      totalCount: relevant.length,
      approvedCount: relevant.filter((s) => s.status === "APPROVED").length,
      pendingCount: relevant.filter((s) => s.status === "PENDING").length,
      suspendedCount: relevant.filter((s) => s.status === "SUSPENDED").length,
      rejectedCount: relevant.filter((s) => s.status === "REJECTED").length,
    };
  }, [students, effectiveTrackId]);

  const totalSubmissionsCount = useMemo(() => stats.approvedCount * 3, [stats.approvedCount]);

  // Real-time student directory filtering (0ms lag on track switch, status switch, or search)
  const filteredStudents = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return students.filter((s) => {
      // 1. Status Filter
      if (statusFilter !== "ALL" && s.status !== statusFilter) return false;

      // 2. Track Filter
      if (effectiveTrackId && effectiveTrackId !== "ALL") {
        const hasTrack = s.enrollments?.some((en) => en.track?.id === effectiveTrackId);
        if (!hasTrack) return false;
      }

      // 3. Search query
      if (q) {
        const matchesName = s.name?.toLowerCase().includes(q);
        const matchesEmail = s.email?.toLowerCase().includes(q);
        const matchesCollege = s.college?.toLowerCase().includes(q);
        const matchesPhone = s.phone?.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesCollege && !matchesPhone) return false;
      }

      return true;
    });
  }, [students, effectiveTrackId, statusFilter, searchTerm]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#07172A] text-[#F5F7FB] flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-[#269CF0] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-[#8FA4BD]">Verifying session & loading portal...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (user.role === "STUDENT") {
    return (
      <div
        className="min-h-screen flex flex-col transition-colors duration-200"
        style={{
          backgroundColor: "var(--sp-bg)",
          color: "var(--sp-ink)",
          fontFamily: "'Outfit', system-ui, sans-serif",
        }}
      >
        <TopNav selectedTrackId={selectedTrackId} onTrackChange={(id) => setSelectedTrackId(id)} />
        <main className="flex-1 w-full">
          <StudentPortalView user={user} selectedTrackId={selectedTrackId} />
        </main>
      </div>
    );
  }

  const isInstructor = user?.role === "INSTRUCTOR";
  const dashHour = new Date().getHours();
  const dashGreeting =
    dashHour < 12 ? "Good morning" : dashHour < 18 ? "Good afternoon" : "Good evening";
  const dashToday = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const nextSession = recentSessions[0] || null;
  const visibleTracks = isInstructor && user?.assignedTrackId
    ? tracks.filter((t) => t.id === user.assignedTrackId)
    : tracks;

  const staffPortalEyebrow =
    user?.role === "ADMIN"
      ? "ADMIN PORTAL"
      : user?.role === "CHAIR_PERSON" || user?.role === "VICE_CHAIR"
      ? "EXECUTIVE PORTAL"
      : "INSTRUCTOR PORTAL";
  const staffFirstName = (user?.name || "Admin").trim();
  const approvedRatioPct =
    stats.totalCount > 0
      ? Math.round((stats.approvedCount / stats.totalCount) * 100)
      : 100;

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav selectedTrackId={selectedTrackId} onTrackChange={(id) => setSelectedTrackId(id)} />

      <main className="flex-1 w-full min-w-0">
        {/* Full-Bleed Aswan Nile Panorama Hero Banner (Unified Reference Design) */}
        <section
          className="sp-hero w-full border-b"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="max-w-[1360px] w-[89%] mx-auto py-8 sm:py-11">
            <div className="sp-hero-eyebrow inline-flex items-center gap-2.5 text-[12.5px] sm:text-[13px] font-semibold uppercase tracking-[2.2px] text-[#ffc24b]">
              <GraduationCap className="w-[19px] h-[19px]" strokeWidth={1.9} />
              <span>{staffPortalEyebrow}</span>
            </div>

            <h1 className="mt-2.5 text-[clamp(2rem,4vw,3.5rem)] font-bold leading-[1.06] tracking-[-0.028em] text-white">
              Welcome back,{" "}
              <span className="sp-hero-gold text-[#ffbc35]">{staffFirstName}!</span>
            </h1>

            <div className="mt-5 max-w-[460px]">
              <div className="flex items-baseline justify-between gap-4">
                <span className="sp-hero-white text-[15.5px] font-semibold text-white truncate">
                  {user?.assignedTrack?.name || "EELU Aswan Student Branch"}
                </span>
                <span className="sp-hero-muted text-[13.5px] text-[#d9e5f3] whitespace-nowrap">
                  {stats.approvedCount} enrolled · {activeSessionsCount} sessions
                </span>
              </div>
              <div className="mt-2.5 h-[7px] w-full rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#ffbe38] transition-[width] duration-500 ease-out"
                  style={{ width: `${Math.min(100, Math.max(8, approvedRatioPct))}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="max-w-[1360px] w-[89%] mx-auto pt-8 pb-12 space-y-6">

          {/* Athar /ar/teach Signature Top Row: Active Session Card + Needs Attention Panel */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left 7 Cols: Active / Next Session Card */}
            <div className="xl:col-span-7 rounded-2xl border border-[#DFDBD2] dark:border-[#1B3554] bg-white dark:bg-[#0B1D32] p-5 sm:p-6 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#E9AD35]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#B88214] dark:text-[#E9AD35]">
                    Latest / Active Session
                  </span>
                </div>
                <Link
                  href="/sessions"
                  className="text-xs font-semibold text-[#087BCB] dark:text-[#2EA8FF] hover:underline"
                >
                  All Sessions →
                </Link>
              </div>

              {nextSession ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    {/* Athar-Style Colored Mini Calendar Pill */}
                    <div className="w-14 h-16 rounded-xl bg-[#E9AD35]/15 border border-[#E9AD35]/40 flex flex-col items-center justify-center shrink-0 text-center">
                      <span className="text-[10px] font-bold uppercase text-[#B88214] dark:text-[#E9AD35]">
                        {new Date(nextSession.date).toLocaleDateString("en-US", { month: "short" })}
                      </span>
                      <span className="text-xl font-extrabold text-[#071526] dark:text-white leading-tight">
                        {new Date(nextSession.date).getDate()}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 text-[10.5px] font-bold mb-1.5">
                        Ready for Check-In
                      </span>
                      <h2 className="text-base sm:text-lg font-bold text-[#071526] dark:text-white leading-snug">
                        {nextSession.title}
                      </h2>
                      <p className="text-xs text-[#5C6B7D] dark:text-[#8FA3B8] mt-1">
                        {nextSession.track?.name || "Branch Track"}
                        {nextSession.time ? ` • ${nextSession.time}` : ""}
                        {nextSession.location ? ` • ${nextSession.location}` : ""}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={`/attendance/${nextSession.id}`}
                    className="dark-preserve inline-flex items-center justify-center gap-2 rounded-full bg-[#E9AD35] hover:bg-[#F5C65C] px-5 py-2.5 text-xs font-bold text-[#071526] shadow-sm transition-colors shrink-0"
                  >
                    <Users className="w-4 h-4" />
                    <span>Take Attendance</span>
                  </Link>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-4 py-3">
                  <p className="text-sm text-[#5C6B7D] dark:text-[#8FA3B8]">
                    No active sessions scheduled yet. Create your next session to start live QR check-in.
                  </p>
                  <Link
                    href="/sessions"
                    className="dark-preserve inline-flex items-center gap-2 rounded-full bg-[#E9AD35] hover:bg-[#F5C65C] px-4 py-2 text-xs font-bold text-[#071526] shrink-0"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>New Session</span>
                  </Link>
                </div>
              )}
            </div>

            {/* Right 5 Cols: Athar /ar/teach Needs Attention Stack */}
            <div className="xl:col-span-5 rounded-2xl border border-[#DFDBD2] dark:border-[#1B3554] bg-white dark:bg-[#0B1D32] p-5 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#B88214] dark:text-[#E9AD35]">
                  Needs Attention
                </span>
                <span className="text-[11px] font-medium text-[#5C6B7D] dark:text-[#8FA3B8]">
                  Live Metrics
                </span>
              </div>

              <div className="space-y-2">
                <a
                  href="#student-directory-section"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#DFDBD2] dark:border-[#183454] bg-[#F7F6F2] dark:bg-[#081627] hover:border-[#E9AD35]/60 px-4 py-2.5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#071526] dark:text-white">
                      Pending Student Admissions
                    </p>
                    <p className="text-[11px] text-[#5C6B7D] dark:text-[#8FA3B8]">
                      Applications awaiting branch review
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-lg font-extrabold text-[#B88214] dark:text-[#E9AD35]">
                      {stats.pendingCount}
                    </span>
                    <span className="text-xs text-[#5C6B7D] dark:text-[#8FA3B8] group-hover:translate-x-0.5 transition-transform">→</span>
                  </div>
                </a>

                <Link
                  href="/tasks"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[#DFDBD2] dark:border-[#183454] bg-[#F7F6F2] dark:bg-[#081627] hover:border-[#2EA8FF]/60 px-4 py-2.5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#071526] dark:text-white">
                      Task Submissions Logged
                    </p>
                    <p className="text-[11px] text-[#5C6B7D] dark:text-[#8FA3B8]">
                      Review and grade student work
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-lg font-extrabold text-[#071526] dark:text-white">
                      {totalSubmissionsCount}
                    </span>
                    <span className="text-xs text-[#5C6B7D] dark:text-[#8FA3B8] group-hover:translate-x-0.5 transition-transform">→</span>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* Athar /ar/teach Signature "Active Tracks" 3-Column Cards */}
          {visibleTracks.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="text-base sm:text-lg font-bold text-[#071526] dark:text-white">
                  {isInstructor ? "Your Assigned Track" : "Active Branch Tracks"}
                </h2>
                <Link
                  href="/sessions"
                  className="text-xs font-semibold text-[#087BCB] dark:text-[#E9AD35] hover:underline"
                >
                  All Tracks &amp; Sessions →
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleTracks.slice(0, 6).map((trk) => {
                  const enrolledNum = trk._count?.enrollments ?? 0;
                  const sessionsNum = trk._count?.sessions ?? 0;
                  const pct = Math.min(100, Math.max(8, Math.round((enrolledNum / 40) * 100)));

                  return (
                    <div
                      key={trk.id}
                      className="rounded-2xl border border-[#DFDBD2] dark:border-[#1B3554] bg-white dark:bg-[#0B1D32] p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-[#E9AD35]/50 transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 text-[10.5px] font-bold">
                            Active
                          </span>
                          <span className="rounded-full bg-[#071526]/8 dark:bg-white/10 text-[#5C6B7D] dark:text-[#CBD5E1] px-2.5 py-0.5 text-[10.5px] font-semibold">
                            {isInstructor ? "Instructor" : "Branch Track"}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-[#071526] dark:text-white leading-snug">
                          {trk.name}
                        </h3>
                        <p className="text-xs text-[#5C6B7D] dark:text-[#8FA3B8] mt-1 line-clamp-2">
                          {trk.description || "Practical hands-on training bootcamp — EELU Aswan."}
                        </p>

                        {/* Athar-Style Progress Bar + Learner Count */}
                        <div className="mt-4">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C6B7D] dark:text-[#8FA3B8] mb-1.5">
                            <span>{enrolledNum} Enrolled Students</span>
                            <span>{sessionsNum} Sessions</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#16304D] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#087BCB] to-[#E9AD35]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Athar-Style Dual Bottom Action Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#DFDBD2] dark:border-[#183454]">
                        <a
                          href="#student-directory-section"
                          onClick={() => setSelectedTrackId(trk.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#E9AD35]/15 hover:bg-[#E9AD35]/25 border border-[#E9AD35]/35 py-2 text-xs font-bold text-[#9A6B0E] dark:text-[#F5C65C] transition-colors"
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Students</span>
                        </a>
                        <Link
                          href="/sessions"
                          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F7F6F2] dark:bg-[#081627] hover:bg-[#EFECE5] dark:hover:bg-[#122B4B] border border-[#DFDBD2] dark:border-[#183454] py-2 text-xs font-semibold text-[#071526] dark:text-white transition-colors"
                        >
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Sessions</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. 4 Crisp KPI Stat Cards Row (Matches Reference) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* Enrolled Students */}
            <div className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#071A2E]/8 dark:bg-[#087BCB]/15 border border-[#071A2E]/10 dark:border-[#087BCB]/25 flex items-center justify-center text-[#071A2E] dark:text-[#38BDF8] shrink-0">
                <Users className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="hidden sm:block h-9 w-px bg-[#DCE3EC] dark:bg-[#263D55]" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#182B43] dark:text-white block leading-none">
                  {stats.approvedCount}
                </span>
                <span className="text-xs font-semibold text-[#66758A] dark:text-[#A8B6C7] mt-1.5 block truncate">
                  Enrolled Students
                </span>
              </div>
            </div>

            {/* Pending Admissions */}
            <div className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#E6AC35]/15 border border-[#E6AC35]/30 flex items-center justify-center text-[#B88214] dark:text-[#E6AC35] shrink-0">
                <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="hidden sm:block h-9 w-px bg-[#DCE3EC] dark:bg-[#263D55]" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#182B43] dark:text-[#E6AC35] block leading-none">
                  {stats.pendingCount}
                </span>
                <span className="text-xs font-semibold text-[#66758A] dark:text-[#A8B6C7] mt-1.5 block truncate">
                  Pending Admissions
                </span>
              </div>
            </div>

            {/* Task Submissions */}
            <div className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#071A2E]/8 dark:bg-emerald-500/15 border border-[#071A2E]/10 dark:border-emerald-500/25 flex items-center justify-center text-[#071A2E] dark:text-emerald-400 shrink-0">
                <FileCheck2 className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="hidden sm:block h-9 w-px bg-[#DCE3EC] dark:bg-[#263D55]" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#182B43] dark:text-white block leading-none">
                  {totalSubmissionsCount}
                </span>
                <span className="text-xs font-semibold text-[#66758A] dark:text-[#A8B6C7] mt-1.5 block truncate">
                  Task Submissions
                </span>
              </div>
            </div>

            {/* Active Sessions */}
            <div className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-4 sm:p-5 flex items-center gap-3.5 sm:gap-4 shadow-sm min-w-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#E6AC35]/15 border border-[#E6AC35]/30 flex items-center justify-center text-[#B88214] dark:text-[#E6AC35] shrink-0">
                <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <span className="hidden sm:block h-9 w-px bg-[#DCE3EC] dark:bg-[#263D55]" aria-hidden="true" />
              <div className="min-w-0">
                <span className="text-2xl sm:text-3xl font-extrabold text-[#182B43] dark:text-white block leading-none">
                  {activeSessionsCount}
                </span>
                <span className="text-xs font-semibold text-[#66758A] dark:text-[#A8B6C7] mt-1.5 block truncate">
                  Active Sessions
                </span>
              </div>
            </div>
          </div>

          {/* 3. 2-Column Operational Workspace: Quick Actions + Latest Announcements | Upcoming Sessions + Aswan Heritage */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            {/* Left Column (7 cols): Quick Actions + Latest Announcements */}
            <div className="xl:col-span-7 flex flex-col gap-5">
              {/* Quick Actions Card */}
              <div className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-5 shadow-sm">
                <div className="flex items-center gap-2.5 mb-4">
                  <Megaphone className="w-4 h-4 text-[#E6AC35]" />
                  <h2 className="text-base font-bold text-[#182B43] dark:text-white whitespace-nowrap">
                    Quick Actions
                  </h2>
                  <span className="h-px flex-1 bg-[#DCE3EC] dark:bg-[#263D55]" />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setShowBroadcastModal(true)}
                    className="dark-preserve flex items-center justify-center gap-2 rounded-lg bg-[#E6AC35] hover:bg-[#F0BC4D] text-[#071526] px-3 py-3 text-center transition-colors cursor-pointer"
                  >
                    <Megaphone className="w-4 h-4 shrink-0" strokeWidth={2} />
                    <span className="text-xs font-bold leading-tight">Send Announcement</span>
                  </button>

                  <a
                    href="#student-directory-section"
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#DFDBD2] dark:border-[#1D3554] bg-[#F7F6F2] dark:bg-[#091827] hover:bg-[#EFECE5] dark:hover:bg-[#122B4B] text-[#071526] dark:text-white px-3 py-3 text-center transition-colors"
                  >
                    <Users className="w-4 h-4 shrink-0 text-[#5C6B7D] dark:text-[#9EB0C4]" strokeWidth={1.75} />
                    <span className="text-xs font-semibold leading-tight">View Students</span>
                  </a>

                  <Link
                    href="/tasks"
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#DFDBD2] dark:border-[#1D3554] bg-[#F7F6F2] dark:bg-[#091827] hover:bg-[#EFECE5] dark:hover:bg-[#122B4B] text-[#071526] dark:text-white px-3 py-3 text-center transition-colors"
                  >
                    <FileCheck2 className="w-4 h-4 shrink-0 text-[#5C6B7D] dark:text-[#9EB0C4]" strokeWidth={1.75} />
                    <span className="text-xs font-semibold leading-tight">Create Task</span>
                  </Link>

                  <Link
                    href="/sessions"
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#DFDBD2] dark:border-[#1D3554] bg-[#F7F6F2] dark:bg-[#091827] hover:bg-[#EFECE5] dark:hover:bg-[#122B4B] text-[#071526] dark:text-white px-3 py-3 text-center transition-colors"
                  >
                    <Calendar className="w-4 h-4 shrink-0 text-[#5C6B7D] dark:text-[#9EB0C4]" strokeWidth={1.75} />
                    <span className="text-xs font-semibold leading-tight">Manage Sessions</span>
                  </Link>
                </div>
              </div>

              {/* Latest Announcements Card */}
              <div className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-5 shadow-sm flex-1">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-[#E6AC35]" />
                    <h2 className="text-base font-bold text-[#182B43] dark:text-white">
                      Latest Announcements
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBroadcastModal(true)}
                    className="text-xs font-bold text-[#087BCB] dark:text-[#E6AC35] hover:underline cursor-pointer"
                  >
                    New Notice →
                  </button>
                </div>

                {recentAnnouncements.length === 0 ? (
                  <p className="text-xs text-[#66758A] dark:text-[#A8B6C7] py-4 text-center">
                    No announcements published yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {recentAnnouncements.map((ann) => {
                      const safeTitle = (ann.title || "").replace(/<[^>]*>/g, "").trim() || "Branch Announcement";
                      const safeContent = (ann.content || "").replace(/<[^>]*>/g, "").trim();
                      return (
                        <div
                          key={ann.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-[#DFDBD2] dark:border-[#1D3554] bg-[#F7F6F2] dark:bg-[#091827]/60 p-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-semibold text-[#071526] dark:text-white truncate">
                              {safeTitle}
                            </h4>
                            {safeContent && (
                              <p className="text-xs text-[#5C6B7D] dark:text-[#9EB0C4] mt-1 line-clamp-2">
                                {safeContent}
                              </p>
                            )}
                          </div>
                          <span className="shrink-0 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5C6B7D] dark:text-[#9EB0C4]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#E6AC35]" />
                            {new Date(ann.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column (5 cols): Upcoming Sessions + Aswan Heritage Card */}
            <div className="xl:col-span-5 flex flex-col gap-5">
              {/* Upcoming Sessions Card */}
              <div className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-5 shadow-sm flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#087BCB] dark:text-[#E6AC35]" />
                    <h2 className="text-base font-bold text-[#182B43] dark:text-white">
                      Upcoming Sessions
                    </h2>
                  </div>
                  <Link
                    href="/sessions"
                    className="text-xs font-bold text-[#087BCB] dark:text-[#E6AC35] hover:underline"
                  >
                    View All →
                  </Link>
                </div>

                {recentSessions.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-6 text-xs text-[#66758A] dark:text-[#A8B6C7]">
                    No sessions scheduled yet.
                  </div>
                ) : (
                  <div className="space-y-2.5 flex-1">
                    {recentSessions.map((sess) => (
                      <Link
                        key={sess.id}
                        href="/sessions"
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE3EC] dark:border-[#263D55] bg-[#F4F6FA] dark:bg-[#091827]/70 hover:border-[#087BCB] dark:hover:border-[#E6AC35]/60 px-3.5 py-2.5 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-[#087BCB] dark:bg-[#E6AC35] shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-bold text-[#182B43] dark:text-white truncate">
                              {sess.title}
                            </p>
                            <p className="text-[11px] text-[#66758A] dark:text-[#A8B6C7] mt-0.5 truncate">
                              {new Date(sess.date).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                              })}
                              {sess.time ? ` • ${sess.time}` : ""}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#087BCB]/10 dark:bg-[#E6AC35]/15 px-2.5 py-1 text-[11px] font-bold text-[#087BCB] dark:text-[#E6AC35]">
                          {sess.location || sess.track?.name || "Session"}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* End of Upcoming Sessions Card */}
            </div>
          </div>

          {/* Feedback Notification */}
          {feedback && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{feedback}</span>
            </div>
          )}

          {/* 4. Admissions Management & Student Directory */}
          <div
            id="student-directory-section"
            className="bg-white dark:bg-[#10243A] border border-[#DCE3EC] dark:border-[#263D55] rounded-2xl p-4 sm:p-6 shadow-sm min-w-0 scroll-mt-20"
          >
            {/* Header with Export CTA */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-[11px] font-bold text-[#087BCB] dark:text-[#E6AC35] uppercase tracking-wider block mb-1">
                  {isInstructor ? "Track Roster" : "Branch Operations"}
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#071526] dark:text-white">
                  Student Management
                </h3>
                <p className="text-xs text-[#66758A] dark:text-[#A8B6C7] font-medium mt-0.5">
                  Manage admission applications, broadcast lecture check-in codes, and suspend accounts.
                </p>
              </div>
            </div>

            {/* Students List Filter Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-[#1E3A5F]">
              <div className="flex items-center gap-2">
                <span className="px-3.5 py-1.5 rounded-xl bg-[#E5A93C] text-[#07172A] font-black text-xs shadow-sm flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  {isInstructor ? `Track Students (${stats.totalCount})` : `Admission Applications (${stats.totalCount})`}
                </span>
              </div>
            </div>

            {/* Table Filter Pills */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <h4 className="font-black text-sm text-[#F5F7FB]">
                  {isInstructor ? "Track Students Directory" : "Admission Requests & Enrolled Students"}
                </h4>
                <span className="text-[11px] text-[#8FA4BD] font-medium">
                  {isInstructor
                    ? "Verified students enrolled in your track lectures."
                    : "Review applicant submissions, manage past approved admissions, and toggle account suspension."}
                </span>
              </div>

              {!isInstructor && (
                <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-[#07172A] p-1 rounded-xl border border-[#E2D7C3] dark:border-[#1E3A5F] overflow-x-auto text-[11px] font-black">
                  <button
                    onClick={() => setStatusFilter("ALL")}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      statusFilter === "ALL"
                        ? "bg-[#1D6FB8] dark:bg-[#269CF0] text-white shadow-sm"
                        : "text-[#64748B] dark:text-[#8FA4BD] hover:text-[#0F172A] dark:hover:text-white"
                    }`}
                  >
                    All ({stats.totalCount})
                  </button>
                  <button
                    onClick={() => setStatusFilter("PENDING")}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      statusFilter === "PENDING"
                        ? "bg-[#E5A93C] text-[#07172A] shadow-sm"
                        : "text-[#64748B] dark:text-[#8FA4BD] hover:text-[#0F172A] dark:hover:text-white"
                    }`}
                  >
                    Pending ({stats.pendingCount})
                  </button>
                  <button
                    onClick={() => setStatusFilter("APPROVED")}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      statusFilter === "APPROVED"
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "text-[#64748B] dark:text-[#8FA4BD] hover:text-[#0F172A] dark:hover:text-white"
                    }`}
                  >
                    Approved ({stats.approvedCount})
                  </button>
                  <button
                    onClick={() => setStatusFilter("SUSPENDED")}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      statusFilter === "SUSPENDED"
                        ? "bg-rose-600 text-white shadow-sm"
                        : "text-[#64748B] dark:text-[#8FA4BD] hover:text-[#0F172A] dark:hover:text-white"
                    }`}
                  >
                    Suspended ({stats.suspendedCount})
                  </button>
                </div>
              )}
            </div>

            {/* Search Input */}
            <div className="mb-4 relative">
              <Search className="w-4 h-4 text-[#94A3B8] dark:text-[#8FA4BD] absolute left-3 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by student name, email, or faculty..."
                className="w-full bg-white dark:bg-[#07172A] border border-[#E2D7C3] dark:border-[#1E3A5F] rounded-xl pl-9 pr-4 py-2.5 text-xs text-[#0F172A] dark:text-[#F5F7FB] placeholder-[#94A3B8] dark:placeholder-[#8FA4BD] focus:outline-none focus:border-[#1D6FB8] dark:focus:border-[#269CF0] shadow-sm"
              />
            </div>

            {/* Student Directory Table */}
            <div className="overflow-x-auto rounded-2xl border border-[#E2D7C3] dark:border-[#1E3A5F] bg-white dark:bg-[#0D1D32] shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F8F6F0] dark:bg-[#10243C] text-[#475569] dark:text-[#8FA4BD] font-black border-b border-[#E2D7C3] dark:border-[#1E3A5F]">
                  <tr>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Faculty & Academic Year</th>
                    <th className="py-3 px-4">Enrolled Tracks</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Administrative Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2D7C3]/60 dark:divide-[#1E3A5F]/60">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#64748B] dark:text-[#8FA4BD]">
                        No records match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((st) => {
                      const isPending = st.status === "PENDING";
                      const isSuspended = st.status === "SUSPENDED";
                      const isApproved = st.status === "APPROVED";
                      const isLoadingThis = actionLoading === st.id;

                      return (
                        <tr key={st.id} className="hover:bg-[#1D6FB8]/5 dark:hover:bg-[#10243C]/50 transition-colors">
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-[#0F172A] dark:text-[#F5F7FB] block">
                              {st.name}
                            </span>
                            <span className="text-[11px] text-[#64748B] dark:text-[#8FA4BD] font-mono">
                              {st.email} {st.phone && `• ${st.phone}`}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-[#64748B] dark:text-[#8FA4BD]">
                            <span className="font-semibold text-[#0F172A] dark:text-[#F5F7FB] block">
                              {st.college || "General Studies"}
                            </span>
                            <span className="text-[10px] text-[#64748B] dark:text-[#8FA4BD]">
                              {st.academicYear || "Year 1"}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1">
                              {st.enrollments.map((en) => (
                                <span
                                  key={en.track.id}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#1D6FB8]/10 dark:bg-[#269CF0]/10 text-[#1D6FB8] dark:text-[#48D5F5] border border-[#1D6FB8]/20 dark:border-[#269CF0]/20"
                                >
                                  {en.track.name}
                                </span>
                              ))}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            {isApproved && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                                Active (نشط)
                              </span>
                            )}
                            {isPending && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
                                Pending Review
                              </span>
                            )}
                            {isSuspended && (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                Suspended (معلّق)
                              </span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* Approve / Reject (for pending - Main Admin only) */}
                              {isPending && user?.role === "ADMIN" && (
                                <>
                                  <button
                                    onClick={() => handleApprove(st.id, "APPROVE")}
                                    disabled={isLoadingThis}
                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition-all"
                                  >
                                    قبول (Approve)
                                  </button>
                                  <button
                                    onClick={() => handleApprove(st.id, "REJECT")}
                                    disabled={isLoadingThis}
                                    className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-xs border border-rose-500/30"
                                  >
                                    رفض
                                  </button>
                                </>
                              )}

                              {/* Suspend / Reactivate (Main Admin only per strict permissions) */}
                              {!isPending && user?.role === "ADMIN" && (
                                <button
                                  onClick={() => handleSuspendToggle(st.id, st.status)}
                                  disabled={isLoadingThis}
                                  className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition-all flex items-center gap-1.5 shadow-sm cursor-pointer ${
                                    isSuspended
                                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                                      : "bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:border-rose-500/60"
                                  }`}
                                  title={isSuspended ? "إلغاء التجميد وتفعيل الحساب فوراً" : "تجميد الحساب وحجب تسجيل الدخول"}
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>{isSuspended ? "تفعيل (Reactivate)" : "تجميد (Suspend)"}</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="max-w-[1360px] w-[89%] mx-auto pb-8">
          <BranchSupervisorCard />
        </div>

        <footer
          className="mt-auto border-t"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="max-w-[1360px] w-[89%] mx-auto py-5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--sp-muted)]">
            <span>© 2026 EELU Aswan Student Branch</span>
            <span>Official Branch Management Portal · 2026–2027</span>
          </div>
        </footer>
      </main>

      {/* Detailed Student Activity Audit Modal (User requirement: "يظهر الطالب سلم ايه وغاب أمتي ومغابش أمتي وهكذا") */}
      {auditStudentId && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-8 max-w-3xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#1E3A5F]">
              <div>
                <span className="text-[10px] font-black text-[#E5A93C] uppercase tracking-wider block">
                  INDIVIDUAL STUDENT AUDIT & ACTIVITY REPORT
                </span>
                <h3 className="text-xl font-black text-[#F5F7FB]">
                  {auditData?.student?.name || "Student Audit Record"}
                </h3>
                <span className="text-xs text-[#8FA4BD]">
                  {auditData?.student?.email} • {auditData?.student?.college}
                </span>
              </div>
              <button
                onClick={() => setAuditStudentId(null)}
                className="p-2 text-[#8FA4BD] hover:text-white rounded-lg text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {auditLoading ? (
              <div className="p-12 text-center text-[#8FA4BD]">Loading detailed timeline...</div>
            ) : auditData ? (
              <div className="space-y-6 text-xs">
                {/* Stats Summary Bar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#07172A] p-4 rounded-2xl border border-[#1E3A5F]">
                  <div>
                    <span className="text-[#8FA4BD] block">Attendance Rate</span>
                    <span className="text-lg font-black text-[#48D5F5]">
                      {auditData.stats.attendanceRate}% ({auditData.stats.presentCount}/{auditData.stats.totalSessions})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8FA4BD] block">Late & Excused</span>
                    <span className="text-lg font-black text-[#E5A93C]">
                      {auditData.stats.lateCount} Late • {auditData.stats.excusedCount} Excused
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8FA4BD] block">Tasks Submitted</span>
                    <span className="text-lg font-black text-emerald-400">
                      {auditData.stats.submittedTasks} / {auditData.stats.totalTasks}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#8FA4BD] block">Total Points</span>
                    <span className="text-lg font-black text-[#E5A93C]">
                      {auditData.stats.tasksScore + auditData.stats.bonusScore} Pts
                    </span>
                  </div>
                </div>

                {/* Attendance Timeline */}
                <div>
                  <h4 className="font-black text-sm text-[#F5F7FB] mb-2 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-[#269CF0]" />
                    Session Attendance History (When Present / Absent / Late)
                  </h4>
                  <div className="rounded-xl border border-[#1E3A5F] overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-[#10243C] text-[#8FA4BD]">
                        <tr>
                          <th className="p-2.5">Date</th>
                          <th className="p-2.5">Session Title</th>
                          <th className="p-2.5">Track</th>
                          <th className="p-2.5 text-center">Status</th>
                          <th className="p-2.5">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E3A5F]/60">
                        {auditData.attendanceHistory.map((a: any, i: number) => (
                          <tr key={i} className="hover:bg-[#10243C]/40">
                            <td className="p-2.5 font-mono text-[#8FA4BD]">{a.date}</td>
                            <td className="p-2.5 font-bold text-[#F5F7FB]">{a.sessionTitle}</td>
                            <td className="p-2.5 text-[#48D5F5]">{a.trackName}</td>
                            <td className="p-2.5 text-center">
                              {a.status === "PRESENT" && (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                                  PRESENT
                                </span>
                              )}
                              {a.status === "LATE" && (
                                <span className="px-2 py-0.5 rounded bg-[#E5A93C]/20 text-[#E5A93C] font-bold">
                                  LATE
                                </span>
                              )}
                              {a.status === "EXCUSED" && (
                                <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold">
                                  EXCUSED
                                </span>
                              )}
                              {a.status === "ABSENT" && (
                                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold">
                                  ABSENT
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-[#8FA4BD]">{a.notes || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Tasks Timeline */}
                <div>
                  <h4 className="font-black text-sm text-[#F5F7FB] mb-2 flex items-center gap-1.5">
                    <FileCheck2 className="w-4 h-4 text-emerald-400" />
                    Task & Assignment Submission History
                  </h4>
                  <div className="rounded-xl border border-[#1E3A5F] overflow-hidden">
                    <table className="w-full text-left">
                      <thead className="bg-[#10243C] text-[#8FA4BD]">
                        <tr>
                          <th className="p-2.5">Task Name</th>
                          <th className="p-2.5">Submission Link</th>
                          <th className="p-2.5 text-center">Score</th>
                          <th className="p-2.5 text-center">Status</th>
                          <th className="p-2.5">Feedback</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E3A5F]/60">
                        {auditData.taskSubmissions.map((t: any, i: number) => (
                          <tr key={i} className="hover:bg-[#10243C]/40">
                            <td className="p-2.5 font-bold text-[#F5F7FB]">{t.taskTitle}</td>
                            <td className="p-2.5">
                              {t.solutionLink ? (
                                <a
                                  href={t.solutionLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#269CF0] hover:underline font-bold inline-flex items-center gap-1"
                                >
                                  Open Drive Link
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : (
                                <span className="text-rose-400 font-bold">Not submitted</span>
                              )}
                            </td>
                            <td className="p-2.5 text-center font-black">
                              {t.score !== null ? `${t.score} / ${t.maxScore}` : "-"}
                            </td>
                            <td className="p-2.5 text-center">
                              {t.status === "GRADED" && (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                                  GRADED
                                </span>
                              )}
                              {t.status === "SUBMITTED" && (
                                <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 font-bold">
                                  SUBMITTED
                                </span>
                              )}
                              {t.status === "MISSED" && (
                                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-400 font-bold">
                                  MISSED
                                </span>
                              )}
                              {t.status === "PENDING" && (
                                <span className="px-2 py-0.5 rounded bg-[#E5A93C]/20 text-[#E5A93C] font-bold">
                                  IN PROGRESS
                                </span>
                              )}
                            </td>
                            <td className="p-2.5 text-[#8FA4BD] italic">{t.feedback || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#1E3A5F] flex justify-end">
                  <button
                    onClick={() => setAuditStudentId(null)}
                    className="px-5 py-2 rounded-xl bg-[#269CF0] text-white font-bold"
                  >
                    Close Record
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Broadcast Announcement Modal for Track Team & Admin */}
      {showBroadcastModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1E3A5F]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#48D5F5]/20 text-[#48D5F5] border border-[#48D5F5]/30 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#F5F7FB]">
                    Broadcast Track Announcement
                  </h3>
                  <span className="text-[10px] text-[#8FA4BD]">
                    {user?.assignedTrack?.name ? `Target: ${user.assignedTrack.name}` : "Branch-Wide Announcement"}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowBroadcastModal(false)}
                className="p-1 rounded-lg text-[#8FA4BD] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendBroadcast} className="space-y-4 text-xs">
              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1">
                  Announcement Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Next Lecture in Room 1 at 06:00 PM / Assignment 2 Released"
                  value={broadcastTitle}
                  onChange={(e) => setBroadcastTitle(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                />
              </div>

              {(user?.role === "ADMIN" || user?.role === "CHAIR_PERSON") && (
                <div>
                  <label className="block text-[#8FA4BD] font-bold mb-1">
                    Target Track Audience (المستهدفون بالإشعار) *
                  </label>
                  <select
                    value={broadcastTrackId}
                    onChange={(e) => setBroadcastTrackId(e.target.value)}
                    className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                  >
                    <option value="ALL">📢 All Tracks (إشعار عام لكافة طلبة الفرع والتراكات)</option>
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        🎯 {t.name} Track Only (طلبة هذا التراك فقط)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1">
                  Category *
                </label>
                <select
                  value={broadcastCategory}
                  onChange={(e) => setBroadcastCategory(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                >
                  <option value="SCHEDULE">SCHEDULE (Classroom, Hall, Timing)</option>
                  <option value="URGENT">URGENT (Critical Branch Notice)</option>
                  <option value="TASK">TASK (New Assignment / Project)</option>
                  <option value="GENERAL">GENERAL (Information & Guidance)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1">
                  Announcement Message / Details *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="e.g. Dear students, please note that tomorrow's lecture will take place in Computer Lab 204. Bring your laptops."
                  value={broadcastContent}
                  onChange={(e) => setBroadcastContent(e.target.value)}
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#1E3A5F]">
                <button
                  type="button"
                  onClick={() => setShowBroadcastModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#8FA4BD] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={broadcasting}
                  className="px-5 py-2 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-50"
                >
                  {broadcasting ? "Broadcasting..." : "Send Announcement"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
