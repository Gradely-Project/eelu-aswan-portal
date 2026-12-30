"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import BranchSupervisorCard from "@/components/BranchSupervisorCard";
import { fetchAnnouncementsCached } from "@/lib/clientCache";
import {
  GraduationCap,
  BookOpen,
  Clock,
  Play,
  FileText,
  FileCode,
  Video,
  FolderOpen,
  Download,
  ChevronRight,
  ScanLine,
  X,
  CheckCircle2,
  AlertCircle,
  Lock,
  ExternalLink,
  Star,
  Calendar,
  MapPin,
  Send,
  Megaphone,
} from "lucide-react";

interface StudentPortalProps {
  user: any;
  selectedTrackId?: string;
}

interface ParsedMaterial {
  id: string;
  title: string;
  url: string;
  kind: "pdf" | "code" | "video" | "link";
  typeLabel: string;
  sessionTitle: string;
  dateLabel: string;
}

function parseSessionMaterials(session: any): ParsedMaterial[] {
  if (!session?.materials) return [];
  const raw = String(session.materials).trim();
  if (!raw) return [];

  const dateLabel = session.date
    ? new Date(session.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : "";

  const classify = (
    title: string,
    url: string,
    explicitType?: string
  ): { kind: "pdf" | "code" | "video" | "link"; typeLabel: string } => {
    const t = (explicitType || "").toLowerCase();
    const u = (url || "").toLowerCase();
    const name = (title || "").toLowerCase();
    if (t === "video" || u.includes("youtu") || u.includes("vimeo") || name.includes("video") || name.includes("recording")) {
      return { kind: "video", typeLabel: "VIDEO" };
    }
    if (t === "code" || t === "dataset" || u.includes("github") || u.endsWith(".zip") || u.endsWith(".html") || name.includes("code") || name.includes("starter") || name.includes("notebook")) {
      return { kind: "code", typeLabel: u.includes("github") ? "CODE" : "FILES" };
    }
    if (t === "slides" || u.endsWith(".pdf") || u.endsWith(".pptx") || name.includes("slide") || name.includes("pdf") || name.includes("lecture")) {
      return { kind: "pdf", typeLabel: "PDF" };
    }
    return { kind: "link", typeLabel: "LINK" };
  };

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((m) => m && typeof m.url === "string" && m.url.trim())
        .map((m, idx) => {
          const title = (m.title || `${session.title} — Material ${idx + 1}`).trim();
          const { kind, typeLabel } = classify(title, m.url, m.type);
          return {
            id: `${session.id}-mat-${idx}`,
            title,
            url: m.url.trim(),
            kind,
            typeLabel,
            sessionTitle: session.title || "Lecture",
            dateLabel,
          };
        });
    }
  } catch {
    // Plain URL fallback
  }

  if (raw.startsWith("http://") || raw.startsWith("https://")) {
    const { kind, typeLabel } = classify(session.title || "Lecture material", raw);
    return [
      {
        id: `${session.id}-mat-0`,
        title: `${session.title || "Lecture"} — Materials`,
        url: raw,
        kind,
        typeLabel,
        sessionTitle: session.title || "Lecture",
        dateLabel,
      },
    ];
  }

  return [];
}

function formatDateChip(isoDate: string) {
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return { mon: "TBA", day: "--" };
  return {
    mon: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
    day: String(d.getDate()).padStart(2, "0"),
  };
}

function pad2(n: number) {
  return String(Math.max(1, n)).padStart(2, "0");
}

