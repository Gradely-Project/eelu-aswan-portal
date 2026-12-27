"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import {
  GraduationCap,
  FileText,
  List,
  Search,
  Clock,
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  ChevronLeft,
  ChevronRight,
  Check,
  Lock,
  Unlock,
  Inbox,
  AlertCircle,
  RefreshCw,
  Award,
  Save,
  X,
} from "lucide-react";

interface Submission {
  id: string;
  studentId: string;
  solutionLink: string;
  notes: string | null;
  score: number | null;
  feedback: string | null;
  gradedBy: string | null;
  gradedByRole?: string | null;
  gradedAt: string | null;
  submittedAt: string;
  student: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    college: string | null;
  };
}

interface TaskData {
  id: string;
  trackId: string;
  title: string;
  description: string;
  maxScore: number;
  deadline: string;
  isClosed: boolean;
  materialsLink: string | null;
  track: {
    id: string;
    name: string;
  };
  submissions: Submission[];
}

interface UserData {
  id: string;
  name: string;
  role: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
}

function getInitials(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "ST";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function formatDueCompact(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatSubTimestamp(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${d.toLocaleTimeString(
    "en-US",
    { hour: "numeric", minute: "2-digit", hour12: true }
  )}`;
}

function getHostLabel(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.includes("drive.google.com")) return "Google Drive · External link";
    if (u.hostname.includes("github.com")) return "GitHub · External link";
    return `${u.hostname.replace(/^www\./, "")} · External link`;
  } catch {
    return "External link";
  }
}

export default function TaskDetailAndGradingPage() {
  const params = useParams();
  const router = useRouter();
  const taskId = params.taskId as string;

  const [user, setUser] = useState<UserData | null>(null);
  const [task, setTask] = useState<TaskData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Student Submission Form State
  const [solutionLink, setSolutionLink] = useState("");
  const [studentNotes, setStudentNotes] = useState("");
  const [submittingSolution, setSubmittingSolution] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  // Staff Grading Workspace State (Screens 02, 02b, 11)
  const [queueFilter, setQueueFilter] = useState<"ALL" | "TO_GRADE" | "GRADED">("ALL");
  const [queueSearch, setQueueSearch] = useState("");
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"QUEUE" | "DETAIL">("QUEUE");

  // Active editor draft (isolated per selected submission to prevent cross-student overwrites)
  const [draftScore, setDraftScore] = useState<string>("");
  const [draftFeedback, setDraftFeedback] = useState<string>("");
  const [savingGrade, setSavingGrade] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [gradeNotice, setGradeNotice] = useState<string | null>(null);

  // Task Details Modal
  const [showTaskDetails, setShowTaskDetails] = useState(false);

  const fetchTask = useCallback(async () => {
    if (!taskId) return;
    setLoadError(null);
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.task) {
        setLoadError(data.error || "Failed to load task details.");
        return;
      }
      setTask(data.task);
      setSelectedSubId((prev) => {
        if (prev && data.task.submissions?.some((s: Submission) => s.id === prev)) {
          return prev;
        }
        return data.task.submissions?.[0]?.id || null;
      });
    } catch {
      setLoadError("Network error while loading assignment.");
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user || null))
      .catch(() => {});
    fetchTask();
  }, [fetchTask]);

  useEffect(() => {
    if (user?.role === "STUDENT" && task) {
      const mySub = task.submissions?.find((s) => s.studentId === user.id);
      if (mySub) {
        setSolutionLink(mySub.solutionLink);
        setStudentNotes(mySub.notes || "");
      }
    }
  }, [user, task]);

  const submissions = useMemo(() => task?.submissions || [], [task?.submissions]);

  const gradedCount = useMemo(
    () => submissions.filter((s) => s.score !== null && s.score !== undefined).length,
    [submissions]
  );
  const ungradedCount = submissions.length - gradedCount;
  const gradedPct =
    submissions.length > 0 ? Math.round((gradedCount / submissions.length) * 100) : 0;

  const filteredQueue = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return submissions.filter((s) => {
      const isGraded = s.score !== null && s.score !== undefined;
      if (queueFilter === "TO_GRADE" && isGraded) return false;
      if (queueFilter === "GRADED" && !isGraded) return false;
      if (q) {
        const hitName = s.student.name?.toLowerCase().includes(q);
        const hitEmail = s.student.email?.toLowerCase().includes(q);
        if (!hitName && !hitEmail) return false;
      }
      return true;
    });
  }, [submissions, queueFilter, queueSearch]);

  const selectedSubmission = useMemo(
    () =>
      filteredQueue.find((s) => s.id === selectedSubId) ||
      submissions.find((s) => s.id === selectedSubId) ||
      filteredQueue[0] ||
      null,
    [filteredQueue, submissions, selectedSubId]
  );

  const selectedIndexInQueue = selectedSubmission
    ? filteredQueue.findIndex((s) => s.id === selectedSubmission.id)
    : -1;

  // Sync draft editor whenever selectedSubmission.id changes
  useEffect(() => {
    if (!selectedSubmission) {
      setDraftScore("");
      setDraftFeedback("");
      return;
    }
    setDraftScore(
      selectedSubmission.score !== null && selectedSubmission.score !== undefined
        ? String(selectedSubmission.score)
        : ""
    );
    setDraftFeedback(selectedSubmission.feedback || "");
    setGradeError(null);
  }, [selectedSubmission?.id]);

  const hasUnsavedGrade = useMemo(() => {
    if (!selectedSubmission) return false;
    const savedScore =
      selectedSubmission.score !== null && selectedSubmission.score !== undefined
        ? String(selectedSubmission.score)
        : "";
    const savedFeedback = selectedSubmission.feedback || "";
    return draftScore !== savedScore || draftFeedback !== savedFeedback;
  }, [selectedSubmission, draftScore, draftFeedback]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedGrade) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedGrade]);

  const switchSelectedSubmission = (nextId: string, openMobileDetail = false) => {
    if (nextId === selectedSubmission?.id) {
      if (openMobileDetail) setMobileView("DETAIL");
      return;
    }
    if (
      hasUnsavedGrade &&
      !window.confirm("You have unsaved grade edits for this student. Discard and switch?")
    ) {
      return;
    }
    setGradeNotice(null);
    setGradeError(null);
    setSelectedSubId(nextId);
    if (openMobileDetail) setMobileView("DETAIL");
  };

  const handleSaveGrade = async (advanceAfter: boolean) => {
    if (!selectedSubmission || !task || savingGrade) return;
    setGradeError(null);
    setGradeNotice(null);

    const trimmed = draftScore.trim();
    if (trimmed === "") {
      setGradeError(`Please enter a score between 0 and ${task.maxScore}.`);
      return;
    }
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > task.maxScore) {
      setGradeError(`Scores must be between 0 and ${task.maxScore}.`);
      return;
    }

    const targetId = selectedSubmission.id;
    const nextInCurrentQueue =
      selectedIndexInQueue >= 0 && selectedIndexInQueue + 1 < filteredQueue.length
        ? filteredQueue[selectedIndexInQueue + 1].id
        : null;

    setSavingGrade(true);
    try {
      const res = await fetch("/api/submissions/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionId: targetId,
          score: numeric,
          feedback: draftFeedback.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGradeError(data.error || "Failed to save grade. Please try again.");
        setSavingGrade(false);
        return;
      }

      // Update local task state with server-confirmed grade
      setTask((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          submissions: prev.submissions.map((s) =>
            s.id === targetId
              ? {
                  ...s,
                  score: numeric,
                  feedback: draftFeedback.trim() || null,
                  gradedBy: user?.name || "Instructor",
                  gradedByRole: user?.trackTeamRole || user?.role || "STAFF",
                  gradedAt: new Date().toISOString(),
                }
              : s
          ),
        };
      });

      setGradeNotice(
        data.message || `Saved ${numeric}/${task.maxScore} for ${selectedSubmission.student.name}.`
      );

      if (advanceAfter && nextInCurrentQueue) {
        setSelectedSubId(nextInCurrentQueue);
      }
    } catch {
      setGradeError("Network error while saving grade. Your entry was preserved.");
    } finally {
      setSavingGrade(false);
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionError(null);
    setSubmissionSuccess(null);
    setSubmittingSolution(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId,
          solutionLink,
          notes: studentNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmissionError(data.error || "Failed to submit assignment.");
      } else {
        setSubmissionSuccess(
          "Assignment submitted successfully! You can update the link until the deadline."
        );
        await fetchTask();
      }
    } catch {
      setSubmissionError("Network error. Please try again.");
    } finally {
      setSubmittingSolution(false);
    }
  };

  const isStaff =
    user?.role === "ADMIN" ||
    user?.role === "CHAIR_PERSON" ||
    user?.role === "VICE_CHAIR" ||
    (user?.role === "INSTRUCTOR" && user?.assignedTrackId === task?.trackId);

  const isPastDeadline = task ? new Date(task.deadline) < new Date() : false;
  const isLocked = Boolean(task?.isClosed || isPastDeadline);
  const mySubmission = task?.submissions?.find((s) => s.studentId === user?.id);

  if (loading) {
    return (
      <div
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: "var(--sp-bg)", color: "var(--sp-ink)" }}
      >
        <TopNav />
        <main className="portal-shell-container py-10 space-y-4">
          <div
            className="h-24 rounded-[14px] animate-pulse"
            style={{ backgroundColor: "var(--sp-panel)" }}
          />
          <div
            className="h-96 rounded-[14px] animate-pulse"
            style={{ backgroundColor: "var(--sp-panel)" }}
          />
        </main>
      </div>
    );
  }

  if (loadError || !task) {
    return (
      <div
        className="min-h-screen flex flex-col"
        style={{ backgroundColor: "var(--sp-bg)", color: "var(--sp-ink)" }}
      >
        <TopNav />
        <main className="portal-shell-container py-12">
          <div
            className="rounded-[15px] border p-8 text-center space-y-4 max-w-lg mx-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
            }}
          >
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="text-[19px] font-bold">Unable to load assignment</h2>
            <p className="text-[14px] text-[var(--sp-muted)]">
              {loadError || "Assignment not found."}
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link
                href="/tasks"
                className="min-h-[44px] px-4 rounded-[10px] border inline-flex items-center text-[14px] font-semibold"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Back to tasks
              </Link>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  fetchTask();
                }}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer"
                style={{ color: "#061321" }}
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      className="w-full min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav />

      <main className="flex-1 w-full min-w-0 pb-24 lg:pb-14">
        {/* Compact Aswan Panorama Banner */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-7 min-h-[144px] sm:min-h-[164px] flex flex-col justify-center">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[2px]">
              <GraduationCap className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>TASKS / {task.track?.name || "TRACK"}</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.3vw,2.7rem)] font-extrabold leading-[1.08] tracking-[-0.028em]">
              {isStaff ? (
                <>
                  Grade{" "}
                  <span className="att-banner-accent" style={{ color: "#FFBE38" }}>
                    submissions
                  </span>
                </>
              ) : (
                <>
                  Assignment{" "}
                  <span className="att-banner-accent" style={{ color: "#FFBE38" }}>
                    details
                  </span>
                </>
              )}
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6 space-y-5">
          {/* Compact Task Metadata Strip (Screens 02 & 02b) */}
          <section
            className="rounded-[14px] border px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
            }}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-11 h-11 rounded-[11px] border flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <TrackBadgeIcon name={task.track?.name} />
              </div>
              <div className="min-w-0">
                <h2
                  dir="auto"
                  className="text-[18px] sm:text-[20px] font-bold leading-snug truncate"
                >
                  {task.title}
                </h2>
                <p className="text-[13.5px] text-[var(--sp-muted)] mt-0.5 truncate">
                  {task.track?.name} · Due {formatDueCompact(task.deadline)} ·{" "}
                  {task.maxScore} points
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isLocked && (
                <span
                  className="min-h-[40px] px-3.5 rounded-[10px] border inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--sp-muted)]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Submissions closed</span>
                </span>
              )}

              <button
                type="button"
                onClick={() => setShowTaskDetails(true)}
                className="min-h-[40px] px-4 rounded-[10px] border inline-flex items-center gap-2 text-[13.5px] font-medium hover:border-[#FFBE38] transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              >
                <FileText className="w-4 h-4 text-[var(--sp-muted)]" />
                <span>Task details</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (
                    hasUnsavedGrade &&
                    !window.confirm("Discard unsaved grade changes and return to Tasks?")
                  ) {
                    return;
                  }
                  router.push("/tasks");
                }}
                className="min-h-[40px] px-4 rounded-[10px] border inline-flex items-center gap-2 text-[13.5px] font-medium hover:border-[#FFBE38] transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              >
                <List className="w-4 h-4 text-[var(--sp-muted)]" />
                <span>Back to tasks</span>
              </button>
            </div>
          </section>

          {/* STUDENT SUBMISSION VIEW (Preserved 100%) */}
          {user?.role === "STUDENT" && (
            <section
              className="rounded-[15px] border p-5 sm:p-7 space-y-5 max-w-3xl"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <div>
                <h3 className="text-[19px] font-bold">Submit assignment solution</h3>
                <p className="text-[13.5px] text-[var(--sp-muted)] mt-1">
                  Paste your shareable Google Drive or GitHub link below.
                </p>
              </div>

              <div
                className="rounded-[12px] border p-4 text-[14px] leading-relaxed whitespace-pre-line"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                }}
                dir="auto"
              >
                {task.description}
              </div>

              {mySubmission?.score !== null && mySubmission?.score !== undefined && (
                <div className="rounded-[12px] border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-bold uppercase tracking-wider text-emerald-400 inline-flex items-center gap-1.5">
                      <Award className="w-4 h-4" />
                      Graded result
                    </span>
                    <span className="text-[16px] font-extrabold text-emerald-400">
                      {mySubmission.score} / {task.maxScore} pts
                    </span>
                  </div>
                  {mySubmission.feedback && (
                    <p className="text-[13.5px] text-[var(--sp-ink)] pt-1">
                      Feedback: {mySubmission.feedback}
                    </p>
                  )}
                </div>
              )}

              {submissionSuccess && (
                <div className="rounded-[10px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-[13.5px] text-emerald-400">
                  {submissionSuccess}
                </div>
              )}
              {submissionError && (
                <div className="rounded-[10px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-400">
                  {submissionError}
                </div>
              )}

              <form onSubmit={handleStudentSubmit} className="space-y-4">
                <div>
                  <label className="block text-[13.5px] font-semibold mb-1.5">
                    Solution URL *
                  </label>
                  <input
                    type="url"
                    required
                    disabled={isLocked}
                    value={solutionLink}
                    onChange={(e) => setSolutionLink(e.target.value)}
                    placeholder="https://drive.google.com/..."
                    className="w-full min-h-[46px] rounded-[10px] border px-3.5 text-[14px] focus:outline-none focus:border-[#FFBE38] disabled:opacity-50"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
                <div>
                  <label className="block text-[13.5px] font-semibold mb-1.5">
                    Notes for instructor (optional)
                  </label>
                  <textarea
                    rows={3}
                    disabled={isLocked}
                    value={studentNotes}
                    onChange={(e) => setStudentNotes(e.target.value)}
                    className="w-full rounded-[10px] border p-3.5 text-[14px] focus:outline-none focus:border-[#FFBE38] disabled:opacity-50"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
                {isLocked ? (
                  <p className="text-[13.5px] text-rose-400 font-medium inline-flex items-center gap-2">
                    <Lock className="w-4 h-4" />
                    Submissions are locked because the deadline has passed.
                  </p>
                ) : (
                  <button
                    type="submit"
                    disabled={submittingSolution}
                    className="min-h-[44px] px-6 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    style={{ color: "#061321" }}
                  >
                    <Save className="w-4 h-4" />
                    <span>
                      {submittingSolution
                        ? "Saving..."
                        : mySubmission
                        ? "Update solution"
                        : "Submit assignment"}
                    </span>
                  </button>
                )}
              </form>
            </section>
          )}

          {/* STAFF GRADING WORKSPACE (Screens 02, 02b, 11) */}
          {isStaff && (
            <>
              {submissions.length === 0 ? (
                /* Empty State (Screen 02b) */
                <section
                  className="rounded-[15px] border p-6 sm:p-10"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <div className="flex items-center justify-between mb-10">
                    <h3 className="text-[19px] font-bold">Submissions</h3>
                    <span
                      className="px-3 py-1 rounded-lg border text-[13px] font-medium text-[var(--sp-muted)]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      0 received
                    </span>
                  </div>

                  <div className="py-12 text-center max-w-md mx-auto space-y-4">
                    <div
                      className="w-14 h-14 rounded-[14px] border flex items-center justify-center mx-auto"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <Inbox className="w-7 h-7 text-[#FFBE38]" strokeWidth={1.8} />
                    </div>
                    <h4 className="text-[20px] font-bold">No submissions received</h4>
                    <p className="text-[14.5px] text-[var(--sp-muted)]">
                      {isLocked
                        ? "The deadline has passed. There are no solutions to grade for this assignment."
                        : "Students have not submitted solutions for this assignment yet."}
                    </p>
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => setShowTaskDetails(true)}
                        className="min-h-[42px] px-4 rounded-[10px] border inline-flex items-center gap-2 text-[14px] font-medium hover:border-[#FFBE38] cursor-pointer"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <FileText className="w-4 h-4 text-[var(--sp-muted)]" />
                        <span>View task details</span>
                      </button>
                    </div>
                  </div>
                </section>
              ) : (
                /* Split Grading Workspace (Screens 02 & 11) */
                <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-5 items-start">
                  {/* Left Column: Submissions Queue */}
                  <section
                    aria-label="Submissions queue"
                    className={`rounded-[15px] border overflow-hidden ${
                      mobileView === "DETAIL" ? "hidden lg:block" : "block"
                    }`}
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <div className="p-4 sm:p-5 space-y-3.5 border-b" style={{ borderColor: "var(--sp-line)" }}>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[19px] font-bold">Submissions</h3>
                        <span className="px-2.5 py-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-500 dark:text-[#5CDBB5] text-[12.5px] font-semibold">
                          {gradedCount} of {submissions.length} graded
                        </span>
                      </div>

                      {/* Graded Progress Bar */}
                      <div
                        className="h-[5px] w-full rounded-full overflow-hidden"
                        style={{ backgroundColor: "var(--sp-line)" }}
                      >
                        <div
                          className="h-full rounded-full bg-[#FFBE38] transition-[width] duration-300"
                          style={{ width: `${gradedPct}%` }}
                        />
                      </div>

                      {/* Student Search */}
                      <div className="relative">
                        <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="search"
                          value={queueSearch}
                          onChange={(e) => setQueueSearch(e.target.value)}
                          placeholder="Find a student"
                          aria-label="Find a student in submissions"
                          className="w-full min-h-[42px] rounded-[10px] border pl-9 pr-3 text-[13.5px] focus:outline-none focus:border-[#FFBE38]"
                          style={{
                            backgroundColor: "var(--sp-bg)",
                            borderColor: "var(--sp-line)",
                            color: "var(--sp-ink)",
                          }}
                        />
                      </div>

                      {/* Queue Filter Tabs */}
                      <div className="flex items-center gap-4 pt-1 text-[13.5px]">
                        {(
                          [
                            { id: "ALL", label: "All", count: submissions.length },
                            { id: "TO_GRADE", label: "To grade", count: ungradedCount },
                            { id: "GRADED", label: "Graded", count: gradedCount },
                          ] as const
                        ).map((tab) => {
                          const active = queueFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setQueueFilter(tab.id)}
                              className={`relative pb-2 whitespace-nowrap cursor-pointer transition-colors ${
                                active
                                  ? "font-bold text-[#946000] dark:text-[#FFBE38]"
                                  : "font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                              }`}
                            >
                              <span>
                                {tab.label} {tab.count}
                              </span>
                              {active && (
                                <span
                                  className="absolute left-0 right-0 bottom-0 h-[3px] rounded-full bg-[#FFBE38]"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Queue List */}
                    <div className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                      {filteredQueue.length === 0 ? (
                        <div className="p-8 text-center text-[14px] text-[var(--sp-muted)]">
                          No submissions match this filter.
                        </div>
                      ) : (
                        filteredQueue.map((sub) => {
                          const isSelected = selectedSubmission?.id === sub.id;
                          const isGraded = sub.score !== null && sub.score !== undefined;
                          return (
                            <button
                              key={sub.id}
                              type="button"
                              onClick={() => switchSelectedSubmission(sub.id, true)}
                              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: "var(--sp-chip)",
                                      boxShadow: "inset 3px 0 0 #FFBE38",
                                    }
                                  : undefined
                              }
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span
                                  className="w-9 h-9 rounded-full border flex items-center justify-center text-[12px] font-bold shrink-0"
                                  style={{
                                    backgroundColor: "var(--sp-bg)",
                                    borderColor: "var(--sp-line)",
                                  }}
                                >
                                  {getInitials(sub.student.name)}
                                </span>
                                <div className="min-w-0">
                                  <p
                                    dir="auto"
                                    className="text-[14.5px] font-semibold text-[var(--sp-ink)] truncate"
                                  >
                                    {sub.student.name}
                                  </p>
                                  <p className="text-[12px] text-[var(--sp-muted)] truncate">
                                    {formatSubTimestamp(sub.submittedAt)}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold shrink-0 ${
                                  isGraded
                                    ? "text-emerald-500 dark:text-[#5CDBB5]"
                                    : "text-[#946000] dark:text-[#FFBE38]"
                                }`}
                              >
                                {isGraded ? (
                                  <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    <span>Graded</span>
                                  </>
                                ) : (
                                  <>
                                    <Clock className="w-4 h-4" />
                                    <span>To grade</span>
                                  </>
                                )}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </section>

                  {/* Right Column: Grading Workspace (Screens 02 & 11) */}
                  <section
                    aria-label="Submission grading editor"
                    className={`space-y-4 ${
                      mobileView === "QUEUE" ? "hidden lg:block" : "block"
                    }`}
                  >
                    {/* Mobile Back + Counter Strip (Screen 11) */}
                    {selectedSubmission && (
                      <div className="lg:hidden flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              hasUnsavedGrade &&
                              !window.confirm("Discard unsaved grade edits and return to queue?")
                            ) {
                              return;
                            }
                            setMobileView("QUEUE");
                          }}
                          className="min-h-[42px] inline-flex items-center gap-1.5 text-[15px] font-semibold cursor-pointer"
                        >
                          <ChevronLeft className="w-5 h-5" />
                          <span>Submissions</span>
                        </button>

                        <div className="flex items-center gap-2.5">
                          <span className="text-[13.5px] text-[var(--sp-muted)]">
                            {selectedIndexInQueue >= 0 ? selectedIndexInQueue + 1 : 1} of{" "}
                            {filteredQueue.length}
                          </span>
                          <button
                            type="button"
                            disabled={
                              selectedIndexInQueue < 0 ||
                              selectedIndexInQueue + 1 >= filteredQueue.length
                            }
                            onClick={() => {
                              const next = filteredQueue[selectedIndexInQueue + 1];
                              if (next) switchSelectedSubmission(next.id, true);
                            }}
                            aria-label="Next submission"
                            className="w-10 h-10 rounded-[10px] border flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            style={{
                              backgroundColor: "var(--sp-panel)",
                              borderColor: "var(--sp-line)",
                            }}
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    {selectedSubmission ? (
                      <div
                        className="rounded-[15px] border p-5 sm:p-6 space-y-5"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        {/* Student Header + Prev/Next */}
                        <div
                          className="flex items-center justify-between gap-4 pb-4 border-b"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span
                              className="w-11 h-11 rounded-full border flex items-center justify-center text-[14px] font-bold shrink-0"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              {getInitials(selectedSubmission.student.name)}
                            </span>
                            <div className="min-w-0">
                              <h3
                                dir="auto"
                                className="text-[19px] font-bold leading-tight truncate"
                              >
                                {selectedSubmission.student.name}
                              </h3>
                              <p className="text-[13px] text-[var(--sp-muted)] mt-0.5">
                                Submitted {formatSubTimestamp(selectedSubmission.submittedAt)}
                              </p>
                            </div>
                          </div>

                          <div className="hidden sm:flex items-center gap-2 shrink-0">
                            <span className="text-[13.5px] text-[var(--sp-muted)] mr-1">
                              {selectedIndexInQueue >= 0 ? selectedIndexInQueue + 1 : 1} of{" "}
                              {filteredQueue.length}
                            </span>
                            <button
                              type="button"
                              disabled={selectedIndexInQueue <= 0}
                              onClick={() => {
                                const prev = filteredQueue[selectedIndexInQueue - 1];
                                if (prev) switchSelectedSubmission(prev.id);
                              }}
                              aria-label="Previous submission"
                              className="w-9 h-9 rounded-[9px] border flex items-center justify-center hover:border-[#FFBE38] disabled:opacity-40 cursor-pointer"
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={
                                selectedIndexInQueue < 0 ||
                                selectedIndexInQueue + 1 >= filteredQueue.length
                              }
                              onClick={() => {
                                const next = filteredQueue[selectedIndexInQueue + 1];
                                if (next) switchSelectedSubmission(next.id);
                              }}
                              aria-label="Next submission"
                              className="w-9 h-9 rounded-[9px] border flex items-center justify-center hover:border-[#FFBE38] disabled:opacity-40 cursor-pointer"
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* External Student Solution Link Card */}
                        <div
                          className="rounded-[12px] border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          style={{
                            backgroundColor: "var(--sp-bg)",
                            borderColor: "var(--sp-line)",
                          }}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-10 h-10 rounded-[10px] border flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: "var(--sp-panel)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              <FolderOpen className="w-5 h-5 text-[#7ABFFF]" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14.5px] font-semibold">
                                Student solution
                              </p>
                              <p className="text-[12.5px] text-[var(--sp-muted)] truncate">
                                {getHostLabel(selectedSubmission.solutionLink)}
                              </p>
                            </div>
                          </div>

                          <a
                            href={selectedSubmission.solutionLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[42px] px-4 rounded-[10px] border inline-flex items-center justify-center gap-2 text-[13.5px] font-semibold hover:border-[#FFBE38] transition-colors shrink-0"
                            style={{
                              backgroundColor: "var(--sp-panel)",
                              borderColor: "var(--sp-line)",
                              color: "var(--sp-ink)",
                            }}
                          >
                            <ExternalLink className="w-4 h-4" />
                            <span>Open submission</span>
                          </a>
                        </div>

                        {selectedSubmission.notes && (
                          <div
                            className="rounded-[11px] border px-4 py-3 text-[13.5px]"
                            style={{
                              backgroundColor: "var(--sp-bg)",
                              borderColor: "var(--sp-line)",
                            }}
                          >
                            <span className="text-[11.5px] font-bold uppercase tracking-wider text-[var(--sp-muted)] block mb-1">
                              Student note
                            </span>
                            <p dir="auto" className="text-[var(--sp-ink)]">
                              {selectedSubmission.notes}
                            </p>
                          </div>
                        )}

                        {gradeNotice && (
                          <div className="rounded-[10px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-[13.5px] text-emerald-500 dark:text-[#5CDBB5] flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{gradeNotice}</span>
                          </div>
                        )}

                        {gradeError && (
                          <div className="rounded-[10px] border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-[13.5px] text-rose-400 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>{gradeError}</span>
                          </div>
                        )}

                        {/* Score Input */}
                        <div>
                          <label
                            htmlFor="grade-score-input"
                            className="block text-[14px] font-semibold mb-2"
                          >
                            Score
                          </label>
                          <div className="relative max-w-[240px]">
                            <input
                              id="grade-score-input"
                              type="number"
                              min={0}
                              max={task.maxScore}
                              step="any"
                              value={draftScore}
                              onChange={(e) => {
                                setDraftScore(e.target.value);
                                setGradeError(null);
                              }}
                              placeholder="0"
                              className="w-full min-h-[48px] rounded-[11px] border pl-4 pr-16 text-[17px] font-bold focus:outline-none focus:border-[#FFBE38]"
                              style={{
                                backgroundColor: "var(--sp-bg)",
                                borderColor: "#FFBE38",
                                color: "var(--sp-ink)",
                              }}
                            />
                            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[14px] font-medium text-[var(--sp-muted)] select-none">
                              / {task.maxScore}
                            </span>
                          </div>
                        </div>

                        {/* Feedback Textarea */}
                        <div>
                          <label
                            htmlFor="grade-feedback-input"
                            className="block text-[14px] font-semibold mb-2"
                          >
                            Feedback
                          </label>
                          <textarea
                            id="grade-feedback-input"
                            rows={4}
                            dir="auto"
                            value={draftFeedback}
                            onChange={(e) => setDraftFeedback(e.target.value)}
                            placeholder="Write actionable feedback for the student..."
                            className="w-full rounded-[11px] border p-3.5 text-[14.5px] leading-relaxed focus:outline-none focus:border-[#FFBE38]"
                            style={{
                              backgroundColor: "var(--sp-bg)",
                              borderColor: "var(--sp-line)",
                              color: "var(--sp-ink)",
                            }}
                          />
                        </div>

                        {/* Mobile Inline Progress Bar (Screen 11) */}
                        <div className="lg:hidden space-y-2 pt-1">
                          <p className="text-[13px] text-[var(--sp-muted)]">
                            {gradedCount} of {submissions.length} submissions graded
                          </p>
                          <div
                            className="h-[6px] w-full rounded-full overflow-hidden"
                            style={{ backgroundColor: "var(--sp-line)" }}
                          >
                            <div
                              className="h-full rounded-full bg-[#FFBE38]"
                              style={{ width: `${gradedPct}%` }}
                            />
                          </div>
                        </div>

                        {/* Desktop Save Footer */}
                        <div
                          className="hidden sm:flex items-center justify-between gap-4 pt-3 border-t"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <span className="text-[13px] text-[var(--sp-muted)]">
                            Scores must be between 0 and {task.maxScore}.
                          </span>

                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              disabled={savingGrade}
                              onClick={() => handleSaveGrade(false)}
                              className="min-h-[44px] px-5 rounded-[10px] border text-[14px] font-semibold hover:border-[#FFBE38] cursor-pointer disabled:opacity-50"
                              style={{
                                borderColor: "var(--sp-line)",
                                color: "var(--sp-ink)",
                              }}
                            >
                              {savingGrade ? "Saving..." : "Save grade"}
                            </button>

                            <button
                              type="button"
                              disabled={savingGrade}
                              onClick={() => handleSaveGrade(true)}
                              className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                              style={{ color: "#061321" }}
                            >
                              <Check className="w-4 h-4" />
                              <span>
                                {selectedIndexInQueue >= 0 &&
                                selectedIndexInQueue + 1 < filteredQueue.length
                                  ? "Save & next"
                                  : "Save & finish"}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        className="rounded-[15px] border p-12 text-center text-[14.5px] text-[var(--sp-muted)]"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        Select a student from the submissions list to begin grading.
                      </div>
                    )}

                    {/* Mobile Sticky Grading Save Bar (Screen 11) */}
                    {selectedSubmission && mobileView === "DETAIL" && (
                      <div
                        className="sm:hidden fixed bottom-[64px] left-0 right-0 z-40 border-t px-4 py-3 flex items-center justify-between gap-3"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <button
                          type="button"
                          disabled={savingGrade}
                          onClick={() => handleSaveGrade(false)}
                          className="min-h-[44px] px-4 rounded-[10px] border text-[14px] font-semibold cursor-pointer disabled:opacity-50"
                          style={{ borderColor: "var(--sp-line)", color: "var(--sp-ink)" }}
                        >
                          Save grade
                        </button>
                        <button
                          type="button"
                          disabled={savingGrade}
                          onClick={() => handleSaveGrade(true)}
                          className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                          style={{ color: "#061321" }}
                        >
                          <Check className="w-4 h-4" />
                          <span>Save &amp; next</span>
                        </button>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Task Details Modal */}
      {showTaskDetails && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-details-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowTaskDetails(false)}
        >
          <div
            className="w-full max-w-xl rounded-[16px] border p-6 space-y-5 shadow-2xl max-h-[88vh] overflow-y-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-start justify-between gap-3 pb-3 border-b"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] block">
                  {task.track?.name}
                </span>
                <h3
                  id="task-details-modal-title"
                  dir="auto"
                  className="text-[20px] font-bold mt-1"
                >
                  {task.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTaskDetails(false)}
                aria-label="Close task details"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[13.5px] text-[var(--sp-muted)]">
              <span>Due: {formatDueCompact(task.deadline)}</span>
              <span>•</span>
              <span>Max score: {task.maxScore} points</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                {isLocked ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Closed
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-emerald-400" /> Open
                  </>
                )}
              </span>
            </div>

            <div
              className="rounded-[12px] border p-4 text-[14px] leading-relaxed whitespace-pre-line"
              style={{
                backgroundColor: "var(--sp-bg)",
                borderColor: "var(--sp-line)",
              }}
              dir="auto"
            >
              {task.description}
            </div>

            {task.materialsLink && (
              <a
                href={task.materialsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#7ABFFF] hover:underline"
              >
                <FolderOpen className="w-4 h-4" />
                <span>Open starter kit / guidelines</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowTaskDetails(false)}
                className="min-h-[42px] px-5 rounded-[10px] border text-[14px] font-semibold cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
