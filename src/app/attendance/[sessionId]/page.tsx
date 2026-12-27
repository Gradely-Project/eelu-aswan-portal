"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import QRCode from "qrcode";
import { exportToCSV } from "@/lib/exportCsv";
import {
  GraduationCap,
  Calendar,
  Clock,
  MapPin,
  QrCode,
  Download,
  Search,
  ListChecks,
  CheckCircle2,
  FileCheck2,
  MinusCircle,
  CircleDashed,
  MessageSquarePlus,
  MessageSquareText,
  Check,
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  X,
  RefreshCw,
  Timer,
  AlertTriangle,
  KeyRound,
  Maximize2,
} from "lucide-react";

type AttendanceStatus = "PRESENT" | "LATE" | "EXCUSED" | "ABSENT" | "NOT_RECORDED";

interface StudentAttendance {
  student: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    college: string | null;
    academicYear: string | null;
    universityId?: string | null;
  };
  status: AttendanceStatus;
  isMarked: boolean;
  notes: string;
  verificationMethod?: string | null;
  verifiedBy?: string | null;
  markedAt?: string | null;
}

interface SessionData {
  id: string;
  title: string;
  date: string;
  time: string | null;
  location?: string | null;
  trackId: string;
  checkInCode: string | null;
  codeExpiresAt: string | null;
  track: { id: string; name: string };
}

function getInitials(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "ST";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function formatSessionDate(ymd: string): string {
  const m = (ymd || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  return ymd || "—";
}

function formatCheckInTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

function formatVerificationLabel(row: StudentAttendance): string {
  if (!row.isMarked || row.status === "NOT_RECORDED") return "—";
  if (row.verificationMethod === "QR_CODE") return "QR scan";
  const verifier = (row.verifiedBy || "").replace(/\s*\([^)]*\)/g, "").trim();
  if (verifier && verifier !== "Staff" && verifier !== "Staff / Instructor") {
    return `Manual · ${verifier}`;
  }
  return "Manual";
}

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; colorClass: string; borderColor: string }
> = {
  PRESENT: {
    label: "Present",
    colorClass: "text-emerald-500 dark:text-[#5CDBB5]",
    borderColor: "rgba(92, 219, 181, 0.35)",
  },
  LATE: {
    label: "Late",
    colorClass: "text-[#946000] dark:text-[#FFBE38]",
    borderColor: "rgba(255, 190, 56, 0.35)",
  },
  EXCUSED: {
    label: "Excused",
    colorClass: "text-sky-600 dark:text-[#7ABFFF]",
    borderColor: "rgba(122, 191, 255, 0.35)",
  },
  ABSENT: {
    label: "Absent",
    colorClass: "text-rose-500 dark:text-[#FF9789]",
    borderColor: "rgba(255, 151, 137, 0.35)",
  },
  NOT_RECORDED: {
    label: "Unmarked",
    colorClass: "text-[var(--sp-muted)]",
    borderColor: "var(--sp-line)",
  },
};

function StatusIcon({ status }: { status: AttendanceStatus }) {
  const cls = `w-4 h-4 shrink-0 ${STATUS_META[status].colorClass}`;
  if (status === "PRESENT") return <CheckCircle2 className={cls} />;
  if (status === "LATE") return <Clock className={cls} />;
  if (status === "EXCUSED") return <FileCheck2 className={cls} />;
  if (status === "ABSENT") return <MinusCircle className={cls} />;
  return <CircleDashed className={cls} />;
}

