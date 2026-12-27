"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import AdminShell from "@/components/AdminShell";
import PortalFooter from "@/components/PortalFooter";
import MasterCertificateSvg from "@/components/MasterCertificateSvg";
import CertificateStudioModal, {
  StudioStudentOption,
} from "@/components/CertificateStudioModal";
import {
  CertificateRecord,
  CertificateSignatory,
  TrackCertificatePreset,
  resolveCertificateRenderData,
} from "@/lib/certificateConfig";
import {
  downloadCertificatePdf,
  downloadCertificatePng,
  generateCertificateQrDataUrl,
} from "@/lib/certificatePdf";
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
  Upload,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  Loader2,
} from "lucide-react";

interface SignatoriesConfig {
  showOfficialSeal: boolean;
  sealText: string;
  reportSignatories: CertificateSignatory[];
  certificateSignatories: CertificateSignatory[];
}

function formatIssueDate(raw: string) {
  const d = new Date(raw);
  if (isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function CertificatesPage() {
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [students, setStudents] = useState<StudioStudentOption[]>([]);
  const [tracks, setTracks] = useState<Array<{ id: string; name: string }>>([]);
  const [trackPresets, setTrackPresets] = useState<
    Record<string, TrackCertificatePreset>
  >({});
  const [userRole, setUserRole] = useState<string>("STUDENT");
  const [loading, setLoading] = useState(true);
  const [filterTrackId, setFilterTrackId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [recipientFilter, setRecipientFilter] = useState<"ALL" | "STUDENTS" | "STAFF">(
    "ALL"
  );

  // Dynamic Signatories Configuration
  const [signatoriesConfig, setSignatoriesConfig] =
    useState<SignatoriesConfig | null>(null);
  const [showSignatoriesModal, setShowSignatoriesModal] = useState(false);
  const [editingConfig, setEditingConfig] = useState<SignatoriesConfig | null>(null);
  const [savingSignatories, setSavingSignatories] = useState(false);
  const [sigUploadError, setSigUploadError] = useState<string | null>(null);

  // Certificate Studio Modal
  const [showStudioModal, setShowStudioModal] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Large Preview Modal with Zoom & Direct 300-DPI A4 PDF Download
  const [previewCert, setPreviewCert] = useState<CertificateRecord | null>(null);
  const [previewQr, setPreviewQr] = useState<string | null>(null);
  const [previewZoom, setPreviewZoom] = useState<number>(100);
  const [exportingCertId, setExportingCertId] = useState<string | null>(null);
  const previewSvgRef = useRef<SVGSVGElement | null>(null);

  // Hidden offscreen SVG exporter for 1-click "Download PDF" from cards
  const [directExportCert, setDirectExportCert] = useState<CertificateRecord | null>(
    null
  );
  const [directExportQr, setDirectExportQr] = useState<string | null>(null);
  const directExportSvgRef = useRef<SVGSVGElement | null>(null);

  const fetchCertificatesData = async () => {
    try {
      const [meRes, certRes, tracksRes, sigRes] = await Promise.all([
        fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/certificates", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/tracks?summary=true").then((r) => r.json()),
        fetch("/api/admin/signatories", { cache: "no-store" }).then((r) => r.json()),
      ]);

      const role = meRes.user?.role || "STUDENT";
      setUserRole(role);
      if (sigRes.config) setSignatoriesConfig(sigRes.config);
      if (sigRes.trackPresets || certRes.trackPresets) {
        setTrackPresets(certRes.trackPresets || sigRes.trackPresets || {});
      }
      if (certRes.certificates) setCertificates(certRes.certificates);
      if (certRes.students) setStudents(certRes.students);
      if (tracksRes.tracks) setTracks(tracksRes.tracks);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificatesData();
  }, []);

  // Generate QR code whenever previewCert changes
  useEffect(() => {
    if (!previewCert) {
      setPreviewQr(null);
      return;
    }
    let active = true;
    generateCertificateQrDataUrl(previewCert.certificateNo).then((url) => {
      if (active) setPreviewQr(url);
    });
    return () => {
      active = false;
    };
  }, [previewCert?.certificateNo]);

  // Execute 1-click A4 PDF download once hidden SVG + QR are mounted
  useEffect(() => {
    if (!directExportCert || !directExportQr) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        if (directExportSvgRef.current) {
          await downloadCertificatePdf(
            directExportSvgRef.current,
            `EELU_Certificate_${directExportCert.studentName}_${directExportCert.certificateNo}`
          );
        }
      } catch (e) {
        console.error(e);
        if (active) setError("Failed to generate A4 PDF. Please try Preview -> Print.");
      } finally {
        if (active) {
          setExportingCertId(null);
          setDirectExportCert(null);
          setDirectExportQr(null);
        }
      }
    }, 120);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [directExportCert, directExportQr]);

  const fallbackSignatories = useMemo(
    () => signatoriesConfig?.certificateSignatories || [],
    [signatoriesConfig]
  );

  const handleOpenSignatoriesModal = () => {
    if (signatoriesConfig) {
      setSigUploadError(null);
      setEditingConfig(JSON.parse(JSON.stringify(signatoriesConfig)));
      setShowSignatoriesModal(true);
    }
  };

  const handleSignatureImageUpload = (idx: number, file: File | null) => {
    if (!file || !editingConfig) return;
    setSigUploadError(null);

    if (!["image/png", "image/webp"].includes(file.type)) {
      setSigUploadError(
        "Please upload a transparent PNG or WebP image for the signature."
      );
      return;
    }
    if (file.size > 380 * 1024) {
      setSigUploadError("Signature image must be under 380 KB.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl.startsWith("data:image/")) return;
      const copy = [...editingConfig.certificateSignatories];
      copy[idx] = { ...copy[idx], signatureDataUrl: dataUrl };
      setEditingConfig({ ...editingConfig, certificateSignatories: copy });
    };
    reader.readAsDataURL(file);
  };

  const moveEditingSignatory = (idx: number, dir: -1 | 1) => {
    if (!editingConfig) return;
    const target = idx + dir;
    if (target < 0 || target >= editingConfig.certificateSignatories.length) return;
    const copy = [...editingConfig.certificateSignatories];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    setEditingConfig({
      ...editingConfig,
      certificateSignatories: copy.map((s, i) => ({ ...s, order: i + 1 })),
    });
  };

  const handleSaveSignatories = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingConfig) return;
    setSavingSignatories(true);
    setSigUploadError(null);
    try {
      const res = await fetch("/api/admin/signatories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingConfig),
      });
      const data = await res.json();
      if (res.ok && data.config) {
        setSignatoriesConfig(data.config);
        setShowSignatoriesModal(false);
        setSuccess("Signatories and signature assets saved successfully.");
      } else {
        setSigUploadError(data.error || "Failed to save signatories.");
      }
    } catch {
      setSigUploadError("Network error while saving signatories.");
    } finally {
      setSavingSignatories(false);
    }
  };

  const handleDirectCardDownloadPdf = async (cert: CertificateRecord) => {
    setError(null);
    setExportingCertId(cert.id);
    setDirectExportCert(cert);
    const qr = await generateCertificateQrDataUrl(cert.certificateNo);
    setDirectExportQr(qr || "NONE");
  };

  const handlePreviewDownloadPdf = async () => {
    if (!previewCert || !previewSvgRef.current) return;
    setExportingCertId(previewCert.id);
    try {
      await downloadCertificatePdf(
        previewSvgRef.current,
        `EELU_Certificate_${previewCert.studentName}_${previewCert.certificateNo}`
      );
    } catch (e) {
      console.error(e);
      setError("Failed to generate A4 PDF.");
    } finally {
      setExportingCertId(null);
    }
  };

  const handlePreviewDownloadPng = async () => {
    if (!previewCert || !previewSvgRef.current) return;
    setExportingCertId(previewCert.id);
    try {
      await downloadCertificatePng(
        previewSvgRef.current,
        `EELU_Certificate_${previewCert.studentName}_${previewCert.certificateNo}`
      );
    } catch (e) {
      console.error(e);
      setError("Failed to export 300-DPI PNG.");
    } finally {
      setExportingCertId(null);
    }
  };

  const handleRevoke = async (id: string, name: string) => {
    if (
      !confirm(
        `Are you sure you want to revoke and delete the certificate for ${name}?`
      )
    )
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

  const isStudent = userRole === "STUDENT";
  const isExec = ["ADMIN", "CHAIR_PERSON"].includes(userRole);

  const isStaffCert = (c: CertificateRecord) =>
    students.some((s) => s.id === c.studentId && s.role === "INSTRUCTOR") ||
    c.grade?.toLowerCase().includes("leadership") ||
    c.grade?.toLowerCase().includes("lead") ||
    c.studentName?.toLowerCase().includes("eng.") ||
    c.studentEmail?.toLowerCase().includes("head@") ||
    c.studentEmail?.toLowerCase().includes("core@");

  const filterTrackOptions = useMemo(() => {
    if (isExec) return tracks;
    const seen = new Map<string, string>();
    certificates.forEach((c) => {
      if (c.trackId && c.trackName) seen.set(c.trackId, c.trackName);
    });
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [isExec, tracks, certificates]);

  const visibleCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates.filter((c) => {
      const matchesTrack =
        filterTrackId === "ALL" ||
        c.trackId === filterTrackId ||
        c.trackName === filterTrackId;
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

  const previewResolved = useMemo(() => {
    if (!previewCert) return null;
    return resolveCertificateRenderData(
      previewCert,
      fallbackSignatories,
      trackPresets
    );
  }, [previewCert, fallbackSignatories, trackPresets]);

  const directExportResolved = useMemo(() => {
    if (!directExportCert) return null;
    return resolveCertificateRenderData(
      directExportCert,
      fallbackSignatories,
      trackPresets
    );
  }, [directExportCert, fallbackSignatories, trackPresets]);

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <style jsx global>{`
        @media print {
          @page {
            size: 297mm 210mm;
            margin: 0;
          }
        }
      `}</style>

      <TopNav />

      <main className="flex-1 w-full min-w-0">
        {/* Adaptive Panoramic Aswan Banner */}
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

        {/* Achievements Sub-Navigation Bar (Students & Instructors) */}
        {!isExec && (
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
            </div>
          </div>
        )}

        {/* Main Gallery Container (Wrapped in AdminShell for Execs; Continuous Vertical Scroll) */}
        <div className="max-w-[1360px] w-[89%] mx-auto pt-6 pb-14 no-print">
          <AdminShell active="certificates" userRole={isExec ? userRole : null}>
          <div className="space-y-6">
          {isExec && (
            <div className="flex items-center justify-end gap-2.5 flex-wrap">
              {userRole === "ADMIN" && signatoriesConfig && (
                <button
                  type="button"
                  onClick={handleOpenSignatoriesModal}
                  className="sp-outline text-xs py-2 px-3.5 cursor-pointer"
                  title="Manage Official Signatures, Images, and Seal"
                >
                  <Settings className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                  <span>Signatures &amp; Seal</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowStudioModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] text-xs font-bold transition-colors cursor-pointer shadow-sm"
                style={{ color: "#061321" }}
              >
                <Plus className="w-4 h-4" />
                <span>Issue Certificate</span>
              </button>
            </div>
          )}
          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Toolbar Row */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.02em] text-[var(--sp-ink)] flex items-baseline gap-2.5">
                <span>Issued certificates</span>
                <span className="text-[19px] font-semibold text-[var(--sp-muted)]">
                  {visibleCertificates.length}
                </span>
              </h2>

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
                    ? "Click 'Issue Certificate' above to open the Certificate Studio and generate official A4 print-ready certificates."
                    : "Certificates for students in your assigned track will appear here once issued by Branch Administration."
                  : "Try clearing the search query or selecting 'All tracks'."}
              </p>
              {certificates.length === 0 && isExec && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setShowStudioModal(true);
                  }}
                  className="mt-5 sp-btn cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Open Certificate Studio</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCertificates.map((cert) => {
                const staffCert = isStaffCert(cert);
                const resolved = resolveCertificateRenderData(
                  cert,
                  fallbackSignatories,
                  trackPresets
                );
                const categoryLabel = `CERTIFICATE ${resolved.ribbonText}`;
                const isExportingThis = exportingCertId === cert.id;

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
                      {/* Uncropped A4 Landscape Official Master Certificate Thumbnail */}
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewZoom(100);
                          setPreviewCert(cert);
                        }}
                        className="w-full aspect-[297/210] rounded-[10px] overflow-hidden border bg-white shadow-sm block cursor-pointer transition-transform duration-200 group-hover:scale-[1.01]"
                        style={{ borderColor: "var(--sp-line)" }}
                        title="Click to open large preview"
                      >
                        <MasterCertificateSvg data={resolved} />
                      </button>

                      {/* Metadata: Category, Title, Date */}
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[1.1px] text-[var(--sp-gold)]">
                            <Award className="w-3.5 h-3.5 shrink-0" strokeWidth={1.9} />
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
                          {isStudent ? resolved.displayTrackName : cert.studentName}
                        </h3>

                        {!isStudent && (
                          <p className="text-xs font-medium text-[var(--sp-muted)] mt-0.5 truncate">
                            {resolved.displayTrackName}{" "}
                            {staffCert ? "· Staff / Lead" : "· Student"}
                            {resolved.trainingHours
                              ? ` · ${resolved.trainingHours}h`
                              : ""}
                          </p>
                        )}

                        <p className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-[var(--sp-muted)]">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span>Issued {formatIssueDate(cert.issueDate)}</span>
                        </p>
                      </div>
                    </div>

                    {/* Preview + Direct 300-DPI A4 PDF Download Buttons */}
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
                        disabled={isExportingThis}
                        onClick={() => handleDirectCardDownloadPdf(cert)}
                        className="w-full py-2.5 px-3 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] font-bold text-[13.5px] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                        style={{ color: "#061321" }}
                      >
                        {isExportingThis ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <Download className="w-4 h-4 shrink-0" />
                        )}
                        <span>{isExportingThis ? "Exporting..." : "Download PDF"}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          </div>
          </AdminShell>
        </div>
      </main>

      <PortalFooter />

      {/* Offscreen Mount for Direct 1-Click 300-DPI A4 PDF Export */}
      {directExportResolved && (
        <div
          aria-hidden="true"
          className="fixed -left-[9999px] top-0 w-[1485px] h-[1050px] pointer-events-none opacity-0 no-print"
        >
          <MasterCertificateSvg
            svgRef={directExportSvgRef}
            data={directExportResolved}
            qrDataUrl={directExportQr === "NONE" ? null : directExportQr}
          />
        </div>
      )}

      {/* Large Preview Modal with Zoom, 300-DPI A4 PDF Export, Vector Print, PNG & Verify */}
      {previewCert && previewResolved && (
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
                  {previewCert.studentName} — {previewResolved.displayTrackName}
                </p>
                <p className="text-[11px] font-mono text-[var(--sp-muted)]">
                  ID: {previewCert.certificateNo} · Issued{" "}
                  {formatIssueDate(previewCert.issueDate)}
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
                disabled={exportingCertId === previewCert.id}
                onClick={handlePreviewDownloadPdf}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#ffbe38] hover:bg-[#ffd068] font-bold text-xs cursor-pointer disabled:opacity-60"
                style={{ color: "#061321" }}
              >
                {exportingCertId === previewCert.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Download PDF (A4)</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="sp-outline py-2 px-3 text-xs font-semibold cursor-pointer"
                title="Print Vector A4 Landscape"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>

              <button
                type="button"
                disabled={exportingCertId === previewCert.id}
                onClick={handlePreviewDownloadPng}
                className="sp-outline py-2 px-3 text-xs font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>300 DPI PNG</span>
              </button>

              <Link
                href={`/verify?code=${encodeURIComponent(previewCert.certificateNo)}`}
                target="_blank"
                className="sp-outline py-2 px-3 text-xs font-semibold"
                title="Open public verification page"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Verify</span>
              </Link>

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

          {/* Zoomable Official Master Certificate Stage */}
          <div className="flex-1 flex items-center justify-center overflow-auto py-2">
            <div
              style={{
                transform: `scale(${previewZoom / 100})`,
                transformOrigin: "top center",
                transition: "transform 160ms ease",
              }}
              className="max-w-[1120px] w-full"
            >
              <div className="print-cert bg-white rounded-2xl overflow-hidden shadow-2xl">
                <MasterCertificateSvg
                  svgRef={previewSvgRef}
                  data={previewResolved}
                  qrDataUrl={previewQr}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Official Certificate Studio Modal (Admin / Chairperson) */}
      {showStudioModal && isExec && (
        <CertificateStudioModal
          tracks={tracks}
          students={students}
          signatories={fallbackSignatories}
          trackPresets={trackPresets}
          canSaveTrackPreset={userRole === "ADMIN"}
          onClose={() => setShowStudioModal(false)}
          onIssued={async (msg) => {
            setSuccess(msg);
            await fetchCertificatesData();
          }}
          onTrackPresetsUpdated={(presets) => setTrackPresets(presets)}
        />
      )}

      {/* Main Admin Signatories & Signature Image Assets Manager */}
      {showSignatoriesModal && editingConfig && userRole === "ADMIN" && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto no-print"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSignatoriesModal(false);
          }}
        >
          <div
            className="w-full max-w-3xl rounded-[18px] border p-6 shadow-2xl space-y-5 my-auto"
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
                <div>
                  <h3 className="font-bold text-base text-[var(--sp-ink)]">
                    Certificate Signatures &amp; Official Seal
                  </h3>
                  <p className="text-[11px] text-[var(--sp-muted)]">
                    Upload transparent PNG/WebP signature assets (stored privately; never exposed publicly).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSignatoriesModal(false)}
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sigUploadError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-semibold">
                {sigUploadError}
              </div>
            )}

            <form onSubmit={handleSaveSignatories} className="space-y-4">
              <div
                className="p-3.5 rounded-xl border flex items-center justify-between"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <div>
                  <span className="font-bold text-xs block text-[var(--sp-ink)]">
                    Official Branch Seal
                  </span>
                  <span className="text-[11px] text-[var(--sp-muted)]">
                    Display verified seal setting on official documents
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

              <div
                className="space-y-3 pt-3 border-t"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[var(--sp-gold)] uppercase tracking-wider block">
                    Authorized Signatories (1–5 displayed per certificate)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const nextOrder =
                        (editingConfig.certificateSignatories?.length || 0) + 1;
                      setEditingConfig({
                        ...editingConfig,
                        certificateSignatories: [
                          ...(editingConfig.certificateSignatories || []),
                          {
                            id: `sig_${Date.now()}`,
                            name: "",
                            role: "",
                            order: nextOrder,
                            enabled: true,
                            signatureAssetId: null,
                            signatureDataUrl: null,
                          },
                        ],
                      });
                    }}
                    className="text-xs font-semibold text-[var(--sp-gold)] hover:underline cursor-pointer"
                  >
                    + Add Signatory
                  </button>
                </div>

                <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {(editingConfig.certificateSignatories || []).map((sig, idx) => (
                    <div
                      key={sig.id || idx}
                      className="p-3.5 rounded-xl border space-y-2.5"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveEditingSignatory(idx, -1)}
                            disabled={idx === 0}
                            className="p-0.5 text-[var(--sp-muted)] hover:text-[var(--sp-ink)] disabled:opacity-30 cursor-pointer"
                            title="Move up"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveEditingSignatory(idx, 1)}
                            disabled={
                              idx === editingConfig.certificateSignatories.length - 1
                            }
                            className="p-0.5 text-[var(--sp-muted)] hover:text-[var(--sp-ink)] disabled:opacity-30 cursor-pointer"
                            title="Move down"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <input
                          type="text"
                          placeholder="Full Name (e.g. ENG. Abdelrahman Mahmoud)"
                          value={sig.name}
                          onChange={(e) => {
                            const copy = [...editingConfig.certificateSignatories];
                            copy[idx] = { ...copy[idx], name: e.target.value };
                            setEditingConfig({
                              ...editingConfig,
                              certificateSignatories: copy,
                            });
                          }}
                          className="flex-1 min-w-[150px] rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                          style={{
                            backgroundColor: "var(--sp-panel)",
                            borderColor: "var(--sp-line)",
                            color: "var(--sp-ink)",
                          }}
                        />

                        <input
                          type="text"
                          placeholder="Position (e.g. Branch Supervisor)"
                          value={sig.role}
                          onChange={(e) => {
                            const copy = [...editingConfig.certificateSignatories];
                            copy[idx] = { ...copy[idx], role: e.target.value };
                            setEditingConfig({
                              ...editingConfig,
                              certificateSignatories: copy,
                            });
                          }}
                          className="flex-1 min-w-[150px] rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                          style={{
                            backgroundColor: "var(--sp-panel)",
                            borderColor: "var(--sp-line)",
                            color: "var(--sp-ink)",
                          }}
                        />

                        <label className="flex items-center gap-1 text-[11px] text-[var(--sp-muted)] cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={sig.enabled}
                            onChange={(e) => {
                              const copy = [...editingConfig.certificateSignatories];
                              copy[idx] = { ...copy[idx], enabled: e.target.checked };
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
                          className="p-1 text-[var(--sp-muted)] hover:text-rose-500 cursor-pointer shrink-0"
                          title="Remove Signatory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Transparent Signature Asset Upload Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pl-6">
                        <div className="flex items-center gap-3">
                          {sig.signatureDataUrl ? (
                            <div className="h-10 px-3 rounded-lg bg-white border border-slate-300 flex items-center justify-center">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={sig.signatureDataUrl}
                                alt={`${sig.name} signature`}
                                className="max-h-8 max-w-[140px] object-contain"
                              />
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--sp-muted)] italic">
                              No signature image uploaded (blank signing space)
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold text-[var(--sp-ink)] hover:border-[#ffbe38] cursor-pointer" style={{ borderColor: "var(--sp-line)" }}>
                            <Upload className="w-3 h-3 text-[var(--sp-gold)]" />
                            <span>
                              {sig.signatureDataUrl ? "Replace PNG" : "Upload PNG"}
                            </span>
                            <input
                              type="file"
                              accept="image/png,image/webp"
                              className="hidden"
                              onChange={(e) =>
                                handleSignatureImageUpload(
                                  idx,
                                  e.target.files?.[0] || null
                                )
                              }
                            />
                          </label>

                          {sig.signatureDataUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                const copy = [...editingConfig.certificateSignatories];
                                copy[idx] = {
                                  ...copy[idx],
                                  signatureDataUrl: null,
                                  signatureAssetId: null,
                                };
                                setEditingConfig({
                                  ...editingConfig,
                                  certificateSignatories: copy,
                                });
                              }}
                              className="text-[11px] font-semibold text-rose-400 hover:underline cursor-pointer"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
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
