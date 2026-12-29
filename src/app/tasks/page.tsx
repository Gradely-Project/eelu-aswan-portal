"use client";

import { useEffect, useMemo, useState } from "react";
import TopNav from "@/components/TopNav";
import {
  fetchMeCached,
  fetchTracksSummaryCached,
  fetchWithRetry,
  getCachedUserSync,
} from "@/lib/clientCache";
import PortalBanner from "@/components/PortalBanner";
import Link from "next/link";
import {
  FileCheck2,
  Clock,
  ExternalLink,
  Plus,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  Trash2,
  ArrowRight,
  FolderOpen,
  ShieldCheck,
  Layers,
  Search,
  ArrowUpDown,
  X,
  Send,
  Edit2,
  CalendarClock,
  Award,
  MessageSquare,
} from "lucide-react";

interface TaskItem {
  id: string;
  trackId: string;
  title: string;
  description: string;
  maxScore: number;
  deadline: string;
  isClosed: boolean;
  materialsLink: string | null;
  createdById?: string | null;
  createdByName?: string | null;
  createdByRole?: string | null;
  exceptions?: string | null;
  track?: {
    id: string;
    name: string;
  };
  isPastDeadline: boolean;
  isSubmissionLocked: boolean;
  hasException?: boolean;
  _count: {
    submissions: number;
  };
  mySubmission?: {
    id: string;
    solutionLink: string;
    score: number | null;
    feedback: string | null;
    submittedAt: string;
  } | null;
}

interface Track {
  id: string;
  name: string;
}

interface UserData {
  id: string;
  name: string;
  role: string;
  assignedTrackId?: string | null;
  enrollments?: Array<{ trackId: string; track: { id: string; name: string } }>;
}

type StudentTaskStatus = "TO_SUBMIT" | "SUBMITTED" | "GRADED" | "MISSED";
type StudentFilter = "ALL" | StudentTaskStatus;
type StaffFilter = "ALL" | "OPEN" | "CLOSED";

const toLocalInputDateTime = (isoOrDate: string | Date) => {
  if (!isoOrDate) return "";
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

const localInputToISO = (val: string) => {
  if (!val) return "";
  const d = new Date(val);
  return isNaN(d.getTime()) ? val : d.toISOString();
};

const getStudentTaskStatus = (task: TaskItem): StudentTaskStatus => {
  const sub = task.mySubmission;
  if (sub && sub.score !== null && sub.score !== undefined) return "GRADED";
  if (sub) return "SUBMITTED";
  if (task.isSubmissionLocked) return "MISSED";
  return "TO_SUBMIT";
};

const formatDueDate = (iso: string) => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return { date: iso, time: "" };
  return {
    date: d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    time: d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }),
  };
};

