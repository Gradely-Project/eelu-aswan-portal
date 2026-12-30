"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TopNav from "@/components/TopNav";
import StaffAttendanceHub from "@/components/StaffAttendanceHub";
import {
  fetchMeCached,
  fetchTracksSummaryCached,
  fetchWithRetry,
  getCachedUserSync,
} from "@/lib/clientCache";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  MinusCircle,
  Clock,
  Info,
  ScanLine,
  QrCode,
  Plus,
  ChevronDown,
  ArrowRight,
  AlertCircle,
  X,
  Camera,
  MapPin,
  Users,
} from "lucide-react";

interface SessionItem {
  id: string;
  trackId: string;
  title: string;
  date: string;
  time: string | null;
  location: string | null;
  checkInCode: string | null;
  track: {
    id: string;
    name: string;
  };
  _count: {
    attendance: number;
  };
}

interface StudentAttendanceRow {
  sessionId: string;
  sessionTitle: string;
  trackName: string;
  date: string;
  time: string | null;
  location: string | null;
  status: "PRESENT" | "LATE" | "EXCUSED" | "ABSENT";
  notes: string | null;
  markedAt: string | null;
}

interface StudentAttendanceStats {
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  excusedCount: number;
  absentCount: number;
  attendanceRate: number;
}

interface Track {
  id: string;
  name: string;
  _count?: {
    enrollments: number;
    sessions: number;
  };
}

interface UserData {
  id: string;
  name: string;
  role: string;
  assignedTrackId?: string | null;
  enrollments?: Array<{ trackId: string; track: { id: string; name: string } }>;
}

const formatDisplayDate = (raw: string) => {
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const formatCheckInTime = (iso: string | null) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
};

