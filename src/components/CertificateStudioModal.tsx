"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from "lucide-react";
import MasterCertificateSvg from "@/components/MasterCertificateSvg";
import {
  CERTIFICATE_TYPE_PRESETS,
  CertificateMetadata,
  CertificateSignatory,
  CertificateSkill,
  CertificateType,
  ResolvedCertificateData,
  SKILL_ICON_OPTIONS,
  SkillIconKey,
  TrackCertificatePreset,
  WATERMARK_OPTIONS,
  WatermarkKey,
  formatTrackDisplayName,
  getDefaultAcademicYear,
  inferTrackPreset,
} from "@/lib/certificateConfig";
import {
  downloadCertificatePdf,
  generateCertificateQrDataUrl,
} from "@/lib/certificatePdf";

export interface StudioStudentOption {
  id: string;
  name: string;
  email: string;
  role?: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  enrollments: Array<{ track: { id: string; name: string } }>;
}

interface CertificateStudioModalProps {
  tracks: Array<{ id: string; name: string }>;
  students: StudioStudentOption[];
  signatories: CertificateSignatory[];
  trackPresets: Record<string, TrackCertificatePreset>;
  canSaveTrackPreset: boolean;
  onClose: () => void;
  onIssued: (message: string) => Promise<void>;
  onTrackPresetsUpdated: (presets: Record<string, TrackCertificatePreset>) => void;
}