export default function TasksPage() {
  const [user, setUser] = useState<UserData | null>(() => getCachedUserSync());
  const [authReady, setAuthReady] = useState(false);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(() => {
    const cached = getCachedUserSync();
    return cached?.role === "INSTRUCTOR" && cached.assignedTrackId ? cached.assignedTrackId : "ALL";
  });
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters, Search & Sort
  const [studentFilter, setStudentFilter] = useState<StudentFilter>("ALL");
  const [staffFilter, setStaffFilter] = useState<StaffFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"ASC" | "DESC">("DESC");

  // Assignment Details & Student Submission Modal
  const [detailTask, setDetailTask] = useState<TaskItem | null>(null);
  const [solutionLink, setSolutionLink] = useState("");
  const [submittingSolution, setSubmittingSolution] = useState(false);
  const [submissionMsg, setSubmissionMsg] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  // Add Task Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [maxScore, setMaxScore] = useState(100);
  const [deadline, setDeadline] = useState("");
  const [materialsLink, setMaterialsLink] = useState("");
  const [targetTrackId, setTargetTrackId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extend Deadline Modal
  const [extendModalTask, setExtendModalTask] = useState<TaskItem | null>(null);
  const [newDeadline, setNewDeadline] = useState("");

  // Edit Task Modal
  const [editTask, setEditTask] = useState<TaskItem | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editMaxScore, setEditMaxScore] = useState(100);
  const [editDeadline, setEditDeadline] = useState("");
  const [editMaterialsLink, setEditMaterialsLink] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  // Student Exception Modal
  const [exceptionTask, setExceptionTask] = useState<TaskItem | null>(null);
  const [exceptionStudentId, setExceptionStudentId] = useState("");
  const [exceptionUntil, setExceptionUntil] = useState("");
  const [trackStudentsForException, setTrackStudentsForException] = useState<any[]>([]);
  const [loadingTrackStudents, setLoadingTrackStudents] = useState(false);
  const [savingException, setSavingException] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchMeCached(), fetchTracksSummaryCached()])
      .then(([meRes, list]) => {
        if (!active) return;
        const u = meRes.user;
        if (u) setUser(u);
        setTracks(list);
        if (u?.role === "INSTRUCTOR" && u.assignedTrackId) {
          setSelectedTrackId(u.assignedTrackId);
          setTargetTrackId(u.assignedTrackId);
        } else if (list.length > 0) {
          setTargetTrackId((prev) => prev || list[0].id);
        }
        setAuthReady(true);
      })
      .catch((e) => {
        console.error(e);
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchTasks = async (trkId: string) => {
    setLoading(true);
    try {
      const res = await fetchWithRetry(`/api/tasks?trackId=${encodeURIComponent(trkId)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      const list: TaskItem[] = data.tasks || [];
      setTasks(list);
      setDetailTask((prev) => (prev ? list.find((t) => t.id === prev.id) || null : null));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authReady) return;
    fetchTasks(selectedTrackId);
  }, [authReady, selectedTrackId]);

  const isStudent = user?.role === "STUDENT";
  const canEdit =
    user?.role === "ADMIN" ||
    user?.role === "CHAIR_PERSON" ||
    user?.role === "VICE_CHAIR" ||
    (user?.role === "INSTRUCTOR" &&
      (selectedTrackId === "ALL" || user?.assignedTrackId === selectedTrackId));

  // Real-time counts for dynamic filter tabs
  const studentCounts = useMemo(() => {
    const counts = { ALL: tasks.length, TO_SUBMIT: 0, SUBMITTED: 0, GRADED: 0, MISSED: 0 };
    for (const t of tasks) {
      const st = getStudentTaskStatus(t);
      counts[st] += 1;
    }
    return counts;
  }, [tasks]);

  const staffCounts = useMemo(() => {
    const counts = { ALL: tasks.length, OPEN: 0, CLOSED: 0 };
    for (const t of tasks) {
      if (t.isSubmissionLocked) counts.CLOSED += 1;
      else counts.OPEN += 1;
    }
    return counts;
  }, [tasks]);

  // Filtered + Searched + Sorted Tasks
  const visibleTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...tasks]
      .filter((t) => {
        if (isStudent) {
          if (studentFilter !== "ALL" && getStudentTaskStatus(t) !== studentFilter) return false;
        } else {
          if (staffFilter === "OPEN" && t.isSubmissionLocked) return false;
          if (staffFilter === "CLOSED" && !t.isSubmissionLocked) return false;
        }
        if (q) {
          const hitTitle = t.title.toLowerCase().includes(q);
          const hitDesc = (t.description || "").toLowerCase().includes(q);
          const hitTrack = (t.track?.name || "").toLowerCase().includes(q);
          if (!hitTitle && !hitDesc && !hitTrack) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.deadline).getTime() || 0;
        const tb = new Date(b.deadline).getTime() || 0;
        return sortOrder === "ASC" ? ta - tb : tb - ta;
      });
  }, [tasks, isStudent, studentFilter, staffFilter, searchQuery, sortOrder]);

  const openTaskDetails = (task: TaskItem) => {
    setDetailTask(task);
    setSolutionLink(task.mySubmission?.solutionLink || "");
    setSubmissionMsg(null);
  };

  const handleSubmitSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailTask || !solutionLink.trim()) return;
    setSubmittingSolution(true);
    setSubmissionMsg(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId: detailTask.id,
          solutionLink: solutionLink.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubmissionMsg({
          text: detailTask.mySubmission
            ? "Submission link updated successfully."
            : "Google Drive solution submitted successfully.",
          isError: false,
        });
        await fetchTasks(selectedTrackId);
      } else {
        setSubmissionMsg({
          text: data.error || "Failed to submit assignment.",
          isError: true,
        });
      }
    } catch {
      setSubmissionMsg({
        text: "Network error. Please try again.",
        isError: true,
      });
    } finally {
      setSubmittingSolution(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalTrackId = user?.assignedTrackId || targetTrackId;
    if (!finalTrackId) return;

    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: finalTrackId,
          title,
          description,
          maxScore,
          deadline: localInputToISO(deadline),
          materialsLink,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to create task.");
        setSubmitting(false);
        return;
      }

      setShowAddModal(false);
      setTitle("");
      setDescription("");
      setMaxScore(100);
      setDeadline("");
      setMaterialsLink("");
      await fetchTasks(selectedTrackId);
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTaskClosed = async (task: TaskItem) => {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isClosed: !task.isClosed }),
      });
      if (res.ok) await fetchTasks(selectedTrackId);
    } catch {
      alert("Network error.");
    }
  };

  const handleExtendDeadline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendModalTask || !newDeadline) return;

    try {
      const res = await fetch(`/api/tasks/${extendModalTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deadline: localInputToISO(newDeadline),
          isClosed: false,
        }),
      });

      if (res.ok) {
        setExtendModalTask(null);
        await fetchTasks(selectedTrackId);
      } else {
        alert("Failed to extend deadline.");
      }
    } catch {
      alert("Network error.");
    }
  };

  const handleDeleteTask = async (taskId: string, taskTitle: string) => {
    if (!confirm(`Are you sure you want to permanently delete task "${taskTitle}"?`)) return;
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      if (res.ok) {
        setTasks((prev) => prev.filter((t) => t.id !== taskId));
        if (detailTask?.id === taskId) setDetailTask(null);
      } else {
        alert("Failed to delete task.");
      }
    } catch {
      alert("Network error.");
    }
  };

  const handleOpenEdit = (t: TaskItem) => {
    setEditTask(t);
    setEditTitle(t.title);
    setEditDescription(t.description);
    setEditMaxScore(t.maxScore);
    try {
      setEditDeadline(toLocalInputDateTime(t.deadline));
    } catch {
      setEditDeadline("");
    }
    setEditMaterialsLink(t.materialsLink || "");
  };

  const handleSaveEditTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTask) return;
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/tasks/${editTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          description: editDescription,
          maxScore: editMaxScore,
          deadline: localInputToISO(editDeadline),
          materialsLink: editMaterialsLink,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await fetchTasks(selectedTrackId);
        setEditTask(null);
      } else {
        alert(data.error || "Failed to update task.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSavingEdit(false);
    }
  };

  const openExceptionModal = async (task: TaskItem) => {
    setExceptionTask(task);
    setExceptionStudentId("");
    const baseDate = new Date(task.deadline) > new Date() ? new Date(task.deadline) : new Date();
    const extDate = new Date(baseDate.getTime() + 3 * 24 * 60 * 60 * 1000);
    const offset = extDate.getTimezoneOffset() * 60000;
    setExceptionUntil(new Date(extDate.getTime() - offset).toISOString().slice(0, 16));

    setLoadingTrackStudents(true);
    try {
      const res = await fetch(`/api/admin/pending-students?trackId=${task.trackId}&status=APPROVED`);
      const data = await res.json();
      const stds = data.students || [];
      setTrackStudentsForException(stds);
      if (stds.length > 0) {
        setExceptionStudentId(stds[0].id);
      }
    } catch {
      setTrackStudentsForException([]);
    } finally {
      setLoadingTrackStudents(false);
    }
  };

  const handleSaveException = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exceptionTask || !exceptionStudentId) return;

    const student = trackStudentsForException.find((s) => s.id === exceptionStudentId);
    if (!student) return;

    setSavingException(true);
    try {
      let currentExceptions: any[] = [];
      try {
        currentExceptions = exceptionTask.exceptions ? JSON.parse(exceptionTask.exceptions) : [];
      } catch {}

      const newEx = {
        studentId: student.id,
        studentName: student.name,
        studentEmail: student.email,
        until: new Date(exceptionUntil).toISOString(),
      };

      const updated = currentExceptions
        .filter((ex: any) =>
          typeof ex === "string"
            ? ex.toLowerCase() !== student.email.toLowerCase() && ex !== student.id
            : ex?.studentId !== student.id
        )
        .concat(newEx);

      const res = await fetch(`/api/tasks/${exceptionTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exceptions: JSON.stringify(updated),
        }),
      });

      if (res.ok) {
        await fetchTasks(selectedTrackId);
        alert(`Deadline extended for student: ${student.name}`);
        setExceptionTask(null);
        setExceptionStudentId("");
      } else {
        alert("Failed to grant exception.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSavingException(false);
    }
  };

  const activeTrackLabel = useMemo(() => {
    if (selectedTrackId !== "ALL") {
      const found =
        tracks.find((t) => t.id === selectedTrackId)?.name ||
        user?.enrollments?.find((e) => e.track.id === selectedTrackId)?.track.name;
      if (found) return found;
    }
    if (isStudent && user?.enrollments?.length === 1) {
      return user.enrollments[0].track.name;
    }
    return "EELU ASWAN";
  }, [selectedTrackId, tracks, user, isStudent]);

  const renderStudentStatusPill = (status: StudentTaskStatus) => {
    if (status === "TO_SUBMIT") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-[#ffbe38]/40 bg-[#ffbe38]/14 text-[#946000] dark:text-[#ffbe38]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ffbe38]" />
          To Submit
        </span>
      );
    }
    if (status === "SUBMITTED") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-sky-400/40 bg-sky-500/14 text-sky-700 dark:text-sky-300">
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
          Submitted
        </span>
      );
    }
    if (status === "GRADED") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-emerald-400/40 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          Graded
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-rose-400/40 bg-rose-500/14 text-rose-700 dark:text-rose-300">
        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
        Missed
      </span>
    );
  };

  const renderStudentActionButton = (task: TaskItem, status: StudentTaskStatus) => {
    if (status === "TO_SUBMIT") {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openTaskDetails(task);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] px-4 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          style={{ color: "#07162a" }}
        >
          <span>Submit Link</span>
        </button>
      );
    }
    if (status === "SUBMITTED") {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openTaskDetails(task);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-sky-400/45 bg-sky-500/12 hover:bg-sky-500/22 text-sky-700 dark:text-sky-300 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>View Submission</span>
        </button>
      );
    }
    if (status === "GRADED") {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openTaskDetails(task);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-emerald-400/45 bg-emerald-500/12 hover:bg-emerald-500/22 text-emerald-700 dark:text-emerald-300 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>View Feedback</span>
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          openTaskDetails(task);
        }}
        className="inline-flex items-center justify-center gap-1.5 rounded-[10px] border border-rose-400/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
      >
        <span>View Details</span>
      </button>
    );
  };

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
        {/* Shared Compact Panoramic Aswan Banner (Reused from /sessions) */}
        <PortalBanner
          eyebrow={activeTrackLabel}
          title={
            <>
              Tasks &amp;{" "}
              <span className="sp-banner-gold text-[#ffbe38]">Assignments</span>
            </>
          }
        />

        <div className="max-w-[1360px] w-[89%] mx-auto pt-5 pb-14 space-y-5">
          {/* Student Multi-Track Filter Chips (only when enrolled in >1 track) */}
          {isStudent && user?.enrollments && user.enrollments.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <span className="text-xs font-semibold text-[var(--sp-muted)] flex items-center gap-1.5 whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 text-[var(--sp-gold)]" /> Track:
              </span>
              <button
                type="button"
                onClick={() => setSelectedTrackId("ALL")}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                  selectedTrackId === "ALL"
                    ? "bg-[#ffbe38] text-[#07162a] border-[#ffbe38]"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                }`}
              >
                All Tracks ({user.enrollments.length})
              </button>
              {user.enrollments.map((en) => (
                <button
                  key={en.track.id}
                  type="button"
                  onClick={() => setSelectedTrackId(en.track.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                    selectedTrackId === en.track.id
                      ? "bg-[#ffbe38] text-[#07162a] border-[#ffbe38]"
                      : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                  }`}
                >
                  {en.track.name}
                </button>
              ))}
            </div>
          )}

          {/* Filter Tabs + Search + Deadline Sort + Authorized Create Button */}
          <div
            className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 border-b pb-3"
            style={{ borderColor: "var(--sp-line)" }}
          >
            {/* Dynamic Status Filter Tabs with Real Counts */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
              {isStudent
                ? (
                    [
                      { id: "ALL", label: "All Tasks", count: studentCounts.ALL },
                      { id: "TO_SUBMIT", label: "To Submit", count: studentCounts.TO_SUBMIT },
                      { id: "SUBMITTED", label: "Submitted", count: studentCounts.SUBMITTED },
                      { id: "GRADED", label: "Graded", count: studentCounts.GRADED },
                      { id: "MISSED", label: "Missed", count: studentCounts.MISSED },
                    ] as const
                  ).map((tab) => {
                    const active = studentFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStudentFilter(tab.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-[13.5px] font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                          active
                            ? "bg-[#ffbe38] text-[#07162a] border-[#ffbe38]"
                            : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[11px] leading-none font-bold ${
                            active
                              ? "bg-[#07162a]/15 text-[#07162a]"
                              : "bg-[var(--sp-chip)] text-[var(--sp-ink)]"
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })
                : (
                    [
                      { id: "ALL", label: "All Tasks", count: staffCounts.ALL },
                      { id: "OPEN", label: "Open", count: staffCounts.OPEN },
                      { id: "CLOSED", label: "Closed", count: staffCounts.CLOSED },
                    ] as const
                  ).map((tab) => {
                    const active = staffFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStaffFilter(tab.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-[13.5px] font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                          active
                            ? "bg-[#ffbe38] text-[#07162a] border-[#ffbe38]"
                            : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[11px] leading-none font-bold ${
                            active
                              ? "bg-[#07162a]/15 text-[#07162a]"
                              : "bg-[var(--sp-chip)] text-[var(--sp-ink)]"
                          }`}
                        >
                          {tab.count}
                        </span>
                      </button>
                    );
                  })}
            </div>

            {/* Search + Deadline Sort + Create Task (for authorized staff) */}
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative flex-1 sm:flex-none sm:w-60">
                <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search assignments..."
                  aria-label="Search assignments"
                  className="w-full h-10 rounded-full border pl-10 pr-4 text-sm focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === "ASC" ? "DESC" : "ASC"))}
                title="Sort by deadline"
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full border text-xs font-semibold text-[var(--sp-ink)] hover:border-[#ffbe38] transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                <span>{sortOrder === "ASC" ? "Earliest Due" : "Latest Due"}</span>
              </button>

              {canEdit && (
                <Link
                  href={
                    selectedTrackId && selectedTrackId !== "ALL"
                      ? `/tasks/new?trackId=${encodeURIComponent(selectedTrackId)}`
                      : "/tasks/new"
                  }
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[13.5px] font-bold transition-colors whitespace-nowrap"
                  style={{ color: "#061321" }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Create task</span>
                </Link>
              )}
            </div>
          </div>

          {/* Assignments Table (Desktop) + Compact Stacked Rows (Mobile) */}
          {loading ? (
            <div className="sp-box p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl animate-pulse"
                  style={{ backgroundColor: "var(--sp-chip)" }}
                />
              ))}
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="sp-box p-12 text-center">
              <FileCheck2 className="w-11 h-11 text-[var(--sp-muted)] mx-auto mb-3 opacity-60" />
              <h3 className="font-bold text-base text-[var(--sp-ink)]">
                {tasks.length === 0 ? "No assignments published yet" : "No matching assignments"}
              </h3>
              <p className="text-sm text-[var(--sp-muted)] mt-1 mb-5">
                {tasks.length === 0
                  ? canEdit
                    ? "Publish the first assignment for your track students."
                    : "Assignments will appear here once published by your instructors."
                  : "Try adjusting your status filter or search query."}
              </p>
              {tasks.length === 0 && canEdit && (
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="sp-btn cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create Task Now
                </button>
              )}
            </div>
          ) : (
            <div className="sp-box overflow-hidden">
              {/* DESKTOP TABLE (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="border-b text-[11.5px] font-bold uppercase tracking-[0.08em] text-[var(--sp-muted)]"
                      style={{
                        borderColor: "var(--sp-line)",
                        backgroundColor: "var(--sp-bg)",
                      }}
                    >
                      <th className="py-3.5 pl-6 pr-4">Assignment</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Due Date</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Score</th>
                      <th className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                    {visibleTasks.map((task) => {
                      const due = formatDueDate(task.deadline);
                      const studentStatus = getStudentTaskStatus(task);

                      return (
                        <tr
                          key={task.id}
                          onClick={() => openTaskDetails(task)}
                          className="group cursor-pointer transition-colors hover:bg-[#ffbe38]/[0.04]"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          {/* Column 1: Assignment */}
                          <td className="py-4 pl-6 pr-4 max-w-[380px]">
                            <div className="min-w-0">
                              <p className="font-semibold text-[15px] text-[var(--sp-ink)] group-hover:text-[var(--sp-gold)] transition-colors truncate">
                                {task.title}
                              </p>
                              <div className="mt-1 flex items-center gap-2 text-xs text-[var(--sp-muted)]">
                                {task.track?.name && (
                                  <span className="font-medium text-[var(--sp-gold)]/90">
                                    {task.track.name}
                                  </span>
                                )}
                                {task.materialsLink && (
                                  <>
                                    {task.track?.name && <span>·</span>}
                                    <span className="inline-flex items-center gap-1">
                                      <FolderOpen className="w-3 h-3" />
                                      Starter kit
                                    </span>
                                  </>
                                )}
                                {!isStudent && (user?.role === "ADMIN" || user?.role === "CHAIR_PERSON") && task.createdByName && (
                                  <>
                                    <span>·</span>
                                    <span className="truncate">By {task.createdByName}</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Column 2: Due Date */}
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span className="block text-[13.5px] font-medium text-[var(--sp-ink)]">
                              {due.date}
                            </span>
                            <span className="block text-xs text-[var(--sp-muted)] mt-0.5">
                              {due.time}
                            </span>
                          </td>

                          {/* Column 3: Status */}
                          <td className="py-4 px-4 whitespace-nowrap">
                            {isStudent ? (
                              renderStudentStatusPill(studentStatus)
                            ) : task.isSubmissionLocked ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-rose-400/40 bg-rose-500/14 text-rose-700 dark:text-rose-300">
                                <Lock className="w-3 h-3" />
                                Closed
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border border-emerald-400/40 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300">
                                <Unlock className="w-3 h-3" />
                                Open
                              </span>
                            )}
                          </td>

                          {/* Column 4: Score */}
                          <td className="py-4 px-4 whitespace-nowrap font-mono text-[13.5px]">
                            {isStudent ? (
                              task.mySubmission?.score !== null &&
                              task.mySubmission?.score !== undefined ? (
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  {task.mySubmission.score} / {task.maxScore}
                                </span>
                              ) : (
                                <span className="text-[var(--sp-muted)]">
                                  — / {task.maxScore}
                                </span>
                              )
                            ) : (
                              <div>
                                <span className="font-bold text-[var(--sp-ink)]">
                                  {task.maxScore} pts
                                </span>
                                <span className="block text-[11.5px] text-[var(--sp-muted)] font-sans">
                                  {task._count.submissions} submitted
                                </span>
                              </div>
                            )}
                          </td>

                          {/* Column 5: Action */}
                          <td
                            className="py-4 pl-4 pr-6 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {isStudent ? (
                              renderStudentActionButton(task, studentStatus)
                            ) : canEdit ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(task)}
                                  title="Edit task"
                                  className="p-2 rounded-lg border text-[var(--sp-muted)] hover:text-[var(--sp-ink)] hover:border-[#ffbe38] transition-colors cursor-pointer"
                                  style={{ borderColor: "var(--sp-line)" }}
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openExceptionModal(task)}
                                  title="Grant student deadline exception"
                                  className="p-2 rounded-lg border text-[var(--sp-gold)] hover:border-[#ffbe38] transition-colors cursor-pointer"
                                  style={{ borderColor: "var(--sp-line)" }}
                                >
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setExtendModalTask(task);
                                    setNewDeadline("");
                                  }}
                                  title="Extend general deadline"
                                  className="p-2 rounded-lg border text-[var(--sp-muted)] hover:text-[var(--sp-ink)] hover:border-[#ffbe38] transition-colors cursor-pointer"
                                  style={{ borderColor: "var(--sp-line)" }}
                                >
                                  <CalendarClock className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTask(task.id, task.title)}
                                  title="Delete task"
                                  className="p-2 rounded-lg border text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                  style={{ borderColor: "var(--sp-line)" }}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                                <Link
                                  href={`/tasks/${task.id}`}
                                  className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] px-3.5 py-2 text-xs font-bold transition-colors"
                                  style={{ color: "#07162a" }}
                                >
                                  <span>Grade ({task._count.submissions})</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                            ) : (
                              <Link
                                href={`/tasks/${task.id}`}
                                className="sp-outline text-xs py-2 px-3.5"
                              >
                                View
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE COMPACT STACKED ROWS (< md) */}
              <div className="md:hidden divide-y" style={{ borderColor: "var(--sp-line)" }}>
                {visibleTasks.map((task) => {
                  const due = formatDueDate(task.deadline);
                  const studentStatus = getStudentTaskStatus(task);

                  return (
                    <div
                      key={task.id}
                      onClick={() => openTaskDetails(task)}
                      className="p-4 space-y-3 cursor-pointer"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <h4 className="font-bold text-[15px] text-[var(--sp-ink)] leading-snug">
                            {task.title}
                          </h4>
                          {task.track?.name && (
                            <span className="text-xs text-[var(--sp-gold)] font-medium block mt-0.5">
                              {task.track.name}
                            </span>
                          )}
                        </div>
                        <div className="shrink-0">
                          {isStudent ? (
                            renderStudentStatusPill(studentStatus)
                          ) : task.isSubmissionLocked ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-rose-500/14 text-rose-600 dark:text-rose-300 border border-rose-400/35">
                              Closed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-500/14 text-emerald-600 dark:text-emerald-300 border border-emerald-400/35">
                              Open
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--sp-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5" />
                          {due.date} · {due.time}
                        </span>
                        <span className="font-mono font-semibold text-[var(--sp-ink)]">
                          {isStudent
                            ? task.mySubmission?.score !== null &&
                              task.mySubmission?.score !== undefined
                              ? `${task.mySubmission.score} / ${task.maxScore}`
                              : `— / ${task.maxScore}`
                            : `${task.maxScore} pts · ${task._count.submissions} subs`}
                        </span>
                      </div>

                      <div
                        className="pt-2 flex items-center justify-end gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {isStudent ? (
                          renderStudentActionButton(task, studentStatus)
                        ) : canEdit ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openTaskDetails(task)}
                              className="sp-outline text-xs py-1.5 px-3 cursor-pointer"
                            >
                              Manage
                            </button>
                            <Link
                              href={`/tasks/${task.id}`}
                              className="inline-flex items-center gap-1 rounded-[10px] bg-[#ffbe38] px-3.5 py-1.5 text-xs font-bold"
                              style={{ color: "#07162a" }}
                            >
                              Grade ({task._count.submissions})
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </>
                        ) : (
                          <Link
                            href={`/tasks/${task.id}`}
                            className="sp-outline text-xs py-1.5 px-3"
                          >
                            View
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ASSIGNMENT DETAIL, SUBMISSION & FEEDBACK MODAL */}
      {detailTask && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDetailTask(null);
          }}
        >
          <div
            className="w-full max-w-xl rounded-[18px] border p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            {/* Header */}
            <div
              className="flex items-start justify-between gap-3 pb-4 border-b"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  {detailTask.track?.name && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--sp-gold)]">
                      {detailTask.track.name}
                    </span>
                  )}
                  <span className="text-xs text-[var(--sp-muted)]">·</span>
                  <span className="text-xs font-mono font-semibold text-[var(--sp-muted)]">
                    Max {detailTask.maxScore} pts
                  </span>
                  {isStudent && renderStudentStatusPill(getStudentTaskStatus(detailTask))}
                </div>
                <h3 className="text-xl font-bold text-[var(--sp-ink)] leading-snug">
                  {detailTask.title}
                </h3>
                <p className="text-xs text-[var(--sp-muted)] mt-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                  <span>
                    Due {formatDueDate(detailTask.deadline).date} at{" "}
                    {formatDueDate(detailTask.deadline).time}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailTask(null)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Full Description & Requirements */}
            <div className="mt-4 space-y-4">
              <div>
                <h4 className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--sp-muted)] mb-1.5">
                  Description &amp; Requirements
                </h4>
                <div
                  className="rounded-xl border p-4 text-sm leading-relaxed whitespace-pre-line"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  {detailTask.description}
                </div>
              </div>

              {/* Starter Kit / Attachment */}
              {detailTask.materialsLink && (
                <a
                  href={detailTask.materialsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3 hover:border-[#ffbe38] transition-colors"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderOpen className="w-4 h-4 text-[var(--sp-gold)] shrink-0" />
                    <span className="text-sm font-semibold text-[var(--sp-ink)] truncate">
                      Task Starter Kit &amp; Reference Materials
                    </span>
                  </div>
                  <ExternalLink className="w-4 h-4 text-[var(--sp-gold)] shrink-0" />
                </a>
              )}

              {/* Admin/Chair Author Attribution */}
              {(user?.role === "ADMIN" || user?.role === "CHAIR_PERSON") &&
                (detailTask.createdByName || detailTask.createdByRole) && (
                  <div
                    className="flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <span className="text-[var(--sp-muted)]">Created by</span>
                    <span className="font-semibold text-[var(--sp-ink)]">
                      {detailTask.createdByName}{" "}
                      {detailTask.createdByRole ? `(${detailTask.createdByRole})` : ""}
                    </span>
                  </div>
                )}

              {/* STUDENT SECTION: Graded Feedback, Submission Details, or Drive Submit Form */}
              {isStudent && (
                <div className="space-y-4 pt-2 border-t" style={{ borderColor: "var(--sp-line)" }}>
                  {detailTask.mySubmission?.score !== null &&
                    detailTask.mySubmission?.score !== undefined && (
                      <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                            <Award className="w-4 h-4" />
                            Graded Result
                          </span>
                          <span className="font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                            {detailTask.mySubmission.score} / {detailTask.maxScore}
                          </span>
                        </div>
                        {detailTask.mySubmission.feedback && (
                          <div className="pt-2 border-t border-emerald-500/20 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                            <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <p className="leading-relaxed whitespace-pre-line">
                              {detailTask.mySubmission.feedback}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                  {detailTask.mySubmission && (
                    <div
                      className="rounded-xl border p-3.5 text-xs space-y-1.5"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[var(--sp-muted)]">
                          Submitted Solution Link
                        </span>
                        <span className="text-[11px] text-[var(--sp-muted)]">
                          {new Date(detailTask.mySubmission.submittedAt).toLocaleString()}
                        </span>
                      </div>
                      <a
                        href={detailTask.mySubmission.solutionLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sky-600 dark:text-sky-400 hover:underline font-medium break-all inline-flex items-center gap-1"
                      >
                        <span>{detailTask.mySubmission.solutionLink}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    </div>
                  )}

                  {detailTask.isSubmissionLocked ? (
                    <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>
                        Submissions are closed for this assignment. Contact your track instructor if you need an extension.
                      </span>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitSolution} className="space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-[var(--sp-muted)] mb-1.5">
                          Google Drive / Repository Solution Link *
                        </label>
                        <input
                          type="url"
                          required
                          placeholder="https://drive.google.com/..."
                          value={solutionLink}
                          onChange={(e) => setSolutionLink(e.target.value)}
                          className="w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#ffbe38]"
                          style={{
                            backgroundColor: "var(--sp-bg)",
                            borderColor: "var(--sp-line)",
                            color: "var(--sp-ink)",
                          }}
                        />
                      </div>

                      {submissionMsg && (
                        <div
                          className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                            submissionMsg.isError
                              ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                              : "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                          }`}
                        >
                          {submissionMsg.isError ? (
                            <AlertCircle className="w-4 h-4 shrink-0" />
                          ) : (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          )}
                          <span>{submissionMsg.text}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <Link
                          href={`/tasks/${detailTask.id}`}
                          className="text-xs font-semibold text-[var(--sp-gold)] hover:underline"
                        >
                          Open full assignment page
                        </Link>
                        <button
                          type="submit"
                          disabled={submittingSolution || !solutionLink.trim()}
                          className="inline-flex items-center gap-2 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] disabled:opacity-50 px-5 py-2.5 text-xs font-bold transition-colors cursor-pointer"
                          style={{ color: "#07162a" }}
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {submittingSolution
                              ? "Submitting..."
                              : detailTask.mySubmission
                              ? "Update Link"
                              : "Submit Link"}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* STAFF MANAGEMENT ACTIONS INSIDE MODAL */}
              {canEdit && (
                <div
                  className="pt-4 border-t flex flex-wrap items-center justify-between gap-2"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const t = detailTask;
                        setDetailTask(null);
                        handleOpenEdit(t);
                      }}
                      className="sp-outline text-xs py-2 px-3 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const t = detailTask;
                        setDetailTask(null);
                        setExtendModalTask(t);
                        setNewDeadline("");
                      }}
                      className="sp-outline text-xs py-2 px-3 cursor-pointer"
                    >
                      <CalendarClock className="w-3.5 h-3.5" />
                      Extend
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const t = detailTask;
                        setDetailTask(null);
                        openExceptionModal(t);
                      }}
                      className="sp-outline text-xs py-2 px-3 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                      Exception
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleTaskClosed(detailTask)}
                      className="sp-outline text-xs py-2 px-3 cursor-pointer"
                    >
                      {detailTask.isClosed ? (
                        <>
                          <Unlock className="w-3.5 h-3.5" /> Unlock
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" /> Close
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(detailTask.id, detailTask.title)}
                      className="inline-flex items-center gap-1.5 rounded-[10px] border border-rose-400/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 px-3 py-2 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>

                  <Link
                    href={`/tasks/${detailTask.id}`}
                    className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] px-4 py-2 text-xs font-bold"
                    style={{ color: "#07162a" }}
                  >
                    <span>Review &amp; Grade ({detailTask._count.submissions})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Task Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div
            className="w-full max-w-xl rounded-[18px] border p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[var(--sp-ink)] flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-[var(--sp-gold)]" />
                Create New Track Assignment
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-bold">
                {error}
              </div>
            )}

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
              {!user?.assignedTrackId && (
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Target Track *
                  </label>
                  <select
                    value={targetTrackId}
                    onChange={(e) => setTargetTrackId(e.target.value)}
                    required
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Project 1: Responsive E-Commerce Landing Page"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Description &amp; Deliverables *
                </label>
                <textarea
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specify requirements, technologies, and deliverables..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38] resize-none"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Max Score *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={maxScore}
                    onChange={(e) => setMaxScore(Number(e.target.value))}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Deadline Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Starter Kit / Template Link (Google Drive / GitHub)
                </label>
                <input
                  type="url"
                  value={materialsLink}
                  onChange={(e) => setMaterialsLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div
                className="pt-4 border-t flex justify-end gap-3"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-[var(--sp-muted)] hover:text-[var(--sp-ink)] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Publishing..." : "Publish Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Extend Deadline Modal */}
      {extendModalTask && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExtendModalTask(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 sm:p-7 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <h3 className="text-lg font-bold text-[var(--sp-ink)] mb-1">
              Reopen / Extend Deadline
            </h3>
            <p className="text-xs text-[var(--sp-muted)] mb-4">Task: {extendModalTask.title}</p>
            <form onSubmit={handleExtendDeadline} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  New Deadline *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={newDeadline}
                  onChange={(e) => setNewDeadline(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>
              <div
                className="pt-4 border-t flex justify-end gap-3"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => setExtendModalTask(null)}
                  className="px-4 py-2 rounded-xl text-[var(--sp-muted)] hover:text-[var(--sp-ink)] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold cursor-pointer"
                  style={{ color: "#FFFFFF" }}
                >
                  Save &amp; Unlock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editTask && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditTask(null);
          }}
        >
          <div
            className="w-full max-w-xl rounded-[18px] border p-6 sm:p-7 shadow-2xl max-h-[90vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <h3 className="text-lg font-bold text-[var(--sp-ink)] mb-1 flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-[var(--sp-gold)]" />
              Edit Task Details
            </h3>
            <p className="text-xs text-[var(--sp-muted)] mb-4">
              Update assignment content, score, or deadline.
            </p>

            <form onSubmit={handleSaveEditTask} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Description &amp; Deliverables *
                </label>
                <textarea
                  rows={4}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38] resize-none"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Max Score *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={editMaxScore}
                    onChange={(e) => setEditMaxScore(Number(e.target.value))}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Deadline Date &amp; Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Starter Kit / Template Link (Google Drive / GitHub)
                </label>
                <input
                  type="url"
                  value={editMaterialsLink}
                  onChange={(e) => setEditMaterialsLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div
                className="pt-4 border-t flex justify-end gap-3"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => setEditTask(null)}
                  className="px-4 py-2 rounded-xl text-[var(--sp-muted)] hover:text-[var(--sp-ink)] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Student Exception Modal */}
      {exceptionTask && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExceptionTask(null);
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 sm:p-7 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#ffbe38]/15 text-[var(--sp-gold)] border border-[#ffbe38]/30 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[var(--sp-ink)]">
                  Grant Student Extension
                </h3>
                <span className="text-xs text-[var(--sp-muted)]">
                  Individual Deadline Exemption
                </span>
              </div>
            </div>

            <p className="text-xs text-[var(--sp-muted)] mb-4">
              Allow an enrolled student to submit after the main deadline for:{" "}
              <strong className="text-[var(--sp-ink)]">{exceptionTask.title}</strong>
            </p>

            {exceptionTask.exceptions && (
              <div
                className="mb-4 p-3 rounded-xl border text-xs"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <span className="text-[var(--sp-muted)] block mb-1 font-semibold">
                  Existing Exemptions Granted:
                </span>
                <div className="space-y-1 max-h-24 overflow-y-auto">
                  {(() => {
                    try {
                      const parsed = JSON.parse(exceptionTask.exceptions);
                      if (Array.isArray(parsed)) {
                        return parsed.map((ex: any, idx: number) => (
                          <div
                            key={idx}
                            className="flex justify-between items-center text-[11px]"
                          >
                            <span>
                              {typeof ex === "string" ? ex : ex?.studentName || ex?.studentEmail}
                            </span>
                            {typeof ex === "object" && ex?.until && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-mono text-[10px]">
                                until{" "}
                                {new Date(ex.until).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            )}
                          </div>
                        ));
                      }
                    } catch {}
                    return <span className="text-[var(--sp-muted)]">{exceptionTask.exceptions}</span>;
                  })()}
                </div>
              </div>
            )}

            {loadingTrackStudents ? (
              <div className="p-8 text-center text-xs text-[var(--sp-muted)]">
                Loading enrolled students in track...
              </div>
            ) : trackStudentsForException.length === 0 ? (
              <div className="p-6 text-center text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 rounded-xl border border-amber-500/20">
                No approved students found enrolled in this track yet.
              </div>
            ) : (
              <form onSubmit={handleSaveException} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Select Enrolled Student *
                  </label>
                  <select
                    required
                    value={exceptionStudentId}
                    onChange={(e) => setExceptionStudentId(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38] cursor-pointer"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    {trackStudentsForException.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} — ({st.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Extended Deadline (Date &amp; Time) *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={exceptionUntil}
                    onChange={(e) => setExceptionUntil(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                  <span className="text-[10.5px] text-[var(--sp-muted)] mt-1 block">
                    Submissions remain unlocked for this student until this exact date &amp; time.
                  </span>
                </div>

                <div
                  className="pt-3 border-t flex justify-end gap-3"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  <button
                    type="button"
                    onClick={() => setExceptionTask(null)}
                    className="px-4 py-2 rounded-xl text-[var(--sp-muted)] hover:text-[var(--sp-ink)] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingException}
                    className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                  >
                    {savingException ? "Granting..." : "Grant Extension"}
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