export default function AttendanceHubPage() {
  const [user, setUser] = useState<UserData | null>(() => getCachedUserSync() as UserData | null);
  const [userRole, setUserRole] = useState<string>(() => {
    const cached = getCachedUserSync();
    if (cached?.role) return cached.role;
    if (typeof window !== "undefined") {
      return localStorage.getItem("eelu_user_role") || "STUDENT";
    }
    return "STUDENT";
  });

  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>("ALL");
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [studentHistory, setStudentHistory] = useState<StudentAttendanceRow[]>([]);
  const [studentStats, setStudentStats] = useState<StudentAttendanceStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Segmented Filters (no pagination — displays full continuous history)
  const [studentStatusFilter, setStudentStatusFilter] = useState<
    "ALL" | "PRESENT" | "ABSENT" | "LATE" | "EXCUSED"
  >("ALL");
  const [staffStatusFilter, setStaffStatusFilter] = useState<"ALL" | "LIVE" | "RECORDED">("ALL");

  // Student Inline 6-Digit Check-In
  const [checkInSessionId, setCheckInSessionId] = useState<string>("");
  const [checkInCode, setCheckInCode] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInFeedback, setCheckInFeedback] = useState<{
    text: string;
    isError: boolean;
  } | null>(null);

  // QR Scanner Modal (Camera + BarcodeDetector + Fallback Paste)
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [qrStatusMsg, setQrStatusMsg] = useState<string | null>(null);
  const [qrPasteInput, setQrPasteInput] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);

  // Staff Add Session Modal (preserved intact)
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTrackId, setNewTrackId] = useState("");
  const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);
  const [newTime, setNewTime] = useState("05:00 PM");
  const [newLocation, setNewLocation] = useState("Hall 101 / EELU Campus");
  const [addingSession, setAddingSession] = useState(false);

  const loadStudentAttendanceReport = async (studentId: string, trkId: string) => {
    try {
      const query = trkId && trkId !== "ALL" && trkId !== "NONE" ? `?trackId=${trkId}` : "";
      const res = await fetch(`/api/reports/student/${studentId}${query}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.stats) setStudentStats(data.stats);
      if (Array.isArray(data.attendanceHistory)) {
        const sorted = [...data.attendanceHistory].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
        setStudentHistory(sorted);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchData = async () => {
    try {
      const [meRes, tracksList, sessionsRes] = await Promise.all([
        fetchMeCached(),
        fetchTracksSummaryCached(),
        fetchWithRetry("/api/sessions?trackId=ALL", { cache: "no-store" }),
      ]);

      const me: UserData | null = (meRes.user as UserData | null) || (getCachedUserSync() as UserData | null);
      if (me) {
        setUser(me);
      }
      // Never downgrade an authenticated staff member to STUDENT on a transient 5xx error
      const role = me?.role || userRole || "STUDENT";
      setUserRole(role);

      let initialTrackId = "ALL";

      if (role === "INSTRUCTOR" && me?.assignedTrackId) {
        const myTrack = tracksList.filter((t: Track) => t.id === me.assignedTrackId);
        setTracks(myTrack);
        initialTrackId = me.assignedTrackId;
        setSelectedTrackId(initialTrackId);
        setNewTrackId(me.assignedTrackId);
      } else if (role === "STUDENT") {
        const enrolledTrackIds = me?.enrollments?.map((e) => e.trackId) || [];
        const studentTracks = tracksList.filter((t: Track) => enrolledTrackIds.includes(t.id));
        setTracks(studentTracks);
        if (studentTracks.length > 0) {
          initialTrackId = studentTracks[0].id;
          setSelectedTrackId(initialTrackId);
        } else {
          initialTrackId = "NONE";
          setSelectedTrackId("NONE");
        }
      } else {
        setTracks(tracksList);
        if (tracksList.length > 0 && !newTrackId) {
          setNewTrackId(tracksList[0].id);
        }
      }

      if (sessionsRes.ok) {
        const sessionsData = await sessionsRes.json();
        const loadedSessions: SessionItem[] = sessionsData.sessions || [];
        setSessions(loadedSessions);
      }

      if (role === "STUDENT" && me?.id) {
        await loadStudentAttendanceReport(me.id, initialTrackId);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Refresh student report whenever student switches enrolled track
  useEffect(() => {
    if (user?.role === "STUDENT" && user.id && selectedTrackId && selectedTrackId !== "NONE") {
      loadStudentAttendanceReport(user.id, selectedTrackId);
    }
  }, [selectedTrackId, user?.id, user?.role]);

  const isStaff = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR", "INSTRUCTOR"].includes(userRole);
  const isStudent = !isStaff;

  const filteredSessions = useMemo(() => {
    return sessions
      .filter((s) => {
        if (isStudent) {
          const allowedTrackIds = tracks.map((t) => t.id);
          if (allowedTrackIds.length > 0 && !allowedTrackIds.includes(s.trackId)) return false;
        }
        if (selectedTrackId !== "ALL" && selectedTrackId !== "NONE") {
          return s.trackId === selectedTrackId;
        }
        return true;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [sessions, tracks, selectedTrackId, isStudent]);

  // Keep active check-in session synced to the latest session in the selected track
  useEffect(() => {
    if (filteredSessions.length > 0) {
      setCheckInSessionId((prev) =>
        prev && filteredSessions.some((s) => s.id === prev) ? prev : filteredSessions[0].id
      );
    } else {
      setCheckInSessionId("");
    }
  }, [filteredSessions]);

  const activeCheckInSession =
    filteredSessions.find((s) => s.id === checkInSessionId) || filteredSessions[0] || null;

  // Student check-in verification wired to real POST /api/attendance/check-in
  const submitCheckInCode = async (targetSessionId: string, rawCode: string) => {
    const cleanCode = rawCode.trim();
    if (!targetSessionId || !cleanCode) return;

    setCheckingIn(true);
    setCheckInFeedback(null);
    try {
      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY",
          sessionId: targetSessionId,
          code: cleanCode,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCheckInFeedback({
          text: data.message || "Attendance confirmed! Marked Present.",
          isError: false,
        });
        setCheckInCode("");
        if (user?.id) {
          await loadStudentAttendanceReport(user.id, selectedTrackId);
        }
      } else {
        setCheckInFeedback({
          text: data.error || "Incorrect or expired 6-digit code.",
          isError: true,
        });
      }
    } catch {
      setCheckInFeedback({
        text: "Connection error. Please try again.",
        isError: true,
      });
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCheckInSession) {
      setCheckInFeedback({
        text: "No active session available for check-in.",
        isError: true,
      });
      return;
    }
    await submitCheckInCode(activeCheckInSession.id, checkInCode);
  };

  // Parse scanned QR URL or raw 6-digit code
  const processScannedQrValue = async (rawVal: string) => {
    const trimmed = rawVal.trim();
    if (!trimmed) return;

    let parsedSessionId = activeCheckInSession?.id || "";
    let parsedCode = "";

    try {
      const url = new URL(trimmed);
      const codeParam = url.searchParams.get("code");
      if (codeParam) parsedCode = codeParam.trim();
      const match = url.pathname.match(/\/attendance\/([^/?#]+)/);
      if (match && match[1]) parsedSessionId = match[1];
    } catch {
      const digits = trimmed.replace(/\D/g, "");
      if (digits.length === 6) parsedCode = digits;
    }

    if (!parsedCode || !parsedSessionId) {
      setQrStatusMsg("Could not read a valid 6-digit attendance code from this QR.");
      return;
    }

    closeQrScanner();
    setCheckInCode(parsedCode);
    await submitCheckInCode(parsedSessionId, parsedCode);
  };

  const stopCamera = () => {
    if (scanTimerRef.current) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const closeQrScanner = () => {
    stopCamera();
    setQrScannerOpen(false);
    setQrStatusMsg(null);
    setQrPasteInput("");
  };

  const openQrScanner = async () => {
    setQrScannerOpen(true);
    setQrStatusMsg("Initializing camera...");
    setQrPasteInput("");

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setQrStatusMsg("Camera access is unavailable on this browser. Paste the QR link or enter the 6-digit code below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      const BarcodeDetectorCtor = (window as any).BarcodeDetector;
      if (BarcodeDetectorCtor) {
        setQrStatusMsg("Point your camera at the classroom QR code.");
        const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
        scanTimerRef.current = window.setInterval(async () => {
          if (!videoRef.current || videoRef.current.readyState < 2) return;
          try {
            const barcodes = await detector.detect(videoRef.current);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              await processScannedQrValue(barcodes[0].rawValue);
            }
          } catch {}
        }, 450);
      } else {
        setQrStatusMsg("Camera preview active. Auto-QR decoding isn't built into this browser—paste the QR link or type the 6-digit code.");
      }
    } catch {
      setQrStatusMsg("Camera permission was denied. You can paste the QR link or enter the 6-digit code directly.");
    }
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrackId || !newTitle || !newDate) return;

    setAddingSession(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: newTrackId,
          title: newTitle,
          date: newDate,
          time: newTime,
          location: newLocation,
        }),
      });

      if (res.ok) {
        setShowAddModal(false);
        setNewTitle("");
        await fetchData();
      } else {
        const d = await res.json();
        alert(d.error || "Failed to add session.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setAddingSession(false);
    }
  };

  // Filtered Continuous Student History (NO pagination, NO fixed height)
  const visibleStudentHistory = useMemo(() => {
    return studentHistory.filter((row) => {
      if (studentStatusFilter === "ALL") return true;
      return row.status === studentStatusFilter;
    });
  }, [studentHistory, studentStatusFilter]);

  // Filtered Continuous Staff Session Log (NO pagination, NO fixed height)
  const visibleStaffSessions = useMemo(() => {
    return filteredSessions.filter((s) => {
      if (staffStatusFilter === "LIVE") return !!s.checkInCode;
      if (staffStatusFilter === "RECORDED") return (s._count?.attendance || 0) > 0;
      return true;
    });
  }, [filteredSessions, staffStatusFilter]);

  // Staff summary metrics
  const staffSummary = useMemo(() => {
    const total = filteredSessions.length;
    const recorded = filteredSessions.filter((s) => (s._count?.attendance || 0) > 0).length;
    const live = filteredSessions.filter((s) => !!s.checkInCode).length;
    const totalMarked = filteredSessions.reduce((acc, s) => acc + (s._count?.attendance || 0), 0);
    const rate = total > 0 ? Math.round((recorded / total) * 100) : 0;
    return { total, recorded, live, totalMarked, rate };
  }, [filteredSessions]);

  const activeTrackName = useMemo(() => {
    if (selectedTrackId === "ALL") return "ALL TRACKS";
    const found = tracks.find((t) => t.id === selectedTrackId);
    return found ? found.name.toUpperCase() : "EELU ASWAN";
  }, [selectedTrackId, tracks]);

  const canSwitchTracks =
    (isStaff && userRole !== "INSTRUCTOR" && tracks.length > 0) ||
    (isStudent && tracks.length > 1);

  const attendancePct = isStudent
    ? studentStats?.attendanceRate ?? 0
    : staffSummary.rate;

  const hasLateRecords = studentHistory.some((r) => r.status === "LATE");
  const hasExcusedRecords = studentHistory.some((r) => r.status === "EXCUSED");

  const renderStudentStatus = (status: StudentAttendanceRow["status"]) => {
    if (status === "PRESENT") {
      return (
        <span className="att-status-present inline-flex items-center gap-2 font-semibold text-[14.5px]">
          <CheckCircle2 className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
          <span>Present</span>
        </span>
      );
    }
    if (status === "LATE") {
      return (
        <span className="inline-flex items-center gap-2 font-semibold text-[14.5px] text-amber-600 dark:text-amber-400">
          <Clock className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
          <span>Late</span>
        </span>
      );
    }
    if (status === "EXCUSED") {
      return (
        <span className="inline-flex items-center gap-2 font-semibold text-[14.5px] text-sky-600 dark:text-sky-400">
          <Info className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
          <span>Excused</span>
        </span>
      );
    }
    return (
      <span className="att-status-absent inline-flex items-center gap-2 font-semibold text-[14.5px]">
        <MinusCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
        <span>Absent</span>
      </span>
    );
  };

  if (isStaff) {
    return (
      <StaffAttendanceHub
        userRole={userRole}
        tracks={tracks}
        selectedTrackId={selectedTrackId}
        onTrackChange={(tId) => setSelectedTrackId(tId)}
        sessions={sessions}
        loading={loading}
        onRefresh={fetchData}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav
        selectedTrackId={selectedTrackId}
        onTrackChange={(tId) => setSelectedTrackId(tId)}
      />

      <main className="flex-1 w-full min-w-0">
        {/* Adaptive Panoramic Aswan Banner (Daylight in Light Mode / Deep Navy Sunset in Dark Mode) */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 max-w-[1360px] w-[89%] mx-auto py-6 sm:py-8">
            {/* Inline Track Eyebrow Selector (Matches "WEB DEVELOPMENT ⌄" in reference) */}
            {canSwitchTracks ? (
              <div className="inline-flex items-center relative">
                <select
                  aria-label="Select track"
                  value={selectedTrackId}
                  onChange={(e) => setSelectedTrackId(e.target.value)}
                  className="att-banner-eyebrow appearance-none bg-transparent pr-6 text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px] focus:outline-none cursor-pointer"
                  style={{ backgroundColor: "transparent", border: "none" }}
                >
                  {isStaff && <option value="ALL" className="text-slate-900">ALL TRACKS</option>}
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id} className="text-slate-900">
                      {t.name.toUpperCase()}
                    </option>
                  ))}
                </select>
                <ChevronDown className="att-banner-eyebrow w-4 h-4 -ml-5 pointer-events-none" />
              </div>
            ) : (
              <div className="att-banner-eyebrow inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px]">
                <span>{activeTrackName}</span>
              </div>
            )}

            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.4vw,2.9rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">
              {isStudent ? (
                <>
                  My <span className="att-banner-accent">Attendance</span>
                </>
              ) : (
                <>
                  Classroom <span className="att-banner-accent">Attendance</span>
                </>
              )}
            </h1>
          </div>
        </section>

        {/* Main Content Container (Natural Vertical Scroll — Zero Pagination, Zero Nested Scrollbars) */}
        <div className="max-w-[1360px] w-[89%] mx-auto py-7 sm:py-8 space-y-8">
          {/* TOP SUMMARY ROW: Attendance Rate Progress Bar (Left) + Compact Check-In / Staff Action Card (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Left 6 cols: Horizontal Attendance Rate Progress Bar */}
            <div className="lg:col-span-6 space-y-3">
              <p className="text-[15.5px] font-bold text-[var(--sp-ink)]">
                {isStudent ? "Attendance rate" : "Session attendance coverage"}
              </p>

              <div className="flex items-center gap-4 flex-wrap">
                <span className="text-[clamp(2.6rem,4.2vw,3.5rem)] font-extrabold leading-none tracking-[-0.03em] text-[var(--sp-ink)]">
                  {loading ? "—" : `${attendancePct}%`}
                </span>
                <span
                  className="h-9 w-px shrink-0"
                  style={{ backgroundColor: "var(--sp-line)" }}
                  aria-hidden="true"
                />
                <span className="text-[15px] text-[var(--sp-muted)] font-medium">
                  {isStudent
                    ? `${studentStats?.presentCount ?? 0} of ${studentStats?.totalSessions ?? 0} sessions attended`
                    : `${staffSummary.recorded} of ${staffSummary.total} sessions logged (${staffSummary.totalMarked} records)`}
                </span>
              </div>

              {/* Clean Horizontal Progress Bar (No Circular Chart) */}
              <div className="att-progress-track h-[10px] w-full rounded-full overflow-hidden">
                <div
                  className="att-progress-fill h-full rounded-full transition-[width] duration-500 ease-out"
                  style={{ width: `${Math.min(100, Math.max(0, attendancePct))}%` }}
                />
              </div>

              {/* Subtle Dot Breakdown Legend */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-0.5 text-[13.5px] font-medium text-[var(--sp-muted)]">
                {isStudent ? (
                  <>
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0e7a7d] dark:bg-[#4ade80]" />
                      <span>{studentStats?.presentCount ?? 0} present</span>
                    </span>
                    {(studentStats?.lateCount ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                        <span>{studentStats?.lateCount} late</span>
                      </span>
                    )}
                    {(studentStats?.excusedCount ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                        <span>{studentStats?.excusedCount} excused</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#c2553d] dark:bg-[#f07b67]" />
                      <span>{studentStats?.absentCount ?? 0} absent</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0e7a7d] dark:bg-[#4ade80]" />
                      <span>{staffSummary.live} live QR active</span>
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ffbe38]" />
                      <span>{staffSummary.total} total sessions</span>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Right 6 cols: Compact Check-in Card (Student) OR Classroom QR & Add Session Card (Staff) */}
            <div className="lg:col-span-6">
              <div className="att-checkin-card rounded-[16px] border p-5 sm:p-6">
                {isStudent ? (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="att-status-present inline-flex items-center gap-2 text-[13px] font-semibold">
                        <span className="w-2 h-2 rounded-full bg-current" />
                        <span>{activeCheckInSession ? "Check-in open" : "No active lecture"}</span>
                      </span>
                      {activeCheckInSession?.date && (
                        <span className="text-xs font-medium text-[var(--sp-muted)]">
                          {activeCheckInSession.date}
                        </span>
                      )}
                    </div>

                    {/* Prominent Session Selector Above Check-in Code */}
                    {filteredSessions.length > 0 ? (
                      <div className="mt-3">
                        <label
                          htmlFor="student-checkin-session"
                          className="block text-[11px] font-bold uppercase tracking-[1.4px] text-[var(--sp-muted)] mb-1.5"
                        >
                          Select Lecture Session
                        </label>
                        <div className="relative">
                          <select
                            id="student-checkin-session"
                            aria-label="Select lecture for check-in"
                            value={checkInSessionId}
                            onChange={(e) => {
                              setCheckInSessionId(e.target.value);
                              setCheckInFeedback(null);
                            }}
                            className="w-full h-11 rounded-[10px] border pl-3.5 pr-9 text-[14.5px] font-bold appearance-none focus:outline-none focus:border-[#ffbe38] cursor-pointer"
                            style={{
                              backgroundColor: "var(--sp-bg)",
                              borderColor: "var(--sp-line)",
                              color: "var(--sp-ink)",
                            }}
                          >
                            {filteredSessions.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.title} {s.date ? `· ${s.date}` : ""}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 text-[var(--sp-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      </div>
                    ) : (
                      <h2 className="mt-2 text-lg font-bold tracking-tight text-[var(--sp-ink)]">
                        Waiting for next lecture
                      </h2>
                    )}

                    <form onSubmit={handleCheckInSubmit} className="mt-4 flex items-center gap-2.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={checkInCode}
                        onChange={(e) => setCheckInCode(e.target.value)}
                        placeholder="6-digit code"
                        aria-label="6-digit attendance code"
                        className="flex-1 min-w-0 h-12 rounded-[10px] border px-4 text-[15px] font-mono tracking-[0.12em] focus:outline-none focus:border-[#ffbe38]"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />

                      <button
                        type="submit"
                        disabled={checkingIn || checkInCode.trim().length < 6 || !activeCheckInSession}
                        className="att-primary-btn h-12 px-5 sm:px-6 rounded-[10px] font-bold text-[14.5px] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        {checkingIn ? "Checking..." : "Check in"}
                      </button>

                      <button
                        type="button"
                        onClick={openQrScanner}
                        title="Scan classroom QR code"
                        aria-label="Scan classroom QR code"
                        className="w-12 h-12 rounded-[10px] border flex items-center justify-center text-[var(--sp-ink)] hover:border-[#ffbe38] hover:text-[var(--sp-gold)] transition-colors cursor-pointer shrink-0"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <ScanLine className="w-5 h-5" strokeWidth={1.85} />
                      </button>
                    </form>

                    {checkInFeedback && (
                      <div
                        className={`mt-3 p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                          checkInFeedback.isError
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                            : "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                        }`}
                      >
                        {checkInFeedback.isError ? (
                          <AlertCircle className="w-4 h-4 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        <span>{checkInFeedback.text}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="att-status-present inline-flex items-center gap-2 text-[13px] font-semibold">
                        <span className="w-2 h-2 rounded-full bg-current" />
                        <span>
                          {activeCheckInSession?.checkInCode
                            ? "Live QR broadcast active"
                            : "Classroom attendance & QR"}
                        </span>
                      </span>
                      {activeCheckInSession && (
                        <span className="text-xs text-[var(--sp-muted)]">
                          {formatDisplayDate(activeCheckInSession.date)}
                        </span>
                      )}
                    </div>

                    <h2 className="mt-1 text-xl sm:text-[23px] font-bold tracking-tight text-[var(--sp-ink)] truncate">
                      {activeCheckInSession?.title || "Schedule a session to take attendance"}
                    </h2>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      {activeCheckInSession && (
                        <Link
                          href={`/attendance/${activeCheckInSession.id}`}
                          className="att-primary-btn h-11 px-5 rounded-[10px] font-bold text-[14px] inline-flex items-center gap-2 transition-colors"
                        >
                          <QrCode className="w-4 h-4" />
                          <span>Take Attendance / QR</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowAddModal(true)}
                        className="sp-outline h-11 px-4 rounded-[10px] text-[13.5px] font-semibold cursor-pointer"
                        style={{ backgroundColor: "var(--sp-bg)" }}
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Session</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ATTENDANCE HISTORY HEADER + SEGMENTED CONTROLS */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.02em] text-[var(--sp-ink)]">
              {isStudent ? "Attendance history" : "Session attendance log"}
            </h2>

            {/* Segmented Filter Control (Matches Reference) */}
            <div className="att-segmented inline-flex items-center p-1 rounded-[12px] border self-start sm:self-auto">
              {isStudent
                ? (
                    [
                      { id: "ALL", label: "All" },
                      { id: "PRESENT", label: "Present" },
                      { id: "ABSENT", label: "Absent" },
                      ...(hasLateRecords ? [{ id: "LATE", label: "Late" }] : []),
                      ...(hasExcusedRecords ? [{ id: "EXCUSED", label: "Excused" }] : []),
                    ] as Array<{
                      id: "ALL" | "PRESENT" | "ABSENT" | "LATE" | "EXCUSED";
                      label: string;
                    }>
                  ).map((seg) => {
                    const active = studentStatusFilter === seg.id;
                    return (
                      <button
                        key={seg.id}
                        type="button"
                        onClick={() => setStudentStatusFilter(seg.id)}
                        className={`px-4 sm:px-5 py-1.5 rounded-[9px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                          active
                            ? "att-seg-active"
                            : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                        }`}
                      >
                        {seg.label}
                      </button>
                    );
                  })
                : (
                    [
                      { id: "ALL", label: "All" },
                      { id: "LIVE", label: "Live QR" },
                      { id: "RECORDED", label: "Recorded" },
                    ] as const
                  ).map((seg) => {
                    const active = staffStatusFilter === seg.id;
                    return (
                      <button
                        key={seg.id}
                        type="button"
                        onClick={() => setStaffStatusFilter(seg.id)}
                        className={`px-4 sm:px-5 py-1.5 rounded-[9px] text-[13.5px] font-semibold transition-all cursor-pointer ${
                          active
                            ? "att-seg-active"
                            : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                        }`}
                      >
                        {seg.label}
                      </button>
                    );
                  })}
            </div>
          </div>

          {/* FULL-WIDTH CONTINUOUS ATTENDANCE TABLE (No Pagination, No Fixed Height, No Nested Scrollbars) */}
          {loading ? (
            <div className="space-y-2.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl animate-pulse"
                  style={{ backgroundColor: "var(--sp-panel)" }}
                />
              ))}
            </div>
          ) : isStudent ? (
            visibleStudentHistory.length === 0 ? (
              <div className="sp-box p-12 text-center">
                <BookOpen className="w-10 h-10 text-[var(--sp-muted)] mx-auto mb-2 opacity-60" />
                <p className="text-base font-semibold text-[var(--sp-ink)]">
                  No attendance records found
                </p>
                <p className="text-sm text-[var(--sp-muted)] mt-1">
                  {studentHistory.length === 0
                    ? "Your lecture attendance history will appear here once sessions begin."
                    : "Try switching the filter above to view all sessions."}
                </p>
              </div>
            ) : (
              <div>
                {/* Desktop Full-Width Table */}
                <div className="hidden md:block w-full">
                  <table className="w-full text-left border-collapse">
                    <thead className="att-thead">
                      <tr className="text-[13px] font-semibold">
                        <th className="py-3.5 pl-5 pr-4 rounded-l-[10px]">Session</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Check-in time</th>
                        <th className="py-3.5 pl-4 pr-5 rounded-r-[10px] whitespace-nowrap">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                      {visibleStudentHistory.map((row) => (
                        <tr
                          key={row.sessionId}
                          className="transition-colors hover:bg-[var(--sp-panel)]/55"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <td className="py-4 pl-5 pr-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <BookOpen
                                className="w-[18px] h-[18px] text-[var(--sp-muted)] shrink-0"
                                strokeWidth={1.7}
                              />
                              <div className="min-w-0">
                                <span className="font-semibold text-[15px] text-[var(--sp-ink)] block truncate">
                                  {row.sessionTitle}
                                </span>
                                {tracks.length > 1 && (
                                  <span className="text-xs text-[var(--sp-muted)] block">
                                    {row.trackName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-[14.5px] text-[var(--sp-muted)] whitespace-nowrap">
                            {formatDisplayDate(row.date)}
                          </td>
                          <td className="py-4 px-4 text-[14.5px] text-[var(--sp-muted)] whitespace-nowrap">
                            {row.status === "ABSENT" ? "—" : formatCheckInTime(row.markedAt)}
                          </td>
                          <td className="py-4 pl-4 pr-5 whitespace-nowrap">
                            {renderStudentStatus(row.status)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Compact Continuous List */}
                <div
                  className="md:hidden sp-box divide-y overflow-hidden"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  {visibleStudentHistory.map((row) => (
                    <div
                      key={row.sessionId}
                      className="p-4 flex items-center justify-between gap-3"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[15px] text-[var(--sp-ink)] truncate">
                          {row.sessionTitle}
                        </p>
                        <p className="text-xs text-[var(--sp-muted)] mt-1">
                          {formatDisplayDate(row.date)}
                          {row.status !== "ABSENT" && row.markedAt
                            ? ` · ${formatCheckInTime(row.markedAt)}`
                            : ""}
                        </p>
                      </div>
                      <div className="shrink-0">{renderStudentStatus(row.status)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          ) : visibleStaffSessions.length === 0 ? (
            <div className="sp-box p-12 text-center">
              <Users className="w-10 h-10 text-[var(--sp-muted)] mx-auto mb-2 opacity-60" />
              <p className="text-base font-semibold text-[var(--sp-ink)]">
                No sessions found for this filter
              </p>
              <p className="text-sm text-[var(--sp-muted)] mt-1 mb-5">
                Create a session to take attendance and generate live QR check-in codes.
              </p>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="att-primary-btn px-5 py-2.5 rounded-[10px] font-bold text-sm cursor-pointer"
              >
                + Add Session
              </button>
            </div>
          ) : (
            <div>
              {/* Desktop Full-Width Continuous Staff Table */}
              <div className="hidden md:block w-full">
                <table className="w-full text-left border-collapse">
                  <thead className="att-thead">
                    <tr className="text-[13px] font-semibold">
                      <th className="py-3.5 pl-5 pr-4 rounded-l-[10px]">Session</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Date</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">Marked</th>
                      <th className="py-3.5 px-4 whitespace-nowrap">QR Status</th>
                      <th className="py-3.5 pl-4 pr-5 text-right rounded-r-[10px] whitespace-nowrap">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                    {visibleStaffSessions.map((sess) => (
                      <tr
                        key={sess.id}
                        className="transition-colors hover:bg-[var(--sp-panel)]/55"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <td className="py-4 pl-5 pr-4">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <BookOpen
                              className="w-[18px] h-[18px] text-[var(--sp-muted)] shrink-0"
                              strokeWidth={1.7}
                            />
                            <div className="min-w-0">
                              <span className="font-semibold text-[15px] text-[var(--sp-ink)] block truncate">
                                {sess.title}
                              </span>
                              <span className="text-xs text-[var(--sp-muted)] flex items-center gap-2 mt-0.5">
                                <span className="text-[var(--sp-gold)] font-medium">
                                  {sess.track?.name}
                                </span>
                                {sess.location && (
                                  <>
                                    <span>·</span>
                                    <span className="inline-flex items-center gap-1 truncate">
                                      <MapPin className="w-3 h-3 shrink-0" />
                                      {sess.location}
                                    </span>
                                  </>
                                )}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className="block text-[14px] text-[var(--sp-ink)]">
                            {formatDisplayDate(sess.date)}
                          </span>
                          {sess.time && (
                            <span className="block text-xs text-[var(--sp-muted)]">
                              {sess.time}
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap font-mono text-[14px] font-semibold text-[var(--sp-ink)]">
                          {sess._count?.attendance || 0} students
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          {sess.checkInCode ? (
                            <span className="att-status-present inline-flex items-center gap-1.5 text-[13.5px] font-semibold">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Live ({sess.checkInCode.split(",")[0]})</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--sp-muted)]">
                              <MinusCircle className="w-4 h-4 opacity-70" />
                              <span>Inactive</span>
                            </span>
                          )}
                        </td>
                        <td className="py-4 pl-4 pr-5 text-right whitespace-nowrap">
                          <Link
                            href={`/attendance/${sess.id}`}
                            className="att-primary-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] font-bold text-xs transition-colors"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Take Attendance</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact Continuous Staff List */}
              <div
                className="md:hidden sp-box divide-y overflow-hidden"
                style={{ borderColor: "var(--sp-line)" }}
              >
                {visibleStaffSessions.map((sess) => (
                  <div
                    key={sess.id}
                    className="p-4 space-y-3"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="font-semibold text-[15px] text-[var(--sp-ink)] leading-snug">
                          {sess.title}
                        </p>
                        <p className="text-xs text-[var(--sp-muted)] mt-0.5">
                          {sess.track?.name} · {formatDisplayDate(sess.date)}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[var(--sp-ink)] shrink-0">
                        {sess._count?.attendance || 0} marked
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {sess.checkInCode ? (
                        <span className="att-status-present inline-flex items-center gap-1.5 text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Live QR
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[var(--sp-muted)]">
                          <MinusCircle className="w-3.5 h-3.5" />
                          QR Inactive
                        </span>
                      )}

                      <Link
                        href={`/attendance/${sess.id}`}
                        className="att-primary-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] font-bold text-xs"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>Take Attendance</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* QR Scanner Modal (Student Camera Scan + Link/Code Fallback) */}
      {qrScannerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeQrScanner();
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Camera className="w-5 h-5 text-[var(--sp-gold)]" />
                <span>Scan Classroom QR</span>
              </h3>
              <button
                type="button"
                onClick={closeQrScanner}
                aria-label="Close QR scanner"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3] border" style={{ borderColor: "var(--sp-line)" }}>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-44 h-44 rounded-2xl border-2 border-[#ffbe38]/85 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
              </div>
            </div>

            {qrStatusMsg && (
              <p className="text-xs text-[var(--sp-muted)] leading-relaxed">
                {qrStatusMsg}
              </p>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                processScannedQrValue(qrPasteInput);
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={qrPasteInput}
                onChange={(e) => setQrPasteInput(e.target.value)}
                placeholder="Paste scanned QR link or 6-digit code..."
                className="flex-1 h-10 rounded-[10px] border px-3 text-xs focus:outline-none focus:border-[#ffbe38]"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              />
              <button
                type="submit"
                disabled={!qrPasteInput.trim()}
                className="att-primary-btn h-10 px-4 rounded-[10px] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Verify
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Staff Add Session (Preserved Intact) */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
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
            <div
              className="flex items-center justify-between pb-3 mb-4 border-b"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <h3 className="text-base font-bold text-[var(--sp-ink)]">
                Add New Classroom Session
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close"
                className="p-1 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSession} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Track *
                </label>
                <select
                  required
                  value={newTrackId}
                  onChange={(e) => setNewTrackId(e.target.value)}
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

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Session Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Session 3: Data Cleaning & Preprocessing"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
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
                    Time
                  </label>
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="05:00 PM"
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
                  Location / Classroom
                </label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="Hall 101 / EELU Campus or Google Meet"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div
                className="pt-3 border-t flex items-center justify-end gap-2"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addingSession}
                  className="att-primary-btn px-5 py-2.5 rounded-xl font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {addingSession ? "Creating..." : "Create Session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