export default function CertificateStudioModal({
  tracks,
  students,
  signatories,
  trackPresets,
  canSaveTrackPreset,
  onClose,
  onIssued,
  onTrackPresetsUpdated,
}: CertificateStudioModalProps) {
  const [recipientCategory, setRecipientCategory] = useState<"STUDENT" | "INSTRUCTOR">(
    "STUDENT"
  );
  const [issueMode, setIssueMode] = useState<"SINGLE" | "BATCH">("SINGLE");
  const [selectedTrackId, setSelectedTrackId] = useState<string>(tracks[0]?.id || "");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [recipientSearch, setRecipientSearch] = useState("");

  // Certificate configuration state
  const [certificateType, setCertificateType] = useState<CertificateType>("COMPLETION");
  const [ribbonText, setRibbonText] = useState("OF COMPLETION");
  const [academicYear, setAcademicYear] = useState(() => getDefaultAcademicYear());
  const [issueDate, setIssueDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [introText, setIntroText] = useState(
    "This certificate is proudly presented to"
  );
  const [completionPrefix, setCompletionPrefix] = useState(
    "For successfully completing the"
  );
  const [displayTrackName, setDisplayTrackName] = useState("");
  const [appreciationText, setAppreciationText] = useState("");
  const [includeHours, setIncludeHours] = useState(true);
  const [trainingHours, setTrainingHours] = useState<number>(40);
  const [skills, setSkills] = useState<CertificateSkill[]>([
    { label: "Core Skills", icon: "code" },
  ]);
  const [watermarkKey, setWatermarkKey] = useState<WatermarkKey>("academic");
  const [showQr, setShowQr] = useState(true);

  // Per-issuance signatory selection & order (1 to 5)
  const [selectedSigs, setSelectedSigs] = useState<CertificateSignatory[]>(() =>
    signatories
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((s, idx) => ({ ...s, order: idx + 1 }))
  );

  const [previewQr, setPreviewQr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savingPreset, setSavingPreset] = useState(false);
  const [exportingSample, setExportingSample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [presetSavedNotice, setPresetSavedNotice] = useState<string | null>(null);

  const previewSvgRef = useRef<SVGSVGElement | null>(null);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedTrackId) || tracks[0] || null,
    [tracks, selectedTrackId]
  );

  // Eligible recipients for selected track + category
  const eligibleRecipients = useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    return students.filter((st) => {
      const isInst = st.role === "INSTRUCTOR";
      if (recipientCategory === "INSTRUCTOR" && !isInst) return false;
      if (recipientCategory === "STUDENT" && isInst) return false;
      const inTrack = isInst
        ? st.assignedTrackId === selectedTrackId
        : st.enrollments?.some((en) => en.track.id === selectedTrackId);
      if (!inTrack) return false;
      if (q) {
        return (
          st.name.toLowerCase().includes(q) ||
          st.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, recipientCategory, selectedTrackId, recipientSearch]);

  // Load track preset when selectedTrack changes
  useEffect(() => {
    if (!selectedTrack) return;
    const savedPreset =
      trackPresets[selectedTrack.id] || trackPresets[selectedTrack.name];
    const preset = savedPreset || inferTrackPreset(selectedTrack.name);

    setDisplayTrackName(formatTrackDisplayName(selectedTrack.name));
    setTrainingHours(preset.trainingHours || 40);
    setSkills(
      preset.skills && preset.skills.length > 0
        ? preset.skills.map((s) => ({ ...s }))
        : [{ label: "Core Foundations", icon: "code" }]
    );
    setWatermarkKey(preset.watermarkKey || "academic");
    setAppreciationText(preset.appreciationText);
  }, [selectedTrack?.id]);

  // Keep selectedStudentIds valid when track or category changes
  useEffect(() => {
    const validIds = new Set(eligibleRecipients.map((r) => r.id));
    setSelectedStudentIds((prev) => {
      const kept = prev.filter((id) => validIds.has(id));
      if (kept.length > 0) return issueMode === "SINGLE" ? [kept[0]] : kept;
      return eligibleRecipients.length > 0 ? [eligibleRecipients[0].id] : [];
    });
  }, [selectedTrackId, recipientCategory, issueMode, eligibleRecipients.length]);

  // Generate sample QR for live preview
  useEffect(() => {
    let active = true;
    generateCertificateQrDataUrl("EELU-ASW-PREVIEW-2026").then((url) => {
      if (active) setPreviewQr(url);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleChangeCertificateType = (nextType: CertificateType) => {
    setCertificateType(nextType);
    const p = CERTIFICATE_TYPE_PRESETS[nextType];
    setRibbonText(p.ribbonText);
    setIntroText(p.introText);
    setCompletionPrefix(p.completionPrefix);
    const domain = (selectedTrack?.name || "this track")
      .replace(/\s+track$/i, "")
      .toLowerCase();
    setAppreciationText(p.defaultAppreciation(domain));
  };

  const activeSignatories = useMemo(
    () =>
      selectedSigs
        .filter((s) => s.enabled && s.name.trim().length > 0)
        .slice(0, 5),
    [selectedSigs]
  );

  const previewRecipientName = useMemo(() => {
    const first = eligibleRecipients.find((r) => r.id === selectedStudentIds[0]);
    return first?.name || "Student Full Name";
  }, [eligibleRecipients, selectedStudentIds]);

  const livePreviewData: ResolvedCertificateData = useMemo(
    () => ({
      certificateNo: "EELU-ASW-2026-PREVIEW",
      issueDate,
      studentName: previewRecipientName,
      academicYear,
      certificateType,
      ribbonText: ribbonText || "OF COMPLETION",
      introText: introText || "This certificate is proudly presented to",
      completionPrefix: completionPrefix || "For successfully completing the",
      displayTrackName:
        displayTrackName || formatTrackDisplayName(selectedTrack?.name || ""),
      appreciationText,
      trainingHours: includeHours && trainingHours > 0 ? trainingHours : null,
      skills: skills.filter((s) => s.label.trim().length > 0),
      watermarkKey,
      showQr,
      signatories: activeSignatories,
    }),
    [
      issueDate,
      previewRecipientName,
      academicYear,
      certificateType,
      ribbonText,
      introText,
      completionPrefix,
      displayTrackName,
      selectedTrack?.name,
      appreciationText,
      includeHours,
      trainingHours,
      skills,
      watermarkKey,
      showQr,
      activeSignatories,
    ]
  );

  const toggleRecipient = (id: string) => {
    if (issueMode === "SINGLE") {
      setSelectedStudentIds([id]);
    } else {
      setSelectedStudentIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  };

  const moveSignatory = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= selectedSigs.length) return;
    const copy = [...selectedSigs];
    const tmp = copy[index];
    copy[index] = copy[target];
    copy[target] = tmp;
    setSelectedSigs(copy.map((s, i) => ({ ...s, order: i + 1 })));
  };

  const handleSaveTrackPreset = async () => {
    if (!selectedTrack) return;
    setSavingPreset(true);
    setPresetSavedNotice(null);
    try {
      const updatedPresets: Record<string, TrackCertificatePreset> = {
        ...trackPresets,
        [selectedTrack.id]: {
          trackId: selectedTrack.id,
          trackName: selectedTrack.name,
          trainingHours: includeHours ? trainingHours : 0,
          skills: skills.filter((s) => s.label.trim().length > 0),
          watermarkKey,
          appreciationText,
        },
      };
      const res = await fetch("/api/admin/signatories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackPresets: updatedPresets }),
      });
      if (res.ok) {
        onTrackPresetsUpdated(updatedPresets);
        setPresetSavedNotice(`Saved default template for ${selectedTrack.name}.`);
        setTimeout(() => setPresetSavedNotice(null), 3000);
      }
    } catch {
      setError("Failed to save track preset.");
    } finally {
      setSavingPreset(false);
    }
  };

  const handleDownloadSamplePdf = async () => {
    if (!previewSvgRef.current) return;
    setExportingSample(true);
    try {
      await downloadCertificatePdf(
        previewSvgRef.current,
        `Preview_${previewRecipientName}_${selectedTrack?.name || "Track"}`
      );
    } catch {
      setError("Failed to generate sample PDF.");
    } finally {
      setExportingSample(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrackId) {
      setError("Please select a target track.");
      return;
    }
    if (selectedStudentIds.length === 0) {
      setError("Please select at least one recipient.");
      return;
    }
    if (activeSignatories.length === 0) {
      setError("Please keep at least one signatory enabled.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const metadata: CertificateMetadata = {
      version: 2,
      certificateType,
      ribbonText: ribbonText.trim() || "OF COMPLETION",
      academicYear: academicYear.trim() || getDefaultAcademicYear(issueDate),
      introText: introText.trim() || "This certificate is proudly presented to",
      completionPrefix:
        completionPrefix.trim() || "For successfully completing the",
      displayTrackName:
        displayTrackName.trim() ||
        formatTrackDisplayName(selectedTrack?.name || ""),
      appreciationText: appreciationText.trim(),
      trainingHours: includeHours && trainingHours > 0 ? trainingHours : null,
      skills: skills.filter((s) => s.label.trim().length > 0).slice(0, 5),
      watermarkKey,
      showQr,
      signatories: activeSignatories.map((s, idx) => ({
        id: s.id,
        name: s.name,
        role: s.role,
        order: idx + 1,
        enabled: true,
        signatureAssetId: s.signatureAssetId || null,
      })),
    };

    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentIds: selectedStudentIds,
          trackId: selectedTrackId,
          grade: CERTIFICATE_TYPE_PRESETS[certificateType].defaultGrade,
          issueDate,
          metadata,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to issue certificate(s).");
      } else {
        await onIssued(data.message || "Certificates issued successfully.");
        onClose();
      }
    } catch {
      setError("Network error while issuing certificate(s).");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-[1440px] max-h-[94vh] rounded-[18px] border shadow-2xl flex flex-col overflow-hidden"
        style={{
          backgroundColor: "var(--sp-panel)",
          borderColor: "var(--sp-line)",
          color: "var(--sp-ink)",
        }}
      >
        {/* Top Studio Bar */}
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Award className="w-5 h-5 text-[var(--sp-gold)] shrink-0" />
            <div className="min-w-0">
              <h3 className="font-bold text-base text-[var(--sp-ink)] truncate">
                Official Certificate Studio
              </h3>
              <p className="text-[11px] text-[var(--sp-muted)] truncate">
                A4 Landscape (297 × 210 mm) · Live Preview · Individual &amp; Batch Generation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadSamplePdf}
              disabled={exportingSample}
              className="sp-outline py-1.5 px-3 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{exportingSample ? "Exporting..." : "Test PDF"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close studio"
              className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Split Studio Body: Left Configurator (42%) + Right Live Master Preview (58%) */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
        >
          {/* Left Configuration Panel */}
          <div
            className="lg:col-span-5 overflow-y-auto p-5 space-y-5 border-b lg:border-b-0 lg:border-r text-xs"
            style={{ borderColor: "var(--sp-line)" }}
          >
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 font-semibold">
                {error}
              </div>
            )}
            {presetSavedNotice && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-semibold">
                {presetSavedNotice}
              </div>
            )}

            {/* 1. Target Track & Recipient Selection */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-[var(--sp-gold)]">
                  1. Track &amp; Recipients
                </h4>
                <div className="inline-flex rounded-lg border p-0.5" style={{ borderColor: "var(--sp-line)" }}>
                  <button
                    type="button"
                    onClick={() => setIssueMode("SINGLE")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      issueMode === "SINGLE"
                        ? "bg-[#ffbe38] text-[#061321]"
                        : "text-[var(--sp-muted)]"
                    }`}
                  >
                    Single
                  </button>
                  <button
                    type="button"
                    onClick={() => setIssueMode("BATCH")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                      issueMode === "BATCH"
                        ? "bg-[#ffbe38] text-[#061321]"
                        : "text-[var(--sp-muted)]"
                    }`}
                  >
                    Batch
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Target Track
                  </label>
                  <select
                    value={selectedTrackId}
                    onChange={(e) => setSelectedTrackId(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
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
                    Recipient Group
                  </label>
                  <select
                    value={recipientCategory}
                    onChange={(e) =>
                      setRecipientCategory(e.target.value as "STUDENT" | "INSTRUCTOR")
                    }
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <option value="STUDENT">Enrolled Students</option>
                    <option value="INSTRUCTOR">Track Staff / Heads</option>
                  </select>
                </div>
              </div>

              {/* Recipient List */}
              <div
                className="rounded-xl border p-2.5 space-y-2"
                style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="search"
                    value={recipientSearch}
                    onChange={(e) => setRecipientSearch(e.target.value)}
                    placeholder="Filter recipients..."
                    className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                  {issueMode === "BATCH" && eligibleRecipients.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedStudentIds.length === eligibleRecipients.length) {
                          setSelectedStudentIds([]);
                        } else {
                          setSelectedStudentIds(eligibleRecipients.map((r) => r.id));
                        }
                      }}
                      className="text-[11px] font-bold text-[var(--sp-gold)] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {selectedStudentIds.length === eligibleRecipients.length
                        ? "Clear all"
                        : `Select all (${eligibleRecipients.length})`}
                    </button>
                  )}
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {eligibleRecipients.length === 0 ? (
                    <p className="text-[11px] text-[var(--sp-muted)] py-3 text-center">
                      No eligible {recipientCategory === "INSTRUCTOR" ? "staff" : "students"} found in this track.
                    </p>
                  ) : (
                    eligibleRecipients.map((st) => {
                      const checked = selectedStudentIds.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => toggleRecipient(st.id)}
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                            checked
                              ? "bg-[#ffbe38]/15 border border-[#ffbe38]/50"
                              : "hover:bg-white/5 border border-transparent"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--sp-ink)] truncate">
                              {st.name}
                            </div>
                            <div className="text-[10px] text-[var(--sp-muted)] truncate">
                              {st.email}
                            </div>
                          </div>
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                              checked
                                ? "bg-[#ffbe38] border-[#ffbe38] text-[#061321]"
                                : "border-[var(--sp-line)]"
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </section>

            {/* 2. Certificate Type, Academic Year & Wording */}
            <section
              className="space-y-3 pt-4 border-t"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <h4 className="font-bold uppercase tracking-wider text-[11px] text-[var(--sp-gold)]">
                2. Certificate Type &amp; Wording
              </h4>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Certificate Type
                  </label>
                  <select
                    value={certificateType}
                    onChange={(e) =>
                      handleChangeCertificateType(e.target.value as CertificateType)
                    }
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    {(Object.keys(CERTIFICATE_TYPE_PRESETS) as CertificateType[]).map(
                      (key) => (
                        <option key={key} value={key}>
                          {CERTIFICATE_TYPE_PRESETS[key].label}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Gold Ribbon Subtitle
                  </label>
                  <input
                    type="text"
                    value={ribbonText}
                    onChange={(e) => setRibbonText(e.target.value)}
                    placeholder="OF COMPLETION"
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Academic Year
                  </label>
                  <input
                    type="text"
                    value={academicYear}
                    onChange={(e) => setAcademicYear(e.target.value)}
                    placeholder="2026 – 2027"
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Issue Date
                  </label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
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
                  Track Title on Certificate
                </label>
                <input
                  type="text"
                  value={displayTrackName}
                  onChange={(e) => setDisplayTrackName(e.target.value)}
                  placeholder="Web Development Track"
                  className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Introductory Line
                  </label>
                  <input
                    type="text"
                    value={introText}
                    onChange={(e) => setIntroText(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Completion Line
                  </label>
                  <input
                    type="text"
                    value={completionPrefix}
                    onChange={(e) => setCompletionPrefix(e.target.value)}
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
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
                  Appreciation Sentence (Italic)
                </label>
                <textarea
                  rows={2}
                  value={appreciationText}
                  onChange={(e) => setAppreciationText(e.target.value)}
                  className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>
            </section>

            {/* 3. Track Hours, Skills & Watermark */}
            <section
              className="space-y-3 pt-4 border-t"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-[var(--sp-gold)]">
                  3. Training Hours, Skills &amp; Watermark
                </h4>
                {canSaveTrackPreset && selectedTrack && (
                  <button
                    type="button"
                    onClick={handleSaveTrackPreset}
                    disabled={savingPreset}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--sp-gold)] hover:underline cursor-pointer"
                  >
                    <Save className="w-3 h-3" />
                    <span>{savingPreset ? "Saving..." : "Save as track default"}</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="flex items-center justify-between font-semibold text-[var(--sp-muted)] mb-1">
                    <span>Training Hours</span>
                    <input
                      type="checkbox"
                      checked={includeHours}
                      onChange={(e) => setIncludeHours(e.target.checked)}
                      title="Include training hours"
                    />
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    disabled={!includeHours}
                    value={trainingHours}
                    onChange={(e) => setTrainingHours(Number(e.target.value) || 0)}
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38] disabled:opacity-40"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                    Track Watermark
                  </label>
                  <select
                    value={watermarkKey}
                    onChange={(e) => setWatermarkKey(e.target.value as WatermarkKey)}
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    {WATERMARK_OPTIONS.map((w) => (
                      <option key={w.key} value={w.key}>
                        {w.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[var(--sp-muted)]">
                    Skills Covered (up to 4)
                  </span>
                  {skills.length < 4 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSkills([...skills, { label: "", icon: "code" }])
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--sp-gold)] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Skill</span>
                    </button>
                  )}
                </div>

                {skills.map((sk, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={sk.icon}
                      onChange={(e) => {
                        const copy = [...skills];
                        copy[idx] = { ...copy[idx], icon: e.target.value as SkillIconKey };
                        setSkills(copy);
                      }}
                      className="w-36 rounded-lg border px-2 py-1.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    >
                      {SKILL_ICON_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={sk.label}
                      onChange={(e) => {
                        const copy = [...skills];
                        copy[idx] = { ...copy[idx], label: e.target.value };
                        setSkills(copy);
                      }}
                      placeholder="Skill name (e.g. Python)"
                      className="flex-1 rounded-lg border px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setSkills(skills.filter((_, i) => i !== idx))}
                      className="p-1.5 text-[var(--sp-muted)] hover:text-rose-500 cursor-pointer"
                      aria-label="Remove skill"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Authorized Signatories (1–5) & Verification QR */}
            <section
              className="space-y-3 pt-4 border-t"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-[var(--sp-gold)]">
                  4. Signatories ({activeSignatories.length}/5 active)
                </h4>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--sp-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showQr}
                    onChange={(e) => setShowQr(e.target.checked)}
                  />
                  <span>Include QR Verification</span>
                </label>
              </div>

              <div className="space-y-1.5">
                {selectedSigs.map((sig, idx) => (
                  <div
                    key={sig.id || idx}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sig.enabled}
                        onChange={(e) => {
                          const copy = [...selectedSigs];
                          copy[idx] = { ...copy[idx], enabled: e.target.checked };
                          setSelectedSigs(copy);
                        }}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--sp-ink)] truncate">
                          {sig.name || "Unnamed Signatory"}
                        </div>
                        <div className="text-[10px] text-[var(--sp-muted)] truncate">
                          {sig.role} {sig.signatureDataUrl ? "· Signature uploaded" : "· Blank line"}
                        </div>
                      </div>
                    </label>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveSignatory(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-[var(--sp-muted)] hover:text-[var(--sp-ink)] disabled:opacity-30 cursor-pointer"
                        title="Move left"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSignatory(idx, 1)}
                        disabled={idx === selectedSigs.length - 1}
                        className="p-1 text-[var(--sp-muted)] hover:text-[var(--sp-ink)] disabled:opacity-30 cursor-pointer"
                        title="Move right"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Live A4 Landscape Preview Panel */}
          <div
            className="lg:col-span-7 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto"
            style={{ backgroundColor: "var(--sp-bg)" }}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-[var(--sp-muted)]">
                <span className="font-semibold text-[var(--sp-ink)]">
                  Live Print-Ready Preview (A4 Landscape · 297 × 210 mm)
                </span>
                <span>
                  {selectedStudentIds.length}{" "}
                  {selectedStudentIds.length === 1 ? "recipient" : "recipients"} selected
                </span>
              </div>

              <div className="rounded-2xl overflow-hidden border shadow-xl bg-white" style={{ borderColor: "var(--sp-line)" }}>
                <MasterCertificateSvg
                  svgRef={previewSvgRef}
                  data={livePreviewData}
                  qrDataUrl={previewQr}
                />
              </div>

              <p className="text-[11px] text-[var(--sp-muted)] text-center">
                Historical certificates remain permanently locked to their issued snapshot even if signatories or track defaults are updated later.
              </p>
            </div>

            {/* Action Footer */}
            <div
              className="mt-5 pt-4 border-t flex flex-wrap items-center justify-between gap-3"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="inline-flex items-center gap-1.5 text-xs text-[var(--sp-muted)]">
                <Users className="w-4 h-4 text-[var(--sp-gold)]" />
                <span>
                  {issueMode === "BATCH"
                    ? `Batch mode: ${selectedStudentIds.length} certificates will be issued`
                    : `Single mode: ${previewRecipientName}`}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || selectedStudentIds.length === 0}
                  className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                >
                  {submitting
                    ? "Issuing..."
                    : selectedStudentIds.length > 1
                    ? `Generate ${selectedStudentIds.length} Certificates`
                    : "Generate Certificate"}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
