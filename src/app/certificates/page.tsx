"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import {
  GraduationCap,
  Plus,
  Printer,
  Award,
  CheckCircle2,
  Calendar,
  Download,
  Eye,
  Settings,
  X,
  Trash2,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from "lucide-react";

interface CertificateItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string | null;
  trackId: string;
  trackName: string;
  certificateNo: string;
  issueDate: string;
  grade: string;
  supervisorName: string;
  chairName: string;
}

interface StudentOption {
  id: string;
  name: string;
  email: string;
  role?: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  enrollments: Array<{ track: { id: string; name: string } }>;
}

interface Signatory {
  name: string;
  role: string;
  order: number;
  enabled: boolean;
}

interface SignatoriesConfig {
  showOfficialSeal: boolean;
  sealText: string;
  reportSignatories: Signatory[];
  certificateSignatories: Signatory[];
}

const DEFAULT_SIGNATORIES = [
  { name: "Mayar Ramadan", role: "Branch Chairwoman" },
  { name: "Mohamed Mahmoud", role: "Vice Supervisor Branch" },
  { name: "Eng. Abdelrahman Mahmoud", role: "Supervisor Branch" },
  { name: "Prof. Mohamed Nagdy", role: "Center Manager" },
];

function formatIssueDate(raw: string) {
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Renders the exact official EELU Aswan certificate onto a 1600x1100 canvas
 * without cropping or altering the official certificate template.
 */
function drawOfficialCertificateCanvas(
  canvas: HTMLCanvasElement,
  cert: CertificateItem,
  signatoriesConfig: SignatoriesConfig | null
) {
  canvas.width = 1600;
  canvas.height = 1100;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 1. Pure White Background
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, 1600, 1100);

  // 2. Outer Luxury Gold Border
  ctx.strokeStyle = "#C88A1A";
  ctx.lineWidth = 14;
  ctx.strokeRect(30, 30, 1540, 1040);

  // Thin Inner Gold Border
  ctx.strokeStyle = "rgba(200, 138, 26, 0.4)";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 1504, 1004);

  // 3. Left Dark Navy Arched Pillar
  ctx.fillStyle = "#07172A";
  ctx.beginPath();
  ctx.moveTo(35, 35);
  ctx.lineTo(340, 35);
  ctx.bezierCurveTo(380, 400, 380, 700, 340, 1065);
  ctx.lineTo(35, 1065);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#C88A1A";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillText("EELU ASWAN", 190, 130);
  ctx.fillStyle = "#E5A93C";
  ctx.font = "bold 13px Inter, sans-serif";
  ctx.fillText("STUDENT BRANCH", 190, 160);

  ctx.strokeStyle = "#E5A93C";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(190, 480, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#E5A93C";
  ctx.font = "bold 32px Inter, sans-serif";
  const trackCode =
    cert.trackName.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "ENG";
  ctx.fillText(trackCode, 190, 492);

  ctx.fillStyle = "#E5A93C";
  ctx.font = "bold 22px Georgia, serif";
  ctx.fillText(cert.trackName, 190, 880);
  ctx.fillStyle = "#8FA4BD";
  ctx.font = "bold 13px Inter, sans-serif";
  ctx.fillText("SPECIALIZATION TRACK", 190, 910);

  // 4. Right Dark Navy Decorative Pillar
  ctx.fillStyle = "#07172A";
  ctx.beginPath();
  ctx.moveTo(1565, 35);
  ctx.lineTo(1420, 35);
  ctx.bezierCurveTo(1380, 400, 1380, 700, 1420, 1065);
  ctx.lineTo(1565, 1065);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#C88A1A";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#0B1A2D";
  ctx.fillRect(1440, 460, 80, 80);
  ctx.strokeStyle = "#E5A93C";
  ctx.lineWidth = 2;
  ctx.strokeRect(1440, 460, 80, 80);
  ctx.fillStyle = "#E5A93C";
  ctx.font = "bold 28px Inter, sans-serif";
  ctx.fillText(trackCode, 1480, 510);

  // 5. Center Content
  ctx.textAlign = "right";
  ctx.fillStyle = "#C88A1A";
  ctx.font = "bold 20px monospace";
  ctx.fillText("2026 - 2027", 1370, 110);

  ctx.textAlign = "center";
  ctx.fillStyle = "#07172A";
  ctx.font = "900 68px Georgia, serif";
  ctx.fillText("CERTIFICATE", 880, 200);

  ctx.fillStyle = "#C88A1A";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillText("O F   A P P R E C I A T I O N", 880, 255);

  ctx.strokeStyle = "#C88A1A";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(600, 280);
  ctx.lineTo(1160, 280);
  ctx.stroke();

  ctx.fillStyle = "#475569";
  ctx.font = "italic 22px Georgia, serif";
  ctx.fillText("This certificate is Presented to", 880, 350);

  ctx.fillStyle = "#C88A1A";
  ctx.font = "bold 64px Georgia, serif";
  ctx.fillText(cert.studentName, 880, 460);

  const nameWidth = ctx.measureText(cert.studentName).width;
  ctx.strokeStyle = "rgba(200, 138, 26, 0.5)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(880 - nameWidth / 2 - 30, 490);
  ctx.lineTo(880 + nameWidth / 2 + 30, 490);
  ctx.stroke();

  ctx.fillStyle = "#334155";
  ctx.font = "21px Inter, sans-serif";
  ctx.fillText(
    "In recognition of successfully attending and completing all sessions of the",
    880,
    570
  );
  ctx.fillText(
    `${cert.trackName} Track organized by EELU Aswan Student Branch.`,
    880,
    610
  );
  ctx.fillText(
    "Thank you for your commitment, curiosity, and active participation.",
    880,
    655
  );

  ctx.strokeStyle = "#E2E8F0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(430, 770);
  ctx.lineTo(1330, 770);
  ctx.stroke();

  const activeSigs =
    signatoriesConfig?.certificateSignatories?.filter((s) => s.enabled) ||
    DEFAULT_SIGNATORIES;

  const numSigs = activeSigs.length;
  const startX = 460;
  const endX = 1300;
  const step = numSigs > 1 ? (endX - startX) / (numSigs - 1) : (endX + startX) / 2;

  activeSigs.forEach((s, idx) => {
    const posX = numSigs > 1 ? startX + idx * step : step;
    ctx.textAlign = "center";
    ctx.fillStyle = "#0F172A";
    ctx.font = "bold italic 21px Georgia, serif";
    ctx.fillText(s.name, posX, 830);

    ctx.strokeStyle = "#C88A1A";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(posX - 75, 845);
    ctx.lineTo(posX + 75, 845);
    ctx.stroke();

    ctx.fillStyle = "#64748B";
    ctx.font = "bold 13px Inter, sans-serif";
    ctx.fillText(s.role, posX, 875);
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#94A3B8";
  ctx.font = "13px monospace";
  ctx.fillText(`Certificate No: ${cert.certificateNo}`, 430, 970);

  ctx.textAlign = "right";
  ctx.fillText(`Date: ${cert.issueDate}`, 1330, 970);
}

/**
 * Uncropped live thumbnail of the actual issued certificate (16:11 aspect ratio).
 */
function CertificateThumbnail({
  cert,
  signatoriesConfig,
}: {
  cert: CertificateItem;
  signatoriesConfig: SignatoriesConfig | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (canvasRef.current) {
      drawOfficialCertificateCanvas(canvasRef.current, cert, signatoriesConfig);
    }
  }, [cert, signatoriesConfig]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={`Certificate preview for ${cert.studentName} - ${cert.trackName}`}
      className="w-full h-full object-contain block bg-white"
    />
  );
}

export default function CertificatesPage() {
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [tracks, setTracks] = useState<Array<{ id: string; name: string }>>([]);
  const [userRole, setUserRole] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("eelu_user_role") || "STUDENT";
    }
    return "STUDENT";
  });
  const [loading, setLoading] = useState(true);
  const [filterTrackId, setFilterTrackId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [recipientFilter, setRecipientFilter] = useState<"ALL" | "STUDENTS" | "STAFF">("ALL");

  // Dynamic Signatories Configuration
  const [signatoriesConfig, setSignatoriesConfig] = useState<SignatoriesConfig | null>(null);
  const [showSignatoriesModal, setShowSignatoriesModal] = useState(false);
  const [editingConfig, setEditingConfig] = useState<SignatoriesConfig | null>(null);
  const [savingSignatories, setSavingSignatories] = useState(false);

  // Issue Modal
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [recipientCategory, setRecipientCategory] = useState<"STUDENT" | "INSTRUCTOR">("STUDENT");
  const [selectedTrackId, setSelectedTrackId] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [grade, setGrade] = useState("Distinction");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Large Preview Modal with Zoom & PDF Download
  const [previewCert, setPreviewCert] = useState<CertificateItem | null>(null);
  const [previewZoom, setPreviewZoom] = useState<number>(100);
  const [autoPrintRequested, setAutoPrintRequested] = useState(false);

  const fetchCertificatesData = async () => {
    try {
      const [meRes, certRes, tracksRes, sigRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/certificates", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/tracks?summary=true").then((r) => r.json()),
        fetch("/api/admin/signatories").then((r) => r.json()),
      ]);

      const role = meRes.user?.role || "STUDENT";
      setUserRole(role);
      if (sigRes.config) setSignatoriesConfig(sigRes.config);
      if (certRes.certificates) setCertificates(certRes.certificates);
      if (certRes.students) setStudents(certRes.students);
      if (tracksRes.tracks) {
        setTracks(tracksRes.tracks);
        if (tracksRes.tracks.length > 0) setSelectedTrackId(tracksRes.tracks[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificatesData();
  }, []);

  // Trigger clean PDF print when Download PDF is clicked directly from a card
  useEffect(() => {
    if (previewCert && autoPrintRequested) {
      const timer = window.setTimeout(() => {
        window.print();
        setAutoPrintRequested(false);
      }, 280);
      return () => window.clearTimeout(timer);
    }
  }, [previewCert, autoPrintRequested]);

  // Auto-select first recipient when category or track changes inside Issue modal
  useEffect(() => {
    if (showIssueModal) {
      const available = students.filter((st) => {
        const isInst = st.role === "INSTRUCTOR";
        if (recipientCategory === "INSTRUCTOR" && !isInst) return false;
        if (recipientCategory === "STUDENT" && isInst) return false;
        if (isInst) return st.assignedTrackId === selectedTrackId;
        return st.enrollments?.some((en) => en.track.id === selectedTrackId);
      });
      if (available.length > 0) {
        if (!selectedStudentId || !available.some((a) => a.id === selectedStudentId)) {
          setSelectedStudentId(available[0].id);
        }
      } else {
        setSelectedStudentId("");
      }
    }
  }, [recipientCategory, selectedTrackId, students, showIssueModal]);

  const handleOpenSignatoriesModal = () => {
    if (signatoriesConfig) {
      setEditingConfig(JSON.parse(JSON.stringify(signatoriesConfig)));
      setShowSignatoriesModal(true);
    }
  };

  const handleSaveSignatories = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConfig) return;
    setSavingSignatories(true);
    try {
      const res = await fetch("/api/admin/signatories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingConfig),
      });
      const data = await res.json();
      if (data.config) {
        setSignatoriesConfig(data.config);
        setShowSignatoriesModal(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingSignatories(false);
    }
  };

  const handleDownloadPNG = (cert: CertificateItem) => {
    const canvas = document.createElement("canvas");
    drawOfficialCertificateCanvas(canvas, cert, signatoriesConfig);
    const link = document.createElement("a");
    link.download = `Certificate_${cert.studentName.replace(/\s+/g, "_")}_${cert.certificateNo}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handleDownloadPDF = (cert: CertificateItem) => {
    setPreviewZoom(100);
    setPreviewCert(cert);
    setAutoPrintRequested(true);
  };

  const handleRevoke = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to revoke and delete the certificate for ${name}?`))
      return;

    try {
      const res = await fetch(`/api/certificates?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok) {
        setSuccess(data.message);
        await fetchCertificatesData();
      } else {
        setError(data.error);
      }
    } catch {
      setError("Failed to revoke certificate.");
    }
  };

  const handleIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentId || !selectedTrackId) {
      setError("Please select both a student and a track.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: selectedStudentId,
          trackId: selectedTrackId,
          grade,
          issueDate,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(data.message || "Certificate issued successfully.");
        setShowIssueModal(false);
        await fetchCertificatesData();
      } else {
        setError(data.error || "Failed to issue certificate.");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  const isStudent = userRole === "STUDENT";
  const isExec = ["ADMIN", "CHAIR_PERSON"].includes(userRole);

  const filteredRecipients = students.filter((st) => {
    const isInst = st.role === "INSTRUCTOR";
    if (recipientCategory === "INSTRUCTOR" && !isInst) return false;
    if (recipientCategory === "STUDENT" && isInst) return false;
    if (isInst) return st.assignedTrackId === selectedTrackId;
    return st.enrollments?.some((en) => en.track.id === selectedTrackId);
  });

  const isStaffCert = (c: CertificateItem) =>
    students.some((s) => s.id === c.studentId && s.role === "INSTRUCTOR") ||
    c.grade?.toLowerCase().includes("leadership") ||
    c.grade?.toLowerCase().includes("lead") ||
    c.studentName?.toLowerCase().includes("eng.") ||
    c.studentEmail?.toLowerCase().includes("head@") ||
    c.studentEmail?.toLowerCase().includes("core@");

  // Available track filter options scoped strictly to tracks present (or all tracks for Exec)
  const filterTrackOptions = useMemo(() => {
    if (isExec) return tracks;
    const seen = new Map<string, string>();
    certificates.forEach((c) => {
      if (c.trackId && c.trackName) seen.set(c.trackId, c.trackName);
    });
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [isExec, tracks, certificates]);

  // Continuous filtered certificate list (NO pagination)
  const visibleCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates.filter((c) => {
      const matchesTrack =
        filterTrackId === "ALL" || c.trackId === filterTrackId || c.trackName === filterTrackId;
      if (!matchesTrack) return false;

      if (!isStudent) {
        const staffCert = isStaffCert(c);
        if (recipientFilter === "STUDENTS" && staffCert) return false;
        if (recipientFilter === "STAFF" && !staffCert) return false;
      }

      if (q) {
        const hitName = c.studentName.toLowerCase().includes(q);
        const hitTrack = c.trackName.toLowerCase().includes(q);
        const hitGrade = (c.grade || "").toLowerCase().includes(q);
        const hitSerial = (c.certificateNo || "").toLowerCase().includes(q);
        if (!hitName && !hitTrack && !hitGrade && !hitSerial) return false;
      }

      return true;
    });
  }, [certificates, filterTrackId, recipientFilter, searchQuery, isStudent, students]);

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav />

      <main className="flex-1 w-full min-w-0">
        {/* Adaptive Panoramic Aswan Banner (Matches Reference) */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 max-w-[1360px] w-[89%] mx-auto py-6 sm:py-8">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px]">
              <span>EELU ASWAN</span>
              <GraduationCap className="w-[18px] h-[18px]" strokeWidth={1.9} />
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.4vw,2.9rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">
              {isStudent ? (
                <>
                  My <span className="att-banner-accent">Certificates</span>
                </>
              ) : (
                <>
                  Accredited <span className="att-banner-accent">Certificates</span>
                </>
              )}
            </h1>
          </div>
        </section>

        {/* Achievements Sub-Navigation Bar Directly Below Banner */}
        <div
          className="w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="max-w-[1360px] w-[89%] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto">
              <Link
                href="/leaderboard"
                className="relative py-3.5 text-[15px] font-medium whitespace-nowrap text-[var(--sp-muted)] hover:text-[var(--sp-ink)] transition-colors"
              >
                Leaderboard
              </Link>

              <span className="relative py-3.5 text-[15px] font-semibold whitespace-nowrap text-[var(--sp-ink)]">
                Certificates
                <span className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t-full bg-[#ffbe38]" />
              </span>

              <Link
                href="/report"
                className="relative py-3.5 text-[15px] font-medium whitespace-nowrap text-[var(--sp-muted)] hover:text-[var(--sp-ink)] transition-colors"
              >
                {isStudent ? "Academic Transcript" : "Reports & Export"}
              </Link>
            </div>

            {isExec && (
              <div className="flex items-center gap-2.5 pb-3 sm:pb-0 flex-wrap">
                {userRole === "ADMIN" && signatoriesConfig && (
                  <button
                    type="button"
                    onClick={handleOpenSignatoriesModal}
                    className="sp-outline text-xs py-2 px-3.5 cursor-pointer"
                    title="Customize Certificate Signatures and Seal"
                  >
                    <Settings className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                    <span>Signatures &amp; Seal</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setRecipientCategory("STUDENT");
                    if (filteredRecipients.length > 0)
                      setSelectedStudentId(filteredRecipients[0].id);
                    setShowIssueModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0ea5e9] hover:bg-[#0284c7] text-xs font-bold transition-colors cursor-pointer shadow-sm"
                  style={{ color: "#FFFFFF" }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Issue Certificate</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Main Gallery Container (Continuous Vertical Scroll — Zero Pagination) */}
        <div className="max-w-[1360px] w-[89%] mx-auto pt-6 pb-14 space-y-6 no-print">
          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Toolbar Row: "Issued certificates {N}" + Search + All Tracks Dropdown */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.02em] text-[var(--sp-ink)] flex items-baseline gap-2.5">
                <span>Issued certificates</span>
                <span className="text-[19px] font-semibold text-[var(--sp-muted)]">
                  {visibleCertificates.length}
                </span>
              </h2>

              {/* Staff-Only Recipient Type Segmented Filter */}
              {!isStudent && certificates.length > 0 && (
                <div className="att-segmented inline-flex items-center p-1 rounded-[10px] border text-xs">
                  {(
                    [
                      { id: "ALL", label: "All" },
                      { id: "STUDENTS", label: "Students" },
                      { id: "STAFF", label: "Staff" },
                    ] as const
                  ).map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => setRecipientFilter(seg.id)}
                      className={`px-3 py-1 rounded-[7px] font-semibold transition-all cursor-pointer ${
                        recipientFilter === seg.id
                          ? "att-seg-active"
                          : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                      }`}
                    >
                      {seg.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative flex-1 sm:flex-none sm:w-64">
                <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search certificates"
                  aria-label="Search certificates"
                  className="w-full h-10 rounded-[10px] border pl-10 pr-4 text-sm focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              {userRole !== "INSTRUCTOR" && filterTrackOptions.length > 0 && (
                <select
                  aria-label="Filter by track"
                  value={filterTrackId}
                  onChange={(e) => setFilterTrackId(e.target.value)}
                  className="h-10 rounded-[10px] border px-3.5 pr-8 text-sm font-medium focus:outline-none focus:border-[#ffbe38] cursor-pointer"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  <option value="ALL">All tracks</option>
                  {filterTrackOptions.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* 3-Column Desktop / 2-Column Tablet / 1-Column Mobile Gallery */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-80 rounded-[16px] animate-pulse"
                  style={{ backgroundColor: "var(--sp-panel)" }}
                />
              ))}
            </div>
          ) : visibleCertificates.length === 0 ? (
            <div className="sp-box p-12 sm:p-16 text-center">
              <div
                className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center border"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-gold)",
                }}
              >
                <GraduationCap className="w-8 h-8" strokeWidth={1.7} />
              </div>
              <h3 className="font-bold text-lg text-[var(--sp-ink)]">
                {certificates.length === 0
                  ? isStudent
                    ? "No certificates issued yet"
                    : userRole === "INSTRUCTOR"
                    ? "No certificates issued for your track yet"
                    : "No certificates generated yet"
                  : "No certificates match your filter"}
              </h3>
              <p className="text-sm text-[var(--sp-muted)] mt-1.5 max-w-md mx-auto">
                {certificates.length === 0
                  ? isStudent
                    ? "Your official completion and excellence certificates will appear here once issued by EELU Aswan Student Branch."
                    : isExec
                    ? "Click 'Issue Certificate' above to award an official accredited certificate."
                    : "Certificates for students in your assigned track will appear here once issued by Branch Administration."
                  : "Try clearing the search query or selecting 'All tracks'."}
              </p>
              {certificates.length === 0 && isExec && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setShowIssueModal(true);
                  }}
                  className="mt-5 sp-btn cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Issue First Certificate</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCertificates.map((cert) => {
                const staffCert = isStaffCert(cert);
                const categoryLabel = (cert.grade || "Track Completion").toUpperCase();

                return (
                  <article
                    key={cert.id}
                    className="rounded-[16px] border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[#ffbe38]/60 group"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <div className="space-y-4">
                      {/* Uncropped Actual Official Certificate Thumbnail (16:11) */}
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewZoom(100);
                          setPreviewCert(cert);
                        }}
                        className="w-full aspect-[16/11] rounded-[10px] overflow-hidden border bg-white shadow-sm block cursor-pointer transition-transform duration-200 group-hover:scale-[1.01]"
                        style={{ borderColor: "var(--sp-line)" }}
                        title="Click to open large preview"
                      >
                        <CertificateThumbnail
                          cert={cert}
                          signatoriesConfig={signatoriesConfig}
                        />
                      </button>

                      {/* Metadata: Category, Title, Date */}
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-[1.2px] text-[var(--sp-gold)]">
                            <Award className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                            <span className="truncate">{categoryLabel}</span>
                          </span>

                          {isExec && (
                            <button
                              type="button"
                              onClick={() => handleRevoke(cert.id, cert.studentName)}
                              className="p-1 rounded-lg text-[var(--sp-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                              title="Revoke certificate"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <h3 className="mt-1.5 text-[19px] font-bold text-[var(--sp-ink)] leading-snug truncate">
                          {isStudent ? cert.trackName : cert.studentName}
                        </h3>

                        {!isStudent && (
                          <p className="text-xs font-medium text-[var(--sp-muted)] mt-0.5 truncate">
                            {cert.trackName} {staffCert ? "· Staff / Lead" : "· Student"}
                          </p>
                        )}

                        <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-[var(--sp-muted)]">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>Issued {formatIssueDate(cert.issueDate)}</span>
                        </p>
                      </div>
                    </div>

                    {/* Preview + Download PDF Action Buttons */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewZoom(100);
                          setPreviewCert(cert);
                        }}
                        className="sp-outline w-full py-2.5 px-3 text-[13.5px] font-semibold cursor-pointer"
                      >
                        <Eye className="w-4 h-4 shrink-0" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadPDF(cert)}
                        className="w-full py-2.5 px-3 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] font-bold text-[13.5px] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        style={{ color: "#061321" }}
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Large Preview Modal with Zoom & Download Controls (Official Certificate Template Preserved 100%) */}
      {previewCert && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col p-3 sm:p-5 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewCert(null);
          }}
        >
          {/* Sticky Top Toolbar */}
          <div
            className="no-print max-w-6xl w-full mx-auto mb-4 rounded-[14px] border px-4 py-3 flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Award className="w-5 h-5 text-[var(--sp-gold)] shrink-0" />
              <div className="min-w-0">
                <p className="font-bold text-sm text-[var(--sp-ink)] truncate">
                  {previewCert.studentName} — {previewCert.trackName}
                </p>
                <p className="text-[11px] font-mono text-[var(--sp-muted)]">
                  Serial: {previewCert.certificateNo} · Issued {formatIssueDate(previewCert.issueDate)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Zoom Controls */}
              <div
                className="inline-flex items-center rounded-[10px] border p-0.5"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.max(50, z - 15))}
                  title="Zoom out"
                  aria-label="Zoom out"
                  className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-mono font-bold text-[var(--sp-ink)] min-w-[48px] text-center">
                  {previewZoom}%
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewZoom((z) => Math.min(150, z + 15))}
                  title="Zoom in"
                  aria-label="Zoom in"
                  className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewZoom(100)}
                  title="Reset zoom"
                  aria-label="Reset zoom"
                  className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] font-bold text-xs cursor-pointer"
                style={{ color: "#061321" }}
              >
                <Printer className="w-4 h-4" />
                <span>Download PDF</span>
              </button>

              <button
                type="button"
                onClick={() => handleDownloadPNG(previewCert)}
                className="sp-outline py-2 px-3.5 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save PNG</span>
              </button>

              <button
                type="button"
                onClick={() => setPreviewCert(null)}
                aria-label="Close preview"
                className="p-2 rounded-[10px] border text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Zoomable Official Certificate Stage (Original Template Preserved 100%) */}
          <div className="flex-1 flex items-center justify-center overflow-auto py-2">
            <div
              style={{
                transform: `scale(${previewZoom / 100})`,
                transformOrigin: "top center",
                transition: "transform 160ms ease",
              }}
              className="max-w-5xl w-full"
            >
              <div
                style={{
                  backgroundColor: "#FFFFFF",
                  WebkitPrintColorAdjust: "exact",
                  printColorAdjust: "exact",
                }}
                className="bg-white border-[6px] border-[#C88A1A] rounded-3xl text-slate-800 relative shadow-2xl overflow-hidden print-cert max-w-5xl w-full flex flex-col md:flex-row min-h-[560px]"
              >
                {/* Left Column: Dark Navy Arch Pillar */}
                <div className="w-full md:w-40 bg-[#07172A] rounded-b-[2rem] md:rounded-b-none md:rounded-r-[2.5rem] p-4 flex flex-col items-center justify-between text-center border-b-4 md:border-b-0 md:border-r-4 border-[#C88A1A] text-white relative shadow-inner flex-shrink-0">
                  <div className="flex flex-col items-center">
                    <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-[#E5A93C] p-1 bg-[#0B1A2D] shadow-md mb-2">
                      <Image
                        src="/logo.jpeg"
                        alt="EELU Logo"
                        width={56}
                        height={56}
                        className="object-contain w-full h-full rounded-xl"
                      />
                    </div>
                    <span className="font-serif font-black text-xs text-[#F5F7FB] leading-tight">
                      EELU Aswan
                    </span>
                    <span className="text-[9px] text-[#E5A93C] font-bold tracking-wider uppercase">
                      Student Branch
                    </span>
                  </div>

                  <div className="my-4 p-3 rounded-2xl bg-[#0D1D32] border-2 border-[#E5A93C]/60 text-[#E5A93C] shadow-lg flex items-center justify-center relative">
                    <svg
                      className="w-12 h-12 text-[#E5A93C]"
                      viewBox="0 0 64 64"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M26 12C20 12 16 16 16 22C16 25 18 28 18 32C18 36 15 40 15 44C15 50 20 54 26 54C28 54 30 52 32 50C34 52 36 54 38 54C44 54 49 50 49 44C49 40 46 36 46 32C46 28 48 25 48 22C48 16 44 12 38 12C36 12 34 13 32 15C30 13 28 12 26 12Z"
                        stroke="#E5A93C"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <line
                        x1="32"
                        y1="15"
                        x2="32"
                        y2="49"
                        stroke="#E5A93C"
                        strokeWidth="2"
                        strokeDasharray="3 3"
                      />
                      <circle cx="24" cy="24" r="3" fill="#E5A93C" />
                      <circle cx="40" cy="24" r="3" fill="#E5A93C" />
                      <circle cx="22" cy="36" r="3" fill="#E5A93C" />
                      <circle cx="42" cy="36" r="3" fill="#E5A93C" />
                      <circle cx="28" cy="46" r="3" fill="#E5A93C" />
                      <circle cx="36" cy="46" r="3" fill="#E5A93C" />
                      <path d="M24 24L32 28L40 24" stroke="#E5A93C" strokeWidth="1.5" />
                      <path d="M22 36L32 36L42 36" stroke="#E5A93C" strokeWidth="1.5" />
                      <path d="M28 46L32 42L36 46" stroke="#E5A93C" strokeWidth="1.5" />
                    </svg>
                  </div>

                  <div className="mt-auto">
                    <span className="font-serif font-bold text-xs text-[#E5A93C] block leading-tight">
                      {previewCert.trackName}
                    </span>
                    <span className="text-[9px] text-slate-400 uppercase tracking-widest font-mono">
                      Specialization
                    </span>
                  </div>
                </div>

                {/* Center Content: Pure Ivory & Luxury Typography */}
                <div className="flex-1 p-6 sm:p-10 flex flex-col justify-between text-center relative bg-gradient-to-b from-white via-[#FCFAF5] to-white">
                  <div className="flex justify-end text-[11px] font-black text-[#C88A1A] tracking-[0.25em] uppercase font-mono">
                    2026 - 2027
                  </div>

                  <div className="my-2">
                    <h2 className="font-serif font-black text-3xl sm:text-5xl text-[#07172A] tracking-[0.18em] uppercase">
                      CERTIFICATE
                    </h2>
                    <div className="flex items-center justify-center gap-3 my-2">
                      <span className="h-[2px] w-12 bg-[#C88A1A]" />
                      <span className="text-xs sm:text-sm font-serif font-bold text-[#C88A1A] tracking-[0.3em] uppercase">
                        OF APPRECIATION
                      </span>
                      <span className="h-[2px] w-12 bg-[#C88A1A]" />
                    </div>
                  </div>

                  <div className="my-3">
                    <p className="text-xs sm:text-sm font-serif italic text-slate-600 mb-2">
                      This certificate is Presented to
                    </p>
                    <h3 className="text-3xl sm:text-5xl font-serif font-black text-[#C88A1A] inline-block border-b-2 border-[#C88A1A]/50 pb-1 px-6 tracking-wide drop-shadow-sm">
                      {previewCert.studentName}
                    </h3>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-700 max-w-xl mx-auto leading-relaxed my-3 font-medium">
                    In recognition of successfully attending and completing all sessions of the{" "}
                    <strong className="text-[#07172A] font-bold">
                      {previewCert.trackName} Track
                    </strong>{" "}
                    organized by{" "}
                    <strong className="text-[#07172A] font-bold">
                      EELU Aswan Student Branch
                    </strong>
                    .<br />
                    Thank you for your commitment, curiosity, and active participation.
                  </p>

                  <div className="flex flex-wrap items-center justify-around gap-4 pt-6 border-t border-slate-200 mt-6 text-xs">
                    {(
                      signatoriesConfig?.certificateSignatories?.filter((s) => s.enabled) ||
                      DEFAULT_SIGNATORIES
                    ).map((sig, sIdx) => (
                      <div key={sIdx} className="text-center min-w-[130px]">
                        <span
                          className="font-serif italic font-bold text-slate-800 text-base block mb-0.5 tracking-wide drop-shadow-sm"
                          style={{
                            fontFamily:
                              "'Dancing Script', 'Brush Script MT', 'Great Vibes', 'Caveat', cursive, serif",
                          }}
                        >
                          {sig.name}
                        </span>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">
                          {sig.role}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                    <span>Serial: {previewCert.certificateNo}</span>
                    <span>Date: {previewCert.issueDate}</span>
                  </div>
                </div>

                {/* Right Column: Dark Navy Tech Pillar */}
                <div className="w-24 bg-[#07172A] rounded-l-[2.5rem] p-3 hidden lg:flex flex-col items-center justify-between border-l-4 border-[#C88A1A] text-[#E5A93C] relative shadow-inner overflow-hidden py-6 flex-shrink-0">
                  <div className="w-7 h-7 rounded-lg border border-[#E5A93C]/40 flex items-center justify-center text-[10px] font-mono text-[#E5A93C] mb-2 opacity-80">
                    EELU
                  </div>
                  <div className="relative my-auto flex flex-col items-center">
                    <div className="w-13 h-13 rounded-xl border-2 border-[#E5A93C] bg-[#0B1A2D] flex items-center justify-center font-black font-mono text-sm shadow-xl text-[#E5A93C] z-10 px-1">
                      {previewCert.trackName
                        .replace(/[^A-Za-z]/g, "")
                        .slice(0, 3)
                        .toUpperCase() || "ENG"}
                    </div>
                    <div className="w-0.5 h-5 bg-gradient-to-b from-[#E5A93C] to-transparent my-1" />
                    <span className="text-[8px] font-black tracking-widest text-[#E5A93C] uppercase font-mono">
                      VERIFIED
                    </span>
                  </div>
                  <div className="text-[9px] text-slate-500 font-mono tracking-tighter opacity-70">
                    &lt;/&gt; 2026
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Issue Certificate (Preserved Intact) */}
      {showIssueModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4 no-print"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowIssueModal(false);
          }}
        >
          <div
            className="w-full max-w-lg rounded-[18px] border p-6 sm:p-7 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-bold text-[var(--sp-ink)] flex items-center gap-2">
                <Award className="w-5 h-5 text-[var(--sp-gold)]" />
                Issue Accredited Certificate
              </h3>
              <button
                type="button"
                onClick={() => setShowIssueModal(false)}
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[var(--sp-muted)] mb-4">
              Certificates are authenticated with official supervisor credentials and unique serial numbers.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-bold">
                {error}
              </div>
            )}

            <div
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border mb-4"
              style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                onClick={() => {
                  setRecipientCategory("STUDENT");
                  setSelectedStudentId("");
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  recipientCategory === "STUDENT"
                    ? "bg-[#ffbe38] text-[#061321]"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                }`}
                style={recipientCategory === "STUDENT" ? { color: "#061321" } : undefined}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecipientCategory("INSTRUCTOR");
                  setSelectedStudentId("");
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  recipientCategory === "INSTRUCTOR"
                    ? "bg-[#ffbe38] text-[#061321]"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                }`}
                style={recipientCategory === "INSTRUCTOR" ? { color: "#061321" } : undefined}
              >
                Staff / Lead
              </button>
            </div>

            <form onSubmit={handleIssue} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Select Track *
                </label>
                <select
                  value={selectedTrackId}
                  onChange={(e) => setSelectedTrackId(e.target.value)}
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
                  Select {recipientCategory === "INSTRUCTOR" ? "Instructor / Head" : "Student"} *
                </label>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  <option value="" disabled>
                    -- Select {recipientCategory === "INSTRUCTOR" ? "Instructor / Head" : "Student"} --
                  </option>
                  {filteredRecipients.length === 0 ? (
                    <option value="" disabled>
                      No {recipientCategory === "INSTRUCTOR" ? "instructors" : "enrolled students"} found in this track
                    </option>
                  ) : (
                    filteredRecipients.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}{" "}
                        {st.role === "INSTRUCTOR" ? `[${st.trackTeamRole || "STAFF"}]` : ""} (
                        {st.email})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Grade / Category *
                  </label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <option value="Distinction">Distinction</option>
                    <option value="Honors">With Honors</option>
                    <option value="Leadership Award">Leadership &amp; Excellence Award</option>
                    <option value="Excellent">Excellent</option>
                    <option value="Completed">Track Completion</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Issue Date *
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              </div>

              <div
                className="pt-4 border-t flex items-center justify-end gap-3"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => setShowIssueModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedStudentId}
                  className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? "Generating..." : "Generate Certificate"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Signatories Customization Modal (Preserved Intact) */}
      {showSignatoriesModal && editingConfig && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto no-print"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSignatoriesModal(false);
          }}
        >
          <div
            className="w-full max-w-2xl rounded-[18px] border p-6 shadow-2xl space-y-5 my-auto"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div
              className="flex items-center justify-between border-b pb-3"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-[var(--sp-gold)]" />
                <h3 className="font-bold text-base text-[var(--sp-ink)]">
                  Certificate Signatures &amp; Seal Control
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSignatoriesModal(false)}
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSignatories} className="space-y-4">
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between"
                style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
              >
                <div>
                  <span className="font-bold text-xs block text-[var(--sp-ink)]">
                    Official Branch Seal
                  </span>
                  <span className="text-[11px] text-[var(--sp-muted)]">
                    Display verified badge and seal on certificate documents
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingConfig.showOfficialSeal}
                    onChange={(e) =>
                      setEditingConfig({
                        ...editingConfig,
                        showOfficialSeal: e.target.checked,
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#ffbe38]" />
                </label>
              </div>

              {editingConfig.showOfficialSeal && (
                <div>
                  <label className="text-xs font-semibold text-[var(--sp-muted)] block mb-1">
                    Seal Inscription Text
                  </label>
                  <input
                    type="text"
                    value={editingConfig.sealText}
                    onChange={(e) =>
                      setEditingConfig({
                        ...editingConfig,
                        sealText: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border px-3.5 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              )}

              <div
                className="space-y-3 pt-3 border-t"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[var(--sp-gold)] uppercase tracking-wider block">
                    Certificate Signatories
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextOrder = (editingConfig.certificateSignatories?.length || 0) + 1;
                      setEditingConfig({
                        ...editingConfig,
                        certificateSignatories: [
                          ...(editingConfig.certificateSignatories || []),
                          { name: "", role: "", order: nextOrder, enabled: true },
                        ],
                      });
                    }}
                    className="text-xs font-semibold text-[var(--sp-gold)] hover:underline cursor-pointer"
                  >
                    + Add Signatory
                  </button>
                </div>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {(editingConfig.certificateSignatories || []).map((sig, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border flex flex-wrap sm:flex-nowrap items-center gap-2"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <input
                        type="text"
                        placeholder="Signatory Name"
                        value={sig.name}
                        onChange={(e) => {
                          const copy = [...editingConfig.certificateSignatories];
                          copy[idx].name = e.target.value;
                          setEditingConfig({
                            ...editingConfig,
                            certificateSignatories: copy,
                          });
                        }}
                        className="flex-1 min-w-[140px] rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />
                      <input
                        type="text"
                        placeholder="Title / Role"
                        value={sig.role}
                        onChange={(e) => {
                          const copy = [...editingConfig.certificateSignatories];
                          copy[idx].role = e.target.value;
                          setEditingConfig({
                            ...editingConfig,
                            certificateSignatories: copy,
                          });
                        }}
                        className="flex-1 min-w-[140px] rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />
                      <label className="flex items-center gap-1 text-[11px] text-[var(--sp-muted)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sig.enabled}
                          onChange={(e) => {
                            const copy = [...editingConfig.certificateSignatories];
                            copy[idx].enabled = e.target.checked;
                            setEditingConfig({
                              ...editingConfig,
                              certificateSignatories: copy,
                            });
                          }}
                        />
                        <span>Active</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const copy = editingConfig.certificateSignatories.filter(
                            (_, i) => i !== idx
                          );
                          setEditingConfig({
                            ...editingConfig,
                            certificateSignatories: copy,
                          });
                        }}
                        className="p-1 text-[var(--sp-muted)] hover:text-rose-500 cursor-pointer"
                        title="Remove Signatory"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="pt-3 border-t flex justify-end gap-2.5"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => setShowSignatoriesModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSignatories}
                  className="sp-btn text-xs py-2 px-5 cursor-pointer disabled:opacity-50"
                >
                  {savingSignatories ? "Saving..." : "Save Configuration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