export default function ClassroomAttendanceSessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [session, setSession] = useState<SessionData | null>(null);
  const [serverStudents, setServerStudents] = useState<StudentAttendance[]>([]);
  const [stagedEdits, setStagedEdits] = useState<
    Record<string, { status: AttendanceStatus; notes: string }>
  >({});

  const [userRole, setUserRole] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("eelu_user_role") || "STUDENT";
    }
    return "STUDENT";
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<"ALL" | AttendanceStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Note Editor Modal
  const [noteTargetId, setNoteTargetId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");

  // Bulk Actions Modal (Screen 03b)
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<"PRESENT" | "ABSENT" | "LATE" | "EXCUSED">("PRESENT");
  const [bulkScope, setBulkScope] = useState<"UNMARKED" | "ALL">("UNMARKED");

  // Dynamic Check-In Code & QR Modal (code hidden until explicitly revealed)
  const [showQrModal, setShowQrModal] = useState(false);
  const [showExpandedQr, setShowExpandedQr] = useState(false);
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number>(15);
  const [isAutoRotating, setIsAutoRotating] = useState<boolean>(true);
  const [showLockConfirmModal, setShowLockConfirmModal] = useState(false);

  // Student Self Check-in State
  const [studentCodeInput, setStudentCodeInput] = useState("");
  const [verifyingCode, setVerifyingCode] = useState(false);

  const fetchAttendance = useCallback(async () => {
    if (!sessionId) return;
    try {
      const [meRes, res] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }),
        fetch(`/api/attendance?sessionId=${encodeURIComponent(sessionId)}`, { cache: "no-store" }),
      ]);
      const meData = await meRes.json().catch(() => ({}));
      if (meData.user?.role) setUserRole(meData.user.role);

      const data = await res.json();
      if (res.ok) {
        setSession(data.session);
        setServerStudents(data.students || []);
        if (
          data.session?.checkInCode &&
          (!data.session.codeExpiresAt ||
            new Date(data.session.codeExpiresAt).getTime() > Date.now())
        ) {
          setActiveCode(data.session.checkInCode);
        }
      } else {
        setError(data.error || "Failed to load session attendance.");
      }
    } catch {
      setError("Server connection error.");
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  const verifyCodeDirect = useCallback(
    async (codeToVerify: string) => {
      setVerifyingCode(true);
      setError(null);
      setSuccess(null);
      try {
        const res = await fetch("/api/attendance/check-in", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "VERIFY",
            sessionId,
            code: codeToVerify.trim(),
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setSuccess(data.message || "Attendance recorded successfully!");
          setStudentCodeInput("");
          await fetchAttendance();
        } else {
          setError(data.error || "Invalid or expired check-in code.");
        }
      } catch {
        setError("Network error while verifying check-in code.");
      } finally {
        setVerifyingCode(false);
      }
    },
    [sessionId, fetchAttendance]
  );

  useEffect(() => {
    fetchAttendance();
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const codeParam = urlParams.get("code");
      if (codeParam) {
        setStudentCodeInput(codeParam);
        verifyCodeDirect(codeParam);
      }
    }
  }, [fetchAttendance, verifyCodeDirect]);

  // Merge server state with staged local edits so concurrent QR check-ins stay intact for untouched students
  const students = useMemo<StudentAttendance[]>(() => {
    return serverStudents.map((row) => {
      const edit = stagedEdits[row.student.id];
      if (!edit) return row;
      return {
        ...row,
        status: edit.status,
        notes: edit.notes,
        isMarked: edit.status !== "NOT_RECORDED",
      };
    });
  }, [serverStudents, stagedEdits]);

  const dirtyStudentIds = useMemo(() => {
    const serverMap = new Map(serverStudents.map((s) => [s.student.id, s]));
    return Object.keys(stagedEdits).filter((id) => {
      const orig = serverMap.get(id);
      const edit = stagedEdits[id];
      if (!orig || !edit) return false;
      return orig.status !== edit.status || (orig.notes || "") !== (edit.notes || "");
    });
  }, [serverStudents, stagedEdits]);

  const dirtyCount = dirtyStudentIds.length;

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyCount > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirtyCount]);

  // Generate QR image ONLY while QR modal is explicitly open
  useEffect(() => {
    if (!showQrModal || !activeCode) return;
    const checkInUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/attendance/${sessionId}?code=${activeCode}`
        : `CODE:${activeCode}`;

    QRCode.toDataURL(checkInUrl, {
      width: 280,
      margin: 1,
      color: { dark: "#07172A", light: "#FFFFFF" },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [showQrModal, activeCode, sessionId]);

  const handleGenerateCode = useCallback(
    async (silent = false) => {
      if (!silent) setGeneratingCode(true);
      try {
        const res = await fetch("/api/attendance/check-in", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "GENERATE", sessionId }),
        });
        const data = await res.json();
        if (res.ok && data.code) {
          setActiveCode(data.code);
          setTimeLeft(15);
          setSession((prev) =>
            prev
              ? {
                  ...prev,
                  checkInCode: data.code,
                  codeExpiresAt: data.expiresAt || null,
                }
              : prev
          );
          if (!silent) setShowQrModal(true);
        } else if (!silent) {
          setError(data.error || "Failed to generate check-in code.");
        }
      } catch {
        if (!silent) setError("Network error while opening QR broadcast.");
      } finally {
        if (!silent) setGeneratingCode(false);
      }
    },
    [sessionId]
  );

  // 15s auto-rotation while QR broadcast is open
  useEffect(() => {
    if (!showQrModal || !isAutoRotating) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleGenerateCode(true);
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [showQrModal, isAutoRotating, handleGenerateCode]);

  // Live check-in polling while QR modal is open (preserves any staged manual edits!)
  useEffect(() => {
    if (!showQrModal) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/attendance?sessionId=${encodeURIComponent(sessionId)}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (res.ok && data.students) {
          setServerStudents(data.students);
        }
      } catch {}
    }, 4000);
    return () => clearInterval(interval);
  }, [showQrModal, sessionId]);

  const stageChange = (studentId: string, patch: Partial<{ status: AttendanceStatus; notes: string }>) => {
    const current = students.find((s) => s.student.id === studentId);
    if (!current) return;
    setStagedEdits((prev) => ({
      ...prev,
      [studentId]: {
        status: patch.status !== undefined ? patch.status : current.status,
        notes: patch.notes !== undefined ? patch.notes : current.notes,
      },
    }));
  };

  const handleApplyBulk = () => {
    const targets =
      bulkScope === "UNMARKED"
        ? students.filter((s) => s.status === "NOT_RECORDED")
        : students;

    if (targets.length === 0) {
      setShowBulkModal(false);
      return;
    }

    setStagedEdits((prev) => {
      const next = { ...prev };
      for (const row of targets) {
        next[row.student.id] = {
          status: bulkStatus,
          notes: row.notes || "",
        };
      }
      return next;
    });
    setShowBulkModal(false);
  };

  const handleSaveAttendance = async (overrideIds?: string[]) => {
    if (saving) return;
    const idsToSave = overrideIds || dirtyStudentIds;
    const recordsToSubmit = students
      .filter((s) => idsToSave.includes(s.student.id) && s.status !== "NOT_RECORDED")
      .map((s) => ({
        studentId: s.student.id,
        status: s.status,
        notes: s.notes,
      }));

    if (recordsToSubmit.length === 0) {
      setStagedEdits({});
      return;
    }

    setSaving(true);
    setSuccess(null);
    setError(null);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, records: recordsToSubmit }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save attendance. Your changes were kept.");
      } else {
        setStagedEdits({});
        setSuccess(data.message || "Attendance saved and leaderboard points updated.");
        await fetchAttendance();
      }
    } catch {
      setError("Network error while saving attendance. Your changes were kept.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmCloseBroadcast = async () => {
    const unmarked = students.filter((s) => s.status === "NOT_RECORDED");
    const ids = unmarked.map((s) => s.student.id);
    setShowLockConfirmModal(false);
    setShowQrModal(false);
    setActiveCode(null);

    if (ids.length > 0) {
      const records = unmarked.map((s) => ({
        studentId: s.student.id,
        status: "ABSENT",
        notes: s.notes,
      }));
      setSaving(true);
      try {
        const res = await fetch("/api/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, records }),
        });
        if (res.ok) {
          setSuccess(`Broadcast closed and ${ids.length} unmarked student(s) marked Absent.`);
          await fetchAttendance();
        }
      } finally {
        setSaving(false);
      }
    }
  };

  const handleExportCSV = () => {
    if (!session) return;
    const headers = [
      "#",
      "Student Name",
      "Email",
      "Faculty",
      "Academic Year",
      "Attendance Status",
      "Check-In Time",
      "Verification Method",
      "Verified By",
      "Notes",
      "Session",
      "Track",
      "Date",
    ];
    const rows = students.map((s, idx) => [
      idx + 1,
      s.student.name,
      s.student.email,
      s.student.college || "-",
      s.student.academicYear || "-",
      s.status,
      s.status === "PRESENT" || s.status === "LATE" ? formatCheckInTime(s.markedAt) : "-",
      s.verificationMethod || (s.isMarked ? "MANUAL" : "UNMARKED"),
      s.verifiedBy || "-",
      s.notes || "-",
      session.title,
      session.track?.name || "-",
      session.date,
    ]);
    exportToCSV(`Attendance_${session.track?.name || "Track"}_${session.title}`, headers, rows);
  };

  const isStaff = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR", "INSTRUCTOR"].includes(userRole);
  const isCheckInOpen = Boolean(
    session?.checkInCode &&
      (!session.codeExpiresAt || new Date(session.codeExpiresAt).getTime() > Date.now())
  );

  const counts = useMemo(() => {
    let present = 0;
    let late = 0;
    let excused = 0;
    let absent = 0;
    let unmarked = 0;
    for (const s of students) {
      if (s.status === "PRESENT") present++;
      else if (s.status === "LATE") late++;
      else if (s.status === "EXCUSED") excused++;
      else if (s.status === "ABSENT") absent++;
      else unmarked++;
    }
    return { total: students.length, present, late, excused, absent, unmarked };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((row) => {
      if (statusFilter !== "ALL" && row.status !== statusFilter) return false;
      if (q) {
        const hit =
          row.student.name?.toLowerCase().includes(q) ||
          row.student.email?.toLowerCase().includes(q) ||
          (row.student.universityId || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [students, statusFilter, searchQuery]);

  const recordedCount = counts.total - counts.unmarked;
  const bulkAffectedCount = bulkScope === "UNMARKED" ? counts.unmarked : counts.total;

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

      <main className="flex-1 w-full min-w-0 pb-28">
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
              <span>ATTENDANCE / {session?.track?.name || "SESSION"}</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.3vw,2.7rem)] font-extrabold leading-[1.08] tracking-[-0.028em]">
              Session{" "}
              <span className="att-banner-accent" style={{ color: "#FFBE38" }}>
                attendance
              </span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6 space-y-5">
          {/* Back Path */}
          <div>
            <button
              type="button"
              onClick={() => {
                if (
                  dirtyCount > 0 &&
                  !window.confirm("You have unsaved attendance changes. Discard and go back?")
                ) {
                  return;
                }
                router.push("/attendance");
              }}
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to classroom attendance</span>
            </button>
          </div>

          {/* Feedback / Error Alerts */}
          {success && (
            <div className="rounded-[12px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-[13.5px] text-emerald-500 dark:text-[#5CDBB5] flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {success}
              </span>
              <button type="button" onClick={() => setSuccess(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-400 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </span>
              <button type="button" onClick={() => setError(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {loading ? (
            <div
              className="h-64 rounded-[15px] animate-pulse"
              style={{ backgroundColor: "var(--sp-panel)" }}
            />
          ) : !session ? (
            <div
              className="rounded-[15px] border p-10 text-center text-[var(--sp-muted)]"
              style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
            >
              Session not found.
            </div>
          ) : !isStaff ? (
            /* STUDENT SELF CHECK-IN VIEW */
            <section
              className="rounded-[15px] border p-6 max-w-xl space-y-5"
              style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
            >
              <div>
                <h2 className="text-[20px] font-bold">{session.title}</h2>
                <p className="text-[13.5px] text-[var(--sp-muted)] mt-1">
                  {formatSessionDate(session.date)}
                  {session.time ? ` · ${session.time}` : ""}
                  {session.location ? ` · ${session.location}` : ""}
                </p>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  verifyCodeDirect(studentCodeInput);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[13.5px] font-semibold mb-2">
                    Enter 6-digit classroom check-in code
                  </label>
                  <input
                    type="text"
                    required
                    value={studentCodeInput}
                    onChange={(e) => setStudentCodeInput(e.target.value)}
                    placeholder="e.g. 482910"
                    className="w-full min-h-[48px] rounded-[11px] border px-4 text-[18px] font-mono tracking-widest focus:outline-none focus:border-[#FFBE38]"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
                <button
                  type="submit"
                  disabled={verifyingCode}
                  className="min-h-[44px] px-6 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {verifyingCode ? "Verifying..." : "Confirm attendance"}
                </button>
              </form>
            </section>
          ) : (
            /* STAFF SESSION ATTENDANCE REGISTER (Screens 03, 03b, 12) */
            <>
              {/* Session Header Row */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="min-w-0">
                  <h2 dir="auto" className="text-[23px] sm:text-[26px] font-bold tracking-[-0.02em]">
                    {session.title}
                  </h2>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-[var(--sp-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" />
                      {formatSessionDate(session.date)}
                    </span>
                    {session.time && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        {session.time}
                      </span>
                    )}
                    {session.location && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4" />
                        {session.location}
                      </span>
                    )}
                    <span>{counts.total} enrolled</span>
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {isCheckInOpen && (
                    <span className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-emerald-500 dark:text-[#5CDBB5] mr-1">
                      <span className="w-2 h-2 rounded-full bg-current" />
                      <span>Check-in open</span>
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={generatingCode}
                    onClick={() => handleGenerateCode(false)}
                    className="min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-semibold inline-flex items-center gap-2 hover:border-[#FFBE38] transition-colors cursor-pointer disabled:opacity-50"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <QrCode className="w-4 h-4" />
                    <span>{generatingCode ? "Opening..." : "Show QR & code"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className="min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-semibold inline-flex items-center gap-2 hover:border-[#FFBE38] transition-colors cursor-pointer"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <Download className="w-4 h-4" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              {/* Filter Tabs + Search + Bulk Actions Row */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Desktop Filter Tabs */}
                <div
                  role="tablist"
                  aria-label="Filter register by attendance status"
                  className="hidden sm:flex items-center flex-wrap gap-5 text-[14.5px]"
                >
                  {(
                    [
                      { id: "ALL", label: "All", count: counts.total },
                      { id: "PRESENT", label: "Present", count: counts.present },
                      { id: "LATE", label: "Late", count: counts.late },
                      { id: "EXCUSED", label: "Excused", count: counts.excused },
                      { id: "ABSENT", label: "Absent", count: counts.absent },
                      { id: "NOT_RECORDED", label: "Unmarked", count: counts.unmarked },
                    ] as const
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setStatusFilter(tab.id)}
                        className={`relative pb-2.5 whitespace-nowrap cursor-pointer transition-colors ${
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

                {/* Search + Mobile Filter Select + Bulk Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 sm:flex-none sm:w-[230px]">
                    <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name or ID"
                      aria-label="Search students in register"
                      className="w-full min-h-[42px] rounded-[10px] border pl-10 pr-3 text-[13.5px] focus:outline-none focus:border-[#FFBE38]"
                      style={{
                        backgroundColor: "var(--sp-panel)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>

                  {/* Mobile compact status filter */}
                  <select
                    aria-label="Filter register by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as any)}
                    className="sm:hidden min-h-[42px] rounded-[10px] border px-3 text-[13.5px] font-semibold"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <option value="ALL">All {counts.total}</option>
                    <option value="PRESENT">Present {counts.present}</option>
                    <option value="LATE">Late {counts.late}</option>
                    <option value="EXCUSED">Excused {counts.excused}</option>
                    <option value="ABSENT">Absent {counts.absent}</option>
                    <option value="NOT_RECORDED">Unmarked {counts.unmarked}</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => {
                      setBulkScope(counts.unmarked > 0 ? "UNMARKED" : "ALL");
                      setBulkStatus("PRESENT");
                      setShowBulkModal(true);
                    }}
                    className="min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-semibold inline-flex items-center gap-2 hover:border-[#FFBE38] cursor-pointer whitespace-nowrap"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <ListChecks className="w-4 h-4" />
                    <span>Bulk actions</span>
                  </button>
                </div>
              </div>

              {/* Desktop Full-Width Register Table (Screen 03) */}
              <div
                className="hidden md:block rounded-[15px] border overflow-hidden"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <table className="w-full text-left border-collapse">
                  <thead className="att-thead">
                    <tr
                      className="border-b text-[13px] font-semibold"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <th className="py-3.5 pl-6 pr-4">Student</th>
                      <th className="py-3.5 px-4">Faculty &amp; year</th>
                      <th className="py-3.5 px-4">Attendance</th>
                      <th className="py-3.5 px-4">Check-in time</th>
                      <th className="py-3.5 px-4">Verified by</th>
                      <th className="py-3.5 pl-4 pr-6 text-right">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-[14px] text-[var(--sp-muted)]">
                          No students match this filter.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((row, idx) => {
                        const isLast = idx === filteredStudents.length - 1;
                        const isDirty = dirtyStudentIds.includes(row.student.id);
                        // Truthful check-in time: NEVER show arrival time for ABSENT/EXCUSED/UNMARKED
                        const arrivalDisplay =
                          row.status === "PRESENT" || row.status === "LATE"
                            ? formatCheckInTime(row.markedAt)
                            : "—";

                        return (
                          <tr
                            key={row.student.id}
                            className={`transition-colors hover:bg-white/[0.025] ${
                              !isLast ? "border-b" : ""
                            }`}
                            style={{
                              borderColor: "var(--sp-line)",
                              boxShadow: isDirty ? "inset 3px 0 0 #FFBE38" : undefined,
                            }}
                          >
                            {/* Student */}
                            <td className="py-3.5 pl-6 pr-4">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <span
                                  className="w-[38px] h-[38px] rounded-full border flex items-center justify-center text-[12.5px] font-bold shrink-0"
                                  style={{
                                    backgroundColor: "var(--sp-chip)",
                                    borderColor: "var(--sp-line)",
                                  }}
                                >
                                  {getInitials(row.student.name)}
                                </span>
                                <div className="min-w-0">
                                  <p dir="auto" className="text-[15px] font-semibold truncate">
                                    {row.student.name}
                                  </p>
                                  <p className="text-[12px] text-[var(--sp-muted)] truncate">
                                    {row.student.universityId
                                      ? `ID ${row.student.universityId}`
                                      : row.student.email}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Faculty & Year */}
                            <td className="py-3.5 px-4">
                              <p className="text-[14px] font-medium">
                                {row.student.college || "—"}
                              </p>
                              {row.student.academicYear && (
                                <p className="text-[12px] text-[var(--sp-muted)]">
                                  {row.student.academicYear}
                                </p>
                              )}
                            </td>

                            {/* Single Accessible Status Picker */}
                            <td className="py-3.5 px-4">
                              <div className="relative inline-flex items-center w-[154px]">
                                <span className="absolute left-3 pointer-events-none">
                                  <StatusIcon status={row.status} />
                                </span>
                                <select
                                  aria-label={`Attendance status for ${row.student.name}`}
                                  value={row.status}
                                  onChange={(e) =>
                                    stageChange(row.student.id, {
                                      status: e.target.value as AttendanceStatus,
                                    })
                                  }
                                  className={`w-full appearance-none min-h-[40px] rounded-[9px] border pl-9 pr-8 text-[13.5px] font-semibold focus:outline-none focus:border-[#FFBE38] cursor-pointer ${
                                    STATUS_META[row.status].colorClass
                                  }`}
                                  style={{
                                    backgroundColor: "var(--sp-bg)",
                                    borderColor: STATUS_META[row.status].borderColor,
                                  }}
                                >
                                  <option value="PRESENT">Present</option>
                                  <option value="LATE">Late</option>
                                  <option value="EXCUSED">Excused</option>
                                  <option value="ABSENT">Absent</option>
                                  <option value="NOT_RECORDED">Unmarked</option>
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-[var(--sp-muted)] absolute right-2.5 pointer-events-none" />
                              </div>
                            </td>

                            {/* Check-in time */}
                            <td className="py-3.5 px-4 text-[14px] text-[var(--sp-ink)] whitespace-nowrap">
                              {arrivalDisplay}
                            </td>

                            {/* Verified by */}
                            <td className="py-3.5 px-4 text-[13.5px] text-[var(--sp-muted)]">
                              {formatVerificationLabel(row)}
                            </td>

                            {/* Notes */}
                            <td className="py-3.5 pl-4 pr-6 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setNoteTargetId(row.student.id);
                                  setNoteDraft(row.notes || "");
                                }}
                                className="min-h-[36px] px-2.5 rounded-[8px] inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                              >
                                {row.notes ? (
                                  <>
                                    <MessageSquareText className="w-4 h-4 text-[#FFBE38]" />
                                    <span className="text-[var(--sp-ink)]">View note</span>
                                  </>
                                ) : (
                                  <>
                                    <MessageSquarePlus className="w-4 h-4" />
                                    <span>Add note</span>
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Student Attendance Cards (Screen 12) */}
              <div className="md:hidden space-y-3">
                {filteredStudents.length === 0 ? (
                  <div
                    className="rounded-[14px] border p-8 text-center text-[14px] text-[var(--sp-muted)]"
                    style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                  >
                    No students match this filter.
                  </div>
                ) : (
                  filteredStudents.map((row) => {
                    const arrivalDisplay =
                      row.status === "PRESENT" || row.status === "LATE"
                        ? formatCheckInTime(row.markedAt)
                        : "—";
                    const verif = formatVerificationLabel(row);

                    return (
                      <div
                        key={row.student.id}
                        className="rounded-[14px] border p-4 space-y-3"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <div className="flex items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-10 h-10 rounded-full border flex items-center justify-center text-[12.5px] font-bold shrink-0"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              {getInitials(row.student.name)}
                            </span>
                            <div className="min-w-0">
                              <p dir="auto" className="text-[15px] font-bold truncate">
                                {row.student.name}
                              </p>
                              <p className="text-[12.5px] text-[var(--sp-muted)] truncate">
                                {[row.student.college, row.student.academicYear]
                                  .filter(Boolean)
                                  .join(" · ") || "—"}
                              </p>
                            </div>
                          </div>

                          <div className="relative w-[132px] shrink-0">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                              <StatusIcon status={row.status} />
                            </span>
                            <select
                              aria-label={`Attendance status for ${row.student.name}`}
                              value={row.status}
                              onChange={(e) =>
                                stageChange(row.student.id, {
                                  status: e.target.value as AttendanceStatus,
                                })
                              }
                              className={`w-full appearance-none min-h-[40px] rounded-[9px] border pl-8 pr-7 text-[13px] font-semibold ${
                                STATUS_META[row.status].colorClass
                              }`}
                              style={{
                                backgroundColor: "var(--sp-bg)",
                                borderColor: STATUS_META[row.status].borderColor,
                              }}
                            >
                              <option value="PRESENT">Present</option>
                              <option value="LATE">Late</option>
                              <option value="EXCUSED">Excused</option>
                              <option value="ABSENT">Absent</option>
                              <option value="NOT_RECORDED">Unmarked</option>
                            </select>
                            <ChevronDown className="w-3.5 h-3.5 text-[var(--sp-muted)] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                          </div>
                        </div>

                        <div
                          className="pt-2.5 border-t flex items-center justify-between gap-2 text-[13px]"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <span className="text-[var(--sp-muted)] truncate">
                            {arrivalDisplay !== "—" ? `${arrivalDisplay} · ${verif}` : verif}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setNoteTargetId(row.student.id);
                              setNoteDraft(row.notes || "");
                            }}
                            className="inline-flex items-center gap-1.5 font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer shrink-0"
                          >
                            {row.notes ? (
                              <>
                                <MessageSquareText className="w-4 h-4 text-[#FFBE38]" />
                                <span className="text-[var(--sp-ink)]">View note</span>
                              </>
                            ) : (
                              <>
                                <MessageSquarePlus className="w-4 h-4" />
                                <span>Add note</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Sticky Bottom Save Attendance Bar (Screens 03 & 12) */}
              {dirtyCount > 0 && (
                <div className="fixed bottom-[64px] sm:bottom-5 left-0 right-0 z-40 px-4 pointer-events-none">
                  <div
                    className="pointer-events-auto max-w-[1360px] mx-auto rounded-[14px] border px-4 sm:px-6 py-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-3"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "rgba(255, 190, 56, 0.45)",
                    }}
                  >
                    <div className="flex items-center gap-2.5 text-[14px]">
                      <AlertCircle className="w-4 h-4 text-[#FFBE38] shrink-0" />
                      <span className="font-bold">
                        {dirtyCount} unsaved {dirtyCount === 1 ? "change" : "changes"}
                      </span>
                      <span className="hidden sm:inline text-[var(--sp-muted)]">
                        Leaderboard points update after saving.
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => setStagedEdits({})}
                        className="min-h-[42px] px-3.5 text-[13.5px] font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer disabled:opacity-50"
                      >
                        Discard changes
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleSaveAttendance()}
                        className="min-h-[42px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                        style={{ color: "#061321" }}
                      >
                        <Check className="w-4 h-4" />
                        <span>{saving ? "Saving..." : "Save attendance"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Bulk Actions Modal (Screen 03b) */}
      {showBulkModal && session && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bulk-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowBulkModal(false)}
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 space-y-5 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="bulk-modal-title" className="text-[20px] font-bold">
                  Update attendance
                </h3>
                <p className="text-[13.5px] text-[var(--sp-muted)] mt-0.5">
                  {session.title} · {counts.total} students
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                aria-label="Close bulk actions"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-[13.5px] font-semibold mb-2">Set status</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  <StatusIcon status={bulkStatus} />
                </span>
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as any)}
                  className={`w-full appearance-none min-h-[46px] rounded-[10px] border pl-10 pr-9 text-[14.5px] font-semibold ${STATUS_META[bulkStatus].colorClass}`}
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LATE">Late</option>
                  <option value="EXCUSED">Excused</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[var(--sp-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-[13.5px] font-semibold">Apply to</span>

              <button
                type="button"
                onClick={() => setBulkScope("UNMARKED")}
                className="w-full p-3.5 rounded-[11px] border text-left flex items-start gap-3 transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: bulkScope === "UNMARKED" ? "#FFBE38" : "var(--sp-line)",
                }}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    bulkScope === "UNMARKED" ? "border-[#FFBE38]" : "border-[var(--sp-muted)]"
                  }`}
                >
                  {bulkScope === "UNMARKED" && (
                    <span className="w-2 h-2 rounded-full bg-[#FFBE38]" />
                  )}
                </span>
                <div>
                  <p className="text-[14.5px] font-semibold">
                    Unmarked only · {counts.unmarked}{" "}
                    {counts.unmarked === 1 ? "student" : "students"}
                  </p>
                  <p className="text-[12.5px] text-[var(--sp-muted)] mt-0.5">
                    Keep all {recordedCount} recorded statuses.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setBulkScope("ALL")}
                className="w-full p-3.5 rounded-[11px] border text-left flex items-start gap-3 transition-colors cursor-pointer"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: bulkScope === "ALL" ? "#FFBE38" : "var(--sp-line)",
                }}
              >
                <span
                  className={`mt-0.5 w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    bulkScope === "ALL" ? "border-[#FFBE38]" : "border-[var(--sp-muted)]"
                  }`}
                >
                  {bulkScope === "ALL" && (
                    <span className="w-2 h-2 rounded-full bg-[#FFBE38]" />
                  )}
                </span>
                <div>
                  <p className="text-[14.5px] font-semibold">
                    Entire register · {counts.total} students
                  </p>
                  <p className="text-[12.5px] text-[var(--sp-muted)] mt-0.5">
                    Replace {recordedCount} recorded statuses.
                  </p>
                </div>
              </button>
            </div>

            <p className="text-[12.5px] text-[var(--sp-muted)] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Review your changes in the register before saving.</span>
            </p>

            <div className="pt-1 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="min-h-[44px] px-4 text-[14px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={bulkAffectedCount === 0}
                onClick={handleApplyBulk}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                style={{ color: "#061321" }}
              >
                <Check className="w-4 h-4" />
                <span>
                  Update {bulkAffectedCount}{" "}
                  {bulkAffectedCount === 1 ? "student" : "students"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Note Editor Modal */}
      {noteTargetId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit student attendance note"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setNoteTargetId(null)}
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold">
                Note for{" "}
                {students.find((s) => s.student.id === noteTargetId)?.student.name || "student"}
              </h3>
              <button
                type="button"
                onClick={() => setNoteTargetId(null)}
                className="p-1 text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={3}
              dir="auto"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Add excuse reason or instructor note..."
              className="w-full rounded-[10px] border p-3 text-[14px] focus:outline-none focus:border-[#FFBE38]"
              style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
            />
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setNoteTargetId(null)}
                className="min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-medium cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  stageChange(noteTargetId, { notes: noteDraft.trim() });
                  setNoteTargetId(null);
                }}
                className="min-h-[42px] px-5 rounded-[10px] bg-[#FFBE38] text-[13.5px] font-bold cursor-pointer"
                style={{ color: "#061321" }}
              >
                Stage note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live QR & Dynamic 6-Digit Code Projection Modal (Code hidden until opened) */}
      {showQrModal && session && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Live QR code check-in broadcast"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-lg rounded-[18px] border p-6 space-y-5 shadow-2xl text-center"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-[12.5px] font-bold uppercase tracking-wider text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live check-in broadcast
              </span>
              <button
                type="button"
                onClick={() => {
                  if (counts.unmarked > 0) setShowLockConfirmModal(true);
                  else {
                    setShowQrModal(false);
                    setActiveCode(null);
                  }
                }}
                aria-label="Close broadcast"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-[20px] font-bold">{session.title}</h3>
              <p className="text-[13px] text-[var(--sp-muted)] mt-0.5">
                Checked in: {counts.present + counts.late} / {counts.total} students
              </p>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowExpandedQr(true)}
                  className="bg-white p-4 rounded-[16px] shadow-lg cursor-zoom-in group relative"
                  title="Expand QR full-screen"
                >
                  <img
                    src={qrDataUrl}
                    alt="Session Check-In QR Code"
                    className="w-56 h-56 object-contain"
                  />
                  <span className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-[#061321]/85 text-white opacity-85 group-hover:opacity-100">
                    <Maximize2 className="w-4 h-4" />
                  </span>
                </button>
              </div>
            )}

            <div
              className="rounded-[13px] border p-4 flex items-center justify-between gap-4"
              style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
            >
              <div className="text-left">
                <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sp-muted)] block">
                  6-digit session code
                </span>
                <span className="text-[28px] font-extrabold font-mono tracking-[0.18em] text-[#FFBE38]">
                  {activeCode || "------"}
                </span>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--sp-muted)]">
                  <Timer className="w-4 h-4 text-[#FFBE38]" />
                  {isAutoRotating ? `${timeLeft}s` : "Paused"}
                </span>
                <div className="mt-1.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAutoRotating((v) => !v)}
                    className="px-2.5 py-1 rounded-lg border text-[12px] font-medium cursor-pointer"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    {isAutoRotating ? "Pause" : "Resume"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerateCode(true)}
                    className="p-1.5 rounded-lg border cursor-pointer"
                    style={{ borderColor: "var(--sp-line)" }}
                    title="Rotate code now"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowQrModal(false);
                  setActiveCode(null);
                }}
                className="min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-medium cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Hide without locking
              </button>
              <button
                type="button"
                onClick={() => {
                  if (counts.unmarked > 0) setShowLockConfirmModal(true);
                  else {
                    setShowQrModal(false);
                    setActiveCode(null);
                  }
                }}
                className="min-h-[42px] px-5 rounded-[10px] bg-[#FFBE38] text-[13.5px] font-bold cursor-pointer"
                style={{ color: "#061321" }}
              >
                Finish check-in
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Expanded QR Overlay */}
      {showExpandedQr && qrDataUrl && (
        <div
          className="fixed inset-0 z-[60] bg-[#061321]/95 flex flex-col items-center justify-center p-6 gap-5"
          onClick={() => setShowExpandedQr(false)}
        >
          <div className="bg-white p-6 rounded-[22px] shadow-2xl">
            <img
              src={qrDataUrl}
              alt="Expanded QR Code"
              className="w-[min(72vw,420px)] h-[min(72vw,420px)] object-contain"
            />
          </div>
          <div className="text-center">
            <p className="text-[36px] font-extrabold font-mono tracking-[0.22em] text-[#FFBE38]">
              {activeCode}
            </p>
            <p className="text-[14px] text-slate-300 mt-1">
              Rotates in {timeLeft}s · Tap anywhere to close
            </p>
          </div>
        </div>
      )}

      {/* Lock Broadcast Confirmation */}
      {showLockConfirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center gap-2.5 text-[#FFBE38]">
              <AlertTriangle className="w-5 h-5" />
              <h3 className="text-[18px] font-bold text-[var(--sp-ink)]">
                Mark remaining {counts.unmarked} student(s) absent?
              </h3>
            </div>
            <p className="text-[14px] text-[var(--sp-muted)]">
              You can either close the QR broadcast while keeping remaining students unmarked, or mark all {counts.unmarked} unmarked students as Absent now.
            </p>
            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowLockConfirmModal(false);
                  setShowQrModal(false);
                  setActiveCode(null);
                }}
                className="min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-medium cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Keep unmarked
              </button>
              <button
                type="button"
                onClick={handleConfirmCloseBroadcast}
                className="min-h-[42px] px-5 rounded-[10px] bg-rose-600 text-[13.5px] font-bold cursor-pointer"
                style={{ color: "#FFFFFF" }}
              >
                Mark absent &amp; close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