function LessonCodeArt() {
  return (
    <div
      className="relative flex items-center justify-center overflow-hidden min-h-[176px] sm:min-h-full select-none"
      style={{
        backgroundColor: "#16345b",
        backgroundImage:
          "radial-gradient(circle at 75% 18%, rgba(56, 152, 255, 0.28), transparent 56%)",
      }}
      aria-hidden="true"
    >
      {/* Subtle architectural grid lines matching reference */}
      <div
        className="absolute -inset-6 opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(rgba(122, 179, 255, 0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(122, 179, 255, 0.25) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
          transform: "rotate(-9deg)",
        }}
      />
      <svg
        viewBox="0 0 220 170"
        fill="none"
        className="relative z-10 w-[76%] max-w-[196px] h-auto drop-shadow-[0_12px_24px_rgba(4,12,24,0.45)]"
      >
        <g transform="rotate(-7 110 85)">
          <rect
            x="44"
            y="24"
            width="136"
            height="104"
            rx="12"
            fill="#1e4d8c"
            fillOpacity="0.45"
            stroke="#5ea3f8"
            strokeOpacity="0.55"
            strokeWidth="2"
          />
          <rect
            x="28"
            y="34"
            width="138"
            height="104"
            rx="12"
            fill="#11315c"
            stroke="#6bb1ff"
            strokeWidth="2.5"
          />
          <line
            x1="28"
            y1="57"
            x2="166"
            y2="57"
            stroke="#6bb1ff"
            strokeWidth="2"
          />
          <circle cx="43" cy="45.5" r="3" fill="#ffbe3b" />
          <circle cx="54" cy="45.5" r="3" fill="#6bb1ff" />
          <circle cx="65" cy="45.5" r="3" fill="#6bb1ff" />
          <path
            d="M78 79 62 93l16 14M116 79l16 14-16 14M104 75l-14 36"
            stroke="#eef6ff"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <path
          d="m148 106 32 14-13 5-5 13-14-32Z"
          fill="#ffbe3b"
          stroke="#061321"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export default function StudentPortalView({
  user,
  selectedTrackId = "ALL",
}: StudentPortalProps) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [studentStats, setStudentStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Lecture Detail Modal
  const [activeLecture, setActiveLecture] = useState<any | null>(null);

  // Check-In Modal (6-digit token)
  const [checkInModalOpen, setCheckInModalOpen] = useState(false);
  const [checkInSessionId, setCheckInSessionId] = useState<string>("");
  const [checkInCode, setCheckInCode] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInMsg, setCheckInMsg] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  // Task Submission Modal
  const [activeTask, setActiveTask] = useState<any | null>(null);
  const [solutionLink, setSolutionLink] = useState("");
  const [taskSubmitting, setTaskSubmitting] = useState(false);
  const [taskFeedback, setTaskFeedback] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  // Session Evaluation Modal (Preserved 100%)
  const [evalSession, setEvalSession] = useState<any | null>(null);
  const [selectedInstructor, setSelectedInstructor] = useState<{
    name: string;
    role: string;
  } | null>(null);
  const [clarityRating, setClarityRating] = useState(5);
  const [materialRating, setMaterialRating] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [savingEval, setSavingEval] = useState(false);
  const [evalSuccess, setEvalSuccess] = useState<string | null>(null);
  const [existingEvaluations, setExistingEvaluations] = useState<
    Record<string, any>
  >({});

  const fetchStudentData = async () => {
    try {
      const enrolledTracks = user?.enrollments || [];
      const [sessRes, statsRes, annRes, ...taskResults] = await Promise.all([
        fetch("/api/sessions", { cache: "no-store" })
          .then((r) => r.json())
          .catch(() => ({ sessions: [] })),
        user?.id
          ? fetch(`/api/reports/student/${user.id}`, { cache: "no-store" })
              .then((r) => r.json())
              .catch(() => ({}))
          : Promise.resolve({}),
        fetchAnnouncementsCached().catch(() => []),
        ...enrolledTracks.map((en: any) =>
          fetch(`/api/tasks?trackId=${en.trackId || en.track?.id}`, {
            cache: "no-store",
          })
            .then((r) => r.json())
            .catch(() => ({ tasks: [] }))
        ),
      ]);

      if (sessRes?.sessions) setSessions(sessRes.sessions);
      if (statsRes?.stats) setStudentStats(statsRes.stats);
      if (Array.isArray(annRes)) {
        setAnnouncements(annRes);
      }

      const allTasks = taskResults.flatMap((res: any) => res?.tasks || []);
      setTasks(allTasks);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchStudentData();
  }, [user]);

  useEffect(() => {
    if (!evalSession) {
      setExistingEvaluations({});
      setSelectedInstructor(null);
      return;
    }
    fetch(`/api/sessions/evaluate?sessionId=${evalSession.id}&studentOnly=true`)
      .then((r) => r.json())
      .then((d) => {
        if (d.evaluations && Array.isArray(d.evaluations)) {
          const map: Record<string, any> = {};
          d.evaluations.forEach((ev: any) => {
            if (ev.instructorName) map[ev.instructorName] = ev;
          });
          setExistingEvaluations(map);
          const instList = evalSession.track?.instructors || [];
          if (instList.length > 0) {
            const firstInst = instList[0];
            const roleTitle =
              firstInst.trackTeamRole === "HEAD"
                ? "Lead Instructor (Head)"
                : firstInst.trackTeamRole === "VICE_HEAD"
                ? "Vice Lead"
                : "Core Instructor";
            setSelectedInstructor({ name: firstInst.name, role: roleTitle });
            if (map[firstInst.name]) {
              setClarityRating(map[firstInst.name].clarityRating || 5);
              setMaterialRating(map[firstInst.name].materialRating || 5);
              setOverallRating(map[firstInst.name].overallRating || 5);
              setFeedbackText(map[firstInst.name].feedbackText || "");
            }
          }
        }
      })
      .catch(() => {});
  }, [evalSession]);

  const enrolledTracks = user?.enrollments || [];

  const filteredSessions = useMemo(() => {
    if (!selectedTrackId || selectedTrackId === "ALL") return sessions;
    return sessions.filter((s) => s.trackId === selectedTrackId);
  }, [sessions, selectedTrackId]);

  const filteredTasks = useMemo(() => {
    if (!selectedTrackId || selectedTrackId === "ALL") return tasks;
    return tasks.filter((t) => t.trackId === selectedTrackId);
  }, [tasks, selectedTrackId]);

  // Active Track Name
  const activeTrackName = useMemo(() => {
    if (selectedTrackId && selectedTrackId !== "ALL") {
      const match = enrolledTracks.find(
        (en: any) => (en.trackId || en.track?.id) === selectedTrackId
      );
      if (match?.track?.name) return match.track.name;
    }
    return enrolledTracks[0]?.track?.name || "EELU Aswan Track";
  }, [enrolledTracks, selectedTrackId]);

  // Chronological sessions for numbering (oldest -> newest)
  const sortedSessionsAsc = useMemo(() => {
    return [...filteredSessions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }, [filteredSessions]);

  // Featured "Continue learning" session: latest session or next upcoming
  const featuredSessionInfo = useMemo(() => {
    if (sortedSessionsAsc.length === 0) return null;
    const now = Date.now();
    // Prefer the most recent session that already occurred or is today; otherwise the nearest upcoming
    let idx = sortedSessionsAsc.length - 1;
    for (let i = sortedSessionsAsc.length - 1; i >= 0; i--) {
      const t = new Date(sortedSessionsAsc[i].date).getTime();
      if (t <= now + 24 * 60 * 60 * 1000) {
        idx = i;
        break;
      }
    }
    const session = sortedSessionsAsc[idx];
    return {
      session,
      number: idx + 1,
      total: sortedSessionsAsc.length,
      materials: parseSessionMaterials(session),
    };
  }, [sortedSessionsAsc]);

  // Recent materials extracted from real sessions (newest first)
  const recentMaterials = useMemo(() => {
    const desc = [...filteredSessions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const all: ParsedMaterial[] = [];
    for (const s of desc) {
      all.push(...parseSessionMaterials(s));
      if (all.length >= 5) break;
    }
    return all.slice(0, 5);
  }, [filteredSessions]);

  // Upcoming items: real tasks + real sessions combined
  const upcomingItems = useMemo(() => {
    const now = Date.now();
    type UpcomingEntry = {
      id: string;
      kind: "task" | "session";
      title: string;
      subtitle: string;
      date: string;
      timestamp: number;
      raw: any;
    };

    const entries: UpcomingEntry[] = [];

    for (const t of filteredTasks) {
      const ts = new Date(t.deadline).getTime();
      const timeStr = !isNaN(ts)
        ? new Date(t.deadline).toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
          })
        : "";
      const statusSuffix = t.mySubmission
        ? t.mySubmission.score !== null && t.mySubmission.score !== undefined
          ? `Graded (${t.mySubmission.score}/${t.maxScore})`
          : "Submitted"
        : timeStr || "Due";
      entries.push({
        id: `task-${t.id}`,
        kind: "task",
        title: t.title,
        subtitle: `Assignment · ${statusSuffix}`,
        date: t.deadline,
        timestamp: isNaN(ts) ? 0 : ts,
        raw: t,
      });
    }

    for (const s of filteredSessions) {
      const ts = new Date(s.date).getTime();
      const parts = ["Lecture"];
      if (s.time) parts.push(s.time);
      if (s.location) parts.push(s.location);
      entries.push({
        id: `session-${s.id}`,
        kind: "session",
        title: s.title,
        subtitle: parts.join(" · "),
        date: s.date,
        timestamp: isNaN(ts) ? 0 : ts,
        raw: s,
      });
    }

    const future = entries
      .filter((e) => e.timestamp >= now - 12 * 60 * 60 * 1000)
      .sort((a, b) => a.timestamp - b.timestamp);

    if (future.length >= 3) return future.slice(0, 4);

    // Fill with most recent items so the schedule card is never empty if all dates passed
    const past = entries
      .filter((e) => e.timestamp < now - 12 * 60 * 60 * 1000)
      .sort((a, b) => b.timestamp - a.timestamp);

    return [...future, ...past].slice(0, 4);
  }, [filteredTasks, filteredSessions]);

  // Progress bar numbers
  const totalSessionsCount =
    studentStats?.totalSessions ?? filteredSessions.length;
  const presentSessionsCount = studentStats?.presentCount ?? 0;
  const attendancePct =
    studentStats?.attendanceRate ??
    (totalSessionsCount > 0
      ? Math.round((presentSessionsCount / totalSessionsCount) * 100)
      : 0);
  const submittedTasksCount =
    studentStats?.submittedTasks ??
    filteredTasks.filter((t) => !!t.mySubmission).length;
  const totalTasksCount = studentStats?.totalTasks ?? filteredTasks.length;

  const firstName =
    (user?.name || "Student").trim().split(/\s+/)[0] || "Student";

  const openCheckInModal = () => {
    setCheckInMsg(null);
    setCheckInCode("");
    const latest =
      filteredSessions[0]?.id || sessions[0]?.id || "";
    setCheckInSessionId(latest);
    setCheckInModalOpen(true);
  };

  const handleQuickCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInCode.trim()) return;

    const targetId = checkInSessionId || filteredSessions[0]?.id || sessions[0]?.id;
    if (!targetId) {
      setCheckInMsg({
        text: "No active lecture found for your enrolled tracks.",
        isError: true,
      });
      return;
    }

    setCheckingIn(true);
    setCheckInMsg(null);

    try {
      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY",
          sessionId: targetId,
          code: checkInCode.trim(),
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setCheckInMsg({
          text: data.message || "Attendance recorded successfully.",
          isError: false,
        });
        setCheckInCode("");
        await fetchStudentData();
      } else {
        setCheckInMsg({
          text: data.error || "Invalid or expired check-in code.",
          isError: true,
        });
      }
    } catch {
      setCheckInMsg({
        text: "Connection error. Please try again.",
        isError: true,
      });
    } finally {
      setCheckingIn(false);
    }
  };

  const openTaskModal = (task: any) => {
    setActiveTask(task);
    setSolutionLink(task?.mySubmission?.solutionLink || "");
    setTaskFeedback(null);
  };

  const handleSubmitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !solutionLink.trim()) return;
    setTaskSubmitting(true);
    setTaskFeedback(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: activeTask.id,
          solutionLink: solutionLink.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setTaskFeedback({
          text: "Assignment link submitted successfully.",
          isError: false,
        });
        await fetchStudentData();
        setTimeout(() => {
          setActiveTask(null);
          setTaskFeedback(null);
        }, 1200);
      } else {
        setTaskFeedback({
          text: data.error || "Failed to submit assignment.",
          isError: true,
        });
      }
    } catch {
      setTaskFeedback({
        text: "Network error. Please try again.",
        isError: true,
      });
    } finally {
      setTaskSubmitting(false);
    }
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalSession) return;

    setSavingEval(true);
    try {
      const res = await fetch("/api/sessions/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: evalSession.id,
          instructorName: selectedInstructor?.name,
          instructorRole: selectedInstructor?.role,
          clarityRating,
          materialRating,
          overallRating,
          feedbackText,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const instName = selectedInstructor?.name || "";
        setExistingEvaluations((prev) => ({
          ...prev,
          [instName]: {
            clarityRating,
            materialRating,
            overallRating,
            feedbackText,
          },
        }));
        setEvalSuccess(
          `Evaluation saved for ${instName}. You can rate another instructor or close this dialog.`
        );
        setTimeout(() => setEvalSuccess(null), 3500);
      } else {
        alert(data.error || "Failed to submit evaluation.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSavingEval(false);
    }
  };

  return (
    <div
      className="w-full min-h-[calc(100vh-84px)] flex flex-col"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      {/* 1. Full-Bleed Aswan Nile Panorama Hero Banner */}
      <section
        className="sp-hero dark-preserve w-full border-b"
        style={{ borderColor: "var(--sp-line)" }}
      >
        <div className="max-w-[1360px] w-[89%] mx-auto py-8 sm:py-11">
          <div className="sp-hero-eyebrow inline-flex items-center gap-2.5 text-[12.5px] sm:text-[13px] font-semibold uppercase tracking-[2.2px] text-[#ffc24b]">
            <GraduationCap className="w-[19px] h-[19px]" strokeWidth={1.9} />
            <span>Student Portal</span>
          </div>

          <h1 className="mt-2.5 text-[clamp(2rem,4vw,3.75rem)] font-bold leading-[1.06] tracking-[-0.028em] text-white">
            Welcome back,{" "}
            <span className="sp-hero-gold text-[#ffbc35]">{firstName}!</span>
          </h1>

          {/* Active Track Progress Bar */}
          <div className="mt-5 max-w-[430px]">
            <div className="flex items-baseline justify-between gap-4">
              <span className="sp-hero-white text-[15.5px] sm:text-[16.5px] font-semibold text-white truncate">
                {activeTrackName}
              </span>
              <span className="sp-hero-muted text-[13.5px] sm:text-[14px] text-[#d9e5f3] whitespace-nowrap">
                {presentSessionsCount} of {totalSessionsCount}{" "}
                {totalSessionsCount === 1 ? "session" : "sessions"} complete
              </span>
            </div>
            <div className="mt-2.5 h-[7px] w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#ffbe38] transition-[width] duration-500 ease-out"
                style={{ width: `${Math.min(100, Math.max(0, attendancePct))}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Main 2-Column Workspace Grid */}
      <div className="flex-1 max-w-[1360px] w-[89%] mx-auto pt-8 pb-12">
        {/* Prominent Schedule & Branch Announcements Strip */}
        {(() => {
          const enrolledIds = new Set(
            (user?.enrollments || []).map((en: any) => en.trackId || en.track?.id)
          );
          const visibleAnns = announcements
            .filter((a: any) => {
              if (!a.trackId) return true;
              if (selectedTrackId && selectedTrackId !== "ALL") {
                return a.trackId === selectedTrackId;
              }
              return enrolledIds.has(a.trackId);
            })
            .slice(0, 3);
          if (visibleAnns.length === 0) return null;
          return (
            <section
              className="mb-8 rounded-[17px] border p-4 sm:p-5"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <div className="flex items-center justify-between gap-3 mb-3.5">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-[10px] bg-[#ffbe38]/15 border border-[#ffbe38]/30 flex items-center justify-center text-[#ffbe38] shrink-0">
                    <Megaphone className="w-4 h-4" />
                  </span>
                  <div>
                    <h2 className="text-[16px] sm:text-[17px] font-bold text-[var(--sp-ink)] leading-tight">
                      Schedule &amp; Branch Announcements
                    </h2>
                    <p className="text-[12px] text-[var(--sp-muted)]">
                      Latest hall bookings, schedule changes, and track updates
                    </p>
                  </div>
                </div>
                <Link
                  href="/announcements"
                  className="text-[13.5px] font-semibold text-[var(--sp-gold)] hover:underline whitespace-nowrap"
                >
                  View all →
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {visibleAnns.map((ann: any) => {
                  const isSchedule = ann.category === "SCHEDULE";
                  const isUrgent = ann.category === "URGENT";
                  return (
                    <Link
                      key={ann.id}
                      href="/announcements"
                      className="group rounded-[13px] border p-3.5 transition-colors hover:border-[#ffbe38]/50 flex flex-col gap-1.5"
                      style={{
                        backgroundColor: "var(--sp-panel-2)",
                        borderColor: isUrgent
                          ? "rgba(239,68,68,0.35)"
                          : isSchedule
                          ? "rgba(255,190,56,0.32)"
                          : "var(--sp-line)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            isUrgent
                              ? "bg-red-500/15 text-red-400 border-red-500/30"
                              : isSchedule
                              ? "bg-[#ffbe38]/15 text-[#ffbe38] border-[#ffbe38]/35"
                              : "bg-sky-500/15 text-sky-400 border-sky-500/30"
                          }`}
                        >
                          {ann.category || "GENERAL"}
                        </span>
                        <span className="text-[11px] text-[var(--sp-muted)]">
                          {new Date(ann.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                      <h3 className="text-[14px] font-bold text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors line-clamp-1">
                        {ann.title}
                      </h3>
                      <p className="text-[12.5px] text-[var(--sp-muted)] line-clamp-2 leading-relaxed">
                        {ann.content}
                      </p>
                      {ann.track?.name && (
                        <span className="mt-auto pt-1 text-[11px] font-medium text-[var(--sp-gold)]">
                          {ann.track.name}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })()}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.72fr)_minmax(330px,1fr)] gap-8 items-start">
          {/* LEFT COLUMN: Continue Learning + Recent Materials */}
          <div className="min-w-0">
            {/* Section: Continue learning */}
            <div className="flex items-baseline justify-between gap-3 mb-4">
              <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[var(--sp-ink)]">
                Continue learning
              </h2>
              <Link
                href="/sessions"
                className="text-[14.5px] sm:text-[15px] font-medium text-[var(--sp-gold)] hover:underline whitespace-nowrap"
              >
                View track
              </Link>
            </div>

            {loading ? (
              <div
                className="rounded-[17px] border h-[212px] animate-pulse"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              />
            ) : featuredSessionInfo ? (
              <article
                className="rounded-[17px] border overflow-hidden grid grid-cols-1 sm:grid-cols-[34%_1fr] min-h-[212px]"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <LessonCodeArt />

                <div className="p-6 sm:p-7 flex flex-col justify-center min-w-0">
                  <span className="text-[12.5px] font-bold uppercase tracking-[1.4px] text-[#3b82f6] dark:text-[#86baff]">
                    Session {pad2(featuredSessionInfo.number)} /{" "}
                    {pad2(featuredSessionInfo.total)}
                  </span>

                  <h3 className="mt-1.5 text-[21px] sm:text-[25px] font-bold tracking-[-0.02em] leading-snug text-[var(--sp-ink)]">
                    {featuredSessionInfo.session.title}
                  </h3>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px] sm:text-[14px] text-[var(--sp-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen className="w-[15px] h-[15px]" />
                      {featuredSessionInfo.materials.length > 0
                        ? `${featuredSessionInfo.materials.length} ${
                            featuredSessionInfo.materials.length === 1
                              ? "material"
                              : "materials"
                          }`
                        : "Lecture notes"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-[15px] h-[15px]" />
                      {featuredSessionInfo.session.time ||
                        new Date(
                          featuredSessionInfo.session.date
                        ).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                    </span>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveLecture(featuredSessionInfo.session)}
                      className="inline-flex items-center justify-center gap-2.5 rounded-[12px] bg-[#ffbd38] hover:bg-[#ffca5c] text-[#07162a] font-semibold text-[14.5px] sm:text-[15px] px-5 py-2.5 sm:py-3 transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Open lecture</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEvalSession(featuredSessionInfo.session)}
                      className="inline-flex items-center gap-1.5 rounded-[12px] border px-4 py-2.5 sm:py-3 text-[13.5px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] transition-colors cursor-pointer"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <Star className="w-4 h-4 text-[var(--sp-gold)]" />
                      <span>Rate lecture</span>
                    </button>
                  </div>
                </div>
              </article>
            ) : (
              <div
                className="rounded-[17px] border p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <div>
                  <p className="text-[16px] font-semibold text-[var(--sp-ink)]">
                    No lectures published yet
                  </p>
                  <p className="text-[14px] text-[var(--sp-muted)] mt-1">
                    Your track sessions and lecture materials will appear here once scheduled.
                  </p>
                </div>
                <Link
                  href="/sessions"
                  className="inline-flex items-center justify-center rounded-[12px] bg-[#ffbd38] hover:bg-[#ffca5c] text-[#07162a] font-semibold text-sm px-5 py-2.5 shrink-0"
                >
                  Open My Learning
                </Link>
              </div>
            )}

            {/* Section: Recent materials */}
            <div className="flex items-baseline justify-between gap-3 mt-8 mb-4">
              <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[var(--sp-ink)]">
                Recent materials
              </h2>
              <Link
                href="/sessions"
                className="text-[14.5px] sm:text-[15px] font-medium text-[var(--sp-gold)] hover:underline whitespace-nowrap"
              >
                View all
              </Link>
            </div>

            <div
              className="rounded-[17px] border px-5 sm:px-6"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              {loading ? (
                <div className="py-6 space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-12 rounded-xl animate-pulse"
                      style={{ backgroundColor: "var(--sp-chip)" }}
                    />
                  ))}
                </div>
              ) : recentMaterials.length === 0 ? (
                <div className="py-9 text-center">
                  <p className="text-[15px] font-medium text-[var(--sp-ink)]">
                    No lecture materials uploaded yet
                  </p>
                  <p className="text-[13.5px] text-[var(--sp-muted)] mt-1">
                    Slides, code notebooks, and reference files from your sessions will appear here.
                  </p>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                  {recentMaterials.map((mat) => {
                    const chipStyles =
                      mat.kind === "pdf"
                        ? "bg-[#ef4444]/15 text-[#ef4444] dark:text-[#f87171]"
                        : mat.kind === "code"
                        ? "bg-[#ffbe3b]/15 text-[#b47400] dark:text-[#ffbe3b]"
                        : mat.kind === "video"
                        ? "bg-[#0ea5e9]/15 text-[#0284c7] dark:text-[#38bdf8]"
                        : "bg-[#14b8a6]/15 text-[#0f766e] dark:text-[#2dd4bf]";

                    const MatIcon =
                      mat.kind === "pdf"
                        ? FileText
                        : mat.kind === "code"
                        ? FileCode
                        : mat.kind === "video"
                        ? Video
                        : FolderOpen;

                    return (
                      <a
                        key={mat.id}
                        href={mat.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group py-4 flex items-center gap-4 transition-colors"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <span
                          className={`w-[44px] h-[46px] rounded-[11px] flex items-center justify-center shrink-0 ${chipStyles}`}
                        >
                          <MatIcon className="w-[20px] h-[20px]" strokeWidth={1.8} />
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] sm:text-[15.5px] font-semibold text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors truncate">
                            {mat.title}
                          </p>
                          <p className="text-[13px] sm:text-[13.5px] text-[var(--sp-muted)] mt-0.5 truncate">
                            {mat.typeLabel} · {mat.sessionTitle}
                            {mat.dateLabel ? ` · ${mat.dateLabel}` : ""}
                          </p>
                        </div>

                        <Download
                          className="w-[18px] h-[18px] text-[var(--sp-muted)] group-hover:text-[var(--sp-ink)] transition-colors shrink-0"
                          strokeWidth={1.8}
                        />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Upcoming + Lecture Check-In + Track Progress */}
          <aside className="min-w-0">
            {/* Section: Upcoming */}
            <div className="flex items-baseline justify-between gap-3 mb-4">
              <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[var(--sp-ink)]">
                Upcoming
              </h2>
              <Link
                href="/sessions"
                className="text-[14.5px] sm:text-[15px] font-medium text-[var(--sp-gold)] hover:underline whitespace-nowrap"
              >
                View schedule
              </Link>
            </div>

            <div
              className="rounded-[17px] border px-5 sm:px-6"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              {loading ? (
                <div className="py-6 space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-14 rounded-xl animate-pulse"
                      style={{ backgroundColor: "var(--sp-chip)" }}
                    />
                  ))}
                </div>
              ) : upcomingItems.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-[15px] font-medium text-[var(--sp-ink)]">
                    You&apos;re all caught up
                  </p>
                  <p className="text-[13.5px] text-[var(--sp-muted)] mt-1">
                    Upcoming deadlines and lectures will show here automatically.
                  </p>
                </div>
              ) : (
                <div className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                  {upcomingItems.map((item, idx) => {
                    const chip = formatDateChip(item.date);
                    const isFirst = idx === 0;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          if (item.kind === "task") {
                            openTaskModal(item.raw);
                          } else {
                            setActiveLecture(item.raw);
                          }
                        }}
                        className="w-full py-4 flex items-center gap-4 text-left group cursor-pointer"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <div
                          className="w-[54px] h-[60px] rounded-[12px] flex flex-col items-center justify-center shrink-0"
                          style={
                            isFirst
                              ? {
                                  backgroundColor: "rgba(255, 188, 56, 0.14)",
                                  color: "var(--sp-gold)",
                                }
                              : {
                                  backgroundColor: "var(--sp-chip)",
                                  color: "var(--sp-ink)",
                                }
                          }
                        >
                          <span className="text-[10.5px] font-bold tracking-[0.06em] uppercase leading-none">
                            {chip.mon}
                          </span>
                          <span className="text-[22px] font-bold leading-none mt-1">
                            {chip.day}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-[15px] sm:text-[15.5px] font-semibold text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors leading-snug line-clamp-2">
                            {item.title}
                          </p>
                          <p className="text-[13px] sm:text-[13.5px] text-[var(--sp-muted)] mt-1 truncate">
                            {item.subtitle}
                          </p>
                        </div>

                        <ChevronRight className="w-[17px] h-[17px] text-[var(--sp-muted)] group-hover:text-[var(--sp-ink)] transition-colors shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Lecture Check-In Action Button (Matches Reference) */}
            <button
              type="button"
              onClick={openCheckInModal}
              className="mt-4 w-full py-3.5 px-5 rounded-[12px] border font-semibold text-[15px] flex items-center justify-center gap-2.5 transition-colors cursor-pointer hover:bg-[#ffbd38]/10"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "rgba(255, 189, 56, 0.42)",
                color: "var(--sp-gold)",
              }}
            >
              <ScanLine className="w-[19px] h-[19px]" strokeWidth={1.85} />
              <span>Lecture check-in</span>
            </button>

            {/* Section: Track progress */}
            <h2 className="mt-8 mb-4 text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[var(--sp-ink)]">
              Track progress
            </h2>

            <div
              className="rounded-[17px] border px-5 sm:px-6 divide-y"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <Link
                href="/attendance"
                className="py-4 flex items-center justify-between gap-3 group"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <div className="min-w-0">
                  <p className="text-[15.5px] font-semibold text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors">
                    Attendance
                  </p>
                  <p className="text-[13.5px] text-[var(--sp-muted)] mt-0.5">
                    {presentSessionsCount} of {totalSessionsCount} sessions attended ({attendancePct}%)
                  </p>
                </div>
                <ChevronRight className="w-[17px] h-[17px] text-[var(--sp-muted)] shrink-0" />
              </Link>

              <Link
                href="/tasks"
                className="py-4 flex items-center justify-between gap-3 group"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <div className="min-w-0">
                  <p className="text-[15.5px] font-semibold text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors">
                    Assignments
                  </p>
                  <p className="text-[13.5px] text-[var(--sp-muted)] mt-0.5">
                    {submittedTasksCount} of {totalTasksCount} assignments submitted
                  </p>
                </div>
                <ChevronRight className="w-[17px] h-[17px] text-[var(--sp-muted)] shrink-0" />
              </Link>

              <Link
                href="/leaderboard"
                className="py-4 flex items-center justify-between gap-3 group"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <div className="min-w-0">
                  <p className="text-[15.5px] font-semibold text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors">
                    Leaderboard
                  </p>
                  <p className="text-[13.5px] text-[var(--sp-muted)] mt-0.5">
                    View your track standing &amp; points
                  </p>
                </div>
                <ChevronRight className="w-[17px] h-[17px] text-[var(--sp-muted)] shrink-0" />
              </Link>

              <Link
                href="/certificates"
                className="py-4 flex items-center justify-between gap-3 group"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <div className="min-w-0">
                  <p className="text-[15.5px] font-semibold text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors">
                    Certificates &amp; Transcript
                  </p>
                  <p className="text-[13.5px] text-[var(--sp-muted)] mt-0.5">
                    View accredited certificates &amp; academic record
                  </p>
                </div>
                <ChevronRight className="w-[17px] h-[17px] text-[var(--sp-muted)] shrink-0" />
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* 3. Branch Supervisor Card + Minimal Institutional Footer */}
      <div className="max-w-[1360px] w-[89%] mx-auto pb-8">
        <BranchSupervisorCard />
      </div>

      <footer
        className="mt-auto border-t"
        style={{ borderColor: "var(--sp-line)" }}
      >
        <div className="max-w-[1360px] w-[89%] mx-auto py-5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--sp-muted)]">
          <span>© 2026 EELU Aswan Student Branch</span>
          <span>Official Student Portal · 2026–2027</span>
        </div>
      </footer>

      {/* MODAL 1: Lecture Check-In (6-Digit Code — Wired to /api/attendance/check-in) */}
      {checkInModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCheckInModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-xl font-bold text-[var(--sp-ink)]">
                  Lecture check-in
                </h3>
                <p className="text-sm text-[var(--sp-muted)] mt-1">
                  Enter the 6-digit attendance code shown by your instructor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckInModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleQuickCheckIn} className="space-y-4">
              {filteredSessions.length > 1 && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--sp-muted)] mb-1.5">
                    Select Lecture
                  </label>
                  <select
                    value={checkInSessionId}
                    onChange={(e) => setCheckInSessionId(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#ffbe3b]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    {filteredSessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({new Date(s.date).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[var(--sp-muted)] mb-1.5">
                  6-Digit Check-In Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  autoFocus
                  placeholder="000000"
                  value={checkInCode}
                  onChange={(e) => setCheckInCode(e.target.value)}
                  className="w-full rounded-xl border px-4 py-3 text-center font-mono text-2xl font-bold tracking-[0.35em] focus:outline-none focus:border-[#ffbe3b]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              {checkInMsg && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                    checkInMsg.isError
                      ? "bg-rose-500/10 border-rose-500/30 text-rose-500 dark:text-rose-400"
                      : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {checkInMsg.isError ? (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{checkInMsg.text}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCheckInModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border text-sm font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={checkingIn || checkInCode.trim().length < 6}
                  className="px-5 py-2.5 rounded-xl bg-[#ffbd38] hover:bg-[#ffca5c] disabled:opacity-50 text-[#07162a] font-semibold text-sm cursor-pointer transition-colors"
                >
                  {checkingIn ? "Verifying..." : "Confirm check-in"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Lecture Details & Materials */}
      {activeLecture && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveLecture(null);
          }}
        >
          <div
            className="w-full max-w-lg rounded-[18px] border p-6 shadow-2xl max-h-[88vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-start justify-between gap-3 pb-4 border-b" style={{ borderColor: "var(--sp-line)" }}>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sp-gold)]">
                  {activeLecture.track?.name || activeTrackName}
                </span>
                <h3 className="text-xl font-bold text-[var(--sp-ink)] mt-1">
                  {activeLecture.title}
                </h3>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--sp-muted)] mt-2">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(activeLecture.date).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  {activeLecture.time && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {activeLecture.time}
                    </span>
                  )}
                  {activeLecture.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {activeLecture.location}
                    </span>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveLecture(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeLecture.description && (
              <p className="mt-4 text-sm text-[var(--sp-muted)] leading-relaxed">
                {activeLecture.description}
              </p>
            )}

            <div className="mt-5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--sp-muted)] mb-2.5">
                Lecture Materials
              </h4>
              {(() => {
                const mats = parseSessionMaterials(activeLecture);
                if (mats.length === 0) {
                  return (
                    <p className="text-sm text-[var(--sp-muted)] py-3">
                      No downloadable files attached to this session yet.
                    </p>
                  );
                }
                return (
                  <div className="space-y-2">
                    {mats.map((m) => (
                      <a
                        key={m.id}
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-3 p-3 rounded-xl border hover:border-[#ffbe3b] transition-colors"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--sp-ink)] truncate">
                            {m.title}
                          </p>
                          <p className="text-xs text-[var(--sp-muted)]">{m.typeLabel}</p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-[var(--sp-gold)] shrink-0" />
                      </a>
                    ))}
                  </div>
                );
              })()}
            </div>

            <div className="mt-6 pt-4 border-t flex flex-wrap items-center justify-between gap-2.5" style={{ borderColor: "var(--sp-line)" }}>
              <button
                type="button"
                onClick={() => {
                  const s = activeLecture;
                  setActiveLecture(null);
                  setEvalSession(s);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-xs font-semibold text-[var(--sp-ink)] hover:border-[#ffbe3b] cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <Star className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                <span>Rate lecture &amp; instructor</span>
              </button>

              <Link
                href="/sessions"
                onClick={() => setActiveLecture(null)}
                className="px-4 py-2 rounded-xl bg-[#ffbd38] hover:bg-[#ffca5c] text-[#07162a] font-semibold text-xs"
              >
                Open in My Learning
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Assignment Quick Submission (Wired to POST /api/submissions) */}
      {activeTask && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTask(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-start justify-between gap-3 pb-3 mb-4 border-b" style={{ borderColor: "var(--sp-line)" }}>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--sp-gold)]">
                  Assignment · Max {activeTask.maxScore} pts
                </span>
                <h3 className="text-lg font-bold text-[var(--sp-ink)] mt-0.5">
                  {activeTask.title}
                </h3>
                <p className="text-xs text-[var(--sp-muted)] mt-1">
                  Deadline:{" "}
                  {new Date(activeTask.deadline).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTask(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeTask.description && (
              <p className="text-sm text-[var(--sp-muted)] mb-4 leading-relaxed">
                {activeTask.description}
              </p>
            )}

            {activeTask.mySubmission?.score !== null &&
              activeTask.mySubmission?.score !== undefined && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
                  Graded: {activeTask.mySubmission.score} / {activeTask.maxScore}
                  {activeTask.mySubmission.feedback
                    ? ` — ${activeTask.mySubmission.feedback}`
                    : ""}
                </div>
              )}

            {(() => {
              const isLocked =
                activeTask.isSubmissionLocked ??
                (!activeTask.hasException &&
                  (activeTask.isClosed ||
                    new Date(activeTask.deadline).getTime() < Date.now()));

              if (isLocked) {
                return (
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Submissions are closed for this assignment.</span>
                  </div>
                );
              }

              return (
                <form onSubmit={handleSubmitTask} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--sp-muted)] mb-1.5">
                      Solution Link (Google Drive / GitHub)
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://drive.google.com/..."
                      value={solutionLink}
                      onChange={(e) => setSolutionLink(e.target.value)}
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#ffbe3b]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>

                  {taskFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                        taskFeedback.isError
                          ? "bg-rose-500/10 border-rose-500/30 text-rose-500 dark:text-rose-400"
                          : "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                      }`}
                    >
                      {taskFeedback.isError ? (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      )}
                      <span>{taskFeedback.text}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2">
                    <Link
                      href="/tasks"
                      className="text-xs font-semibold text-[var(--sp-gold)] hover:underline"
                    >
                      View all assignments
                    </Link>
                    <button
                      type="submit"
                      disabled={taskSubmitting || !solutionLink.trim()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#ffbd38] hover:bg-[#ffca5c] disabled:opacity-50 text-[#07162a] font-semibold text-sm cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {taskSubmitting
                          ? "Submitting..."
                          : activeTask.mySubmission
                          ? "Update link"
                          : "Submit"}
                      </span>
                    </button>
                  </div>
                </form>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL 4: Session & Instructor Evaluation (Preserved Intact) */}
      {evalSession && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEvalSession(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-lg font-bold text-[var(--sp-ink)] flex items-center gap-2">
                  <Star className="w-4 h-4 text-[var(--sp-gold)] fill-current" />
                  Rate Lecture &amp; Instructor
                </h3>
                <p className="text-xs font-medium text-[var(--sp-muted)] mt-0.5">
                  {evalSession.title} ({evalSession.track?.name || activeTrackName})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEvalSession(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {evalSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold text-center">
                {evalSuccess}
              </div>
            ) : (
              <form onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1.5">
                    Select Instructor *
                  </label>
                  {evalSession.track?.instructors &&
                  evalSession.track.instructors.length > 0 ? (
                    <div className="space-y-1.5">
                      {evalSession.track.instructors.map((inst: any) => {
                        const isChosen = selectedInstructor?.name === inst.name;
                        const roleTitle =
                          inst.trackTeamRole === "HEAD"
                            ? "Lead Instructor (Head)"
                            : inst.trackTeamRole === "VICE_HEAD"
                            ? "Vice Lead"
                            : "Core Instructor";
                        const prevEval = existingEvaluations[inst.name];
                        return (
                          <div
                            key={inst.id}
                            onClick={() => {
                              setSelectedInstructor({
                                name: inst.name,
                                role: roleTitle,
                              });
                              if (prevEval) {
                                setClarityRating(prevEval.clarityRating || 5);
                                setMaterialRating(prevEval.materialRating || 5);
                                setOverallRating(prevEval.overallRating || 5);
                                setFeedbackText(prevEval.feedbackText || "");
                              } else {
                                setClarityRating(5);
                                setMaterialRating(5);
                                setOverallRating(5);
                                setFeedbackText("");
                              }
                            }}
                            className="p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-colors"
                            style={{
                              backgroundColor: isChosen
                                ? "var(--sp-chip)"
                                : "var(--sp-bg)",
                              borderColor: isChosen
                                ? "var(--sp-gold)"
                                : "var(--sp-line)",
                            }}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-[var(--sp-ink)]">
                                {inst.name}
                              </span>
                              {prevEval && (
                                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  Rated ({prevEval.overallRating}/5)
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-semibold text-[var(--sp-gold)] uppercase">
                              {roleTitle}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={
                        selectedInstructor?.name ||
                        "Assigned Track Instruction Team"
                      }
                      disabled
                      className="w-full rounded-xl border px-3 py-2 text-xs"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  )}
                </div>

                {[
                  {
                    label: "Explanation Quality & Clarity",
                    val: clarityRating,
                    set: setClarityRating,
                  },
                  {
                    label: "Lecture Materials & Resources",
                    val: materialRating,
                    set: setMaterialRating,
                  },
                  {
                    label: "Overall Lecture Experience",
                    val: overallRating,
                    set: setOverallRating,
                  },
                ].map((metric) => (
                  <div key={metric.label}>
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1.5">
                      {metric.label}
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          type="button"
                          key={star}
                          onClick={() => metric.set(star)}
                          className="px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer"
                          style={
                            metric.val >= star
                              ? {
                                  backgroundColor: "#ffbd38",
                                  color: "#07162a",
                                  borderColor: "#ffbd38",
                                }
                              : {
                                  backgroundColor: "var(--sp-bg)",
                                  color: "var(--sp-muted)",
                                  borderColor: "var(--sp-line)",
                                }
                          }
                        >
                          {star} ★
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1.5">
                    Feedback &amp; Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Share any suggestions or questions for the instructors..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe3b] resize-none"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-end gap-2.5"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  <button
                    type="button"
                    onClick={() => setEvalSession(null)}
                    className="px-4 py-2 rounded-xl text-xs font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingEval}
                    className="px-5 py-2 rounded-xl bg-[#ffbd38] hover:bg-[#ffca5c] text-[#07162a] font-semibold text-xs cursor-pointer"
                  >
                    {savingEval ? "Saving..." : "Save Rating"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
