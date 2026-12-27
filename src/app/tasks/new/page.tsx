"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import {
  GraduationCap,
  Link2,
  Eye,
  Send,
  AlertCircle,
  X,
  Calendar,
  Clock,
  ChevronDown,
  ExternalLink,
} from "lucide-react";

interface TrackOption {
  id: string;
  name: string;
}

interface UserData {
  id: string;
  name: string;
  role: string;
  assignedTrackId?: string | null;
  assignedTrack?: { id: string; name: string } | null;
}

function getDefaultDueDate(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function CreateAssignmentContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryTrackId = searchParams.get("trackId");

  const [user, setUser] = useState<UserData | null>(null);
  const [tracks, setTracks] = useState<TrackOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Form Fields
  const [targetTrackId, setTargetTrackId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [starterKitUrl, setStarterKitUrl] = useState("");
  const [maxScore, setMaxScore] = useState("100");
  const [dueDate, setDueDate] = useState(getDefaultDueDate);
  const [dueTime, setDueTime] = useState("23:59");

  // Validation & Submission States
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);

  const isDirty = Boolean(
    title.trim() || description.trim() || starterKitUrl.trim()
  );

  // Guard browser unload when unsaved changes exist
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && !publishing) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty, publishing]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [meRes, trkRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/tracks?summary=true"),
        ]);
        if (meRes.status === 401) {
          window.location.href = "/login";
          return;
        }
        const meData = await meRes.json();
        if (!meData?.user || meData.user.role === "STUDENT") {
          router.replace("/tasks");
          return;
        }
        const trkData = trkRes.ok ? await trkRes.json() : { tracks: [] };
        const allTracks: TrackOption[] = trkData.tracks || [];
        if (cancelled) return;

        setUser(meData.user);
        setTracks(allTracks);

        // Prefill ONLY when user is locked to an assigned track or explicitly came from a single track context
        if (meData.user.role === "INSTRUCTOR" && meData.user.assignedTrackId) {
          setTargetTrackId(meData.user.assignedTrackId);
        } else {
          const candidate =
            queryTrackId ||
            (typeof window !== "undefined"
              ? sessionStorage.getItem("eelu_staff_track_filter")
              : null);
          if (
            candidate &&
            candidate !== "ALL" &&
            allTracks.some((t) => t.id === candidate)
          ) {
            setTargetTrackId(candidate);
          }
        }
      } catch {
        if (!cancelled) setSubmitError("Unable to load tracks. Please reload.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, queryTrackId]);

  const isInstructor = user?.role === "INSTRUCTOR";
  const selectedTrackName = useMemo(() => {
    if (!targetTrackId) return "Select a track";
    return (
      tracks.find((t) => t.id === targetTrackId)?.name ||
      user?.assignedTrack?.name ||
      "Selected track"
    );
  }, [targetTrackId, tracks, user?.assignedTrack?.name]);

  const previewDueLabel = useMemo(() => {
    if (!dueDate) return "No due date";
    const parts = dueDate.split("-").map(Number);
    if (parts.length !== 3) return dueDate;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }, [dueDate]);

  const previewTimeLabel = useMemo(() => {
    if (!dueTime) return "";
    const [hStr, mStr] = dueTime.split(":");
    const h = Number(hStr);
    const m = Number(mStr);
    if (isNaN(h) || isNaN(m)) return dueTime;
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
  }, [dueTime]);

  const validate = (): boolean => {
    const errors: Record<string, string> = {};
    if (!targetTrackId || targetTrackId === "ALL") {
      errors.targetTrackId = "Please select a specific target track.";
    }
    if (!title.trim()) {
      errors.title = "Assignment title is required.";
    } else if (title.trim().length < 3) {
      errors.title = "Title must be at least 3 characters.";
    }
    if (!description.trim()) {
      errors.description = "Description and deliverables are required.";
    }
    const numScore = Number(maxScore);
    if (!maxScore.trim() || !Number.isFinite(numScore) || numScore <= 0 || numScore > 1000) {
      errors.maxScore = "Enter a valid maximum score between 1 and 1000.";
    }
    if (!dueDate) {
      errors.dueDate = "Due date is required.";
    }
    if (!dueTime) {
      errors.dueTime = "Due time is required.";
    }
    if (starterKitUrl.trim()) {
      try {
        const parsed = new URL(starterKitUrl.trim());
        if (!["http:", "https:"].includes(parsed.protocol)) {
          errors.starterKitUrl = "Link must start with https:// or http://.";
        }
      } catch {
        errors.starterKitUrl = "Enter a valid URL (e.g. https://drive.google.com/...).";
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (publishing) return;
    setSubmitError(null);
    if (!validate()) return;

    setPublishing(true);
    try {
      const localDateTime = new Date(`${dueDate}T${dueTime}:00`);
      if (isNaN(localDateTime.getTime())) {
        setFieldErrors((prev) => ({ ...prev, dueDate: "Invalid date or time." }));
        setPublishing(false);
        return;
      }

      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: targetTrackId,
          title: title.trim(),
          description: description.trim(),
          maxScore: Number(maxScore),
          deadline: localDateTime.toISOString(),
          materialsLink: starterKitUrl.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || "Failed to publish assignment.");
        setPublishing(false);
        return;
      }

      if (data.task?.id) {
        router.push(`/tasks/${data.task.id}`);
      } else {
        router.push("/tasks");
      }
    } catch {
      setSubmitError("Network error while publishing task. Your draft is preserved.");
      setPublishing(false);
    }
  };

  const handleCancel = () => {
    if (isDirty && !window.confirm("Discard unsaved assignment changes and return to Tasks?")) {
      return;
    }
    router.push("/tasks");
  };

  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-sm"
        style={{ backgroundColor: "var(--sp-bg)", color: "var(--sp-muted)" }}
      >
        Loading assignment editor...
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

      <main className="flex-1 w-full min-w-0 pb-24 sm:pb-12">
        {/* Compact Aswan Panorama Banner (Screens 01 & 15) */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-7 min-h-[144px] sm:min-h-[164px] flex flex-col justify-center">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[2px]">
              <GraduationCap className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>TASKS</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.3vw,2.7rem)] font-extrabold leading-[1.08] tracking-[-0.028em]">
              Create{" "}
              <span className="att-banner-accent" style={{ color: "#FFBE38" }}>
                assignment
              </span>
            </h1>
          </div>
        </section>

        <form
          onSubmit={handlePublish}
          noValidate
          className="portal-shell-container pt-6 space-y-6"
        >
          {submitError && (
            <div
              role="alert"
              className="rounded-[12px] border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-[13.5px] font-medium text-rose-400 flex items-center gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          {/* 62 / 38 Desktop Split Layout (Stacked on mobile) */}
          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.62fr)_minmax(0,1fr)] gap-6 items-start">
            {/* Left Column: Assignment Details */}
            <section
              className="rounded-[15px] border p-5 sm:p-6 space-y-5"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <h2 className="text-[19px] font-bold tracking-[-0.015em]">
                Assignment details
              </h2>

              {/* Target Track */}
              <div>
                <label
                  htmlFor="target-track"
                  className="block text-[13.5px] font-semibold mb-2"
                >
                  Target track <span className="text-rose-400">*</span>
                </label>
                {isInstructor ? (
                  <div
                    className="min-h-[46px] rounded-[10px] border px-3.5 flex items-center gap-2.5 text-[14.5px] font-medium"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <TrackBadgeIcon name={selectedTrackName} />
                    <span>{selectedTrackName}</span>
                  </div>
                ) : (
                  <div className="relative">
                    {targetTrackId && (
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                        <TrackBadgeIcon name={selectedTrackName} />
                      </span>
                    )}
                    <select
                      id="target-track"
                      required
                      value={targetTrackId}
                      onChange={(e) => {
                        setTargetTrackId(e.target.value);
                        setFieldErrors((p) => ({ ...p, targetTrackId: "" }));
                      }}
                      className={`w-full appearance-none min-h-[46px] rounded-[10px] border pr-10 text-[14.5px] font-medium focus:outline-none focus:border-[#FFBE38] cursor-pointer ${
                        targetTrackId ? "pl-11" : "pl-3.5"
                      }`}
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: fieldErrors.targetTrackId
                          ? "#FB7185"
                          : "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    >
                      <option value="">Select a target track...</option>
                      {tracks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-[var(--sp-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}
                {fieldErrors.targetTrackId && (
                  <p className="mt-1.5 text-[12.5px] text-rose-400">
                    {fieldErrors.targetTrackId}
                  </p>
                )}
              </div>

              {/* Title */}
              <div>
                <label
                  htmlFor="assignment-title"
                  className="block text-[13.5px] font-semibold mb-2"
                >
                  Title <span className="text-rose-400">*</span>
                </label>
                <input
                  id="assignment-title"
                  type="text"
                  required
                  dir="auto"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setFieldErrors((p) => ({ ...p, title: "" }));
                  }}
                  placeholder="e.g. Responsive landing page"
                  className="w-full min-h-[46px] rounded-[10px] border px-3.5 text-[14.5px] focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: fieldErrors.title ? "#FB7185" : "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
                {fieldErrors.title && (
                  <p className="mt-1.5 text-[12.5px] text-rose-400">
                    {fieldErrors.title}
                  </p>
                )}
              </div>

              {/* Description & Deliverables */}
              <div>
                <label
                  htmlFor="assignment-desc"
                  className="block text-[13.5px] font-semibold mb-2"
                >
                  Description &amp; deliverables <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="assignment-desc"
                  required
                  rows={5}
                  dir="auto"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    setFieldErrors((p) => ({ ...p, description: "" }));
                  }}
                  placeholder="Describe requirements, expected deliverables, and grading notes..."
                  className="w-full rounded-[10px] border p-3.5 text-[14.5px] leading-relaxed focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: fieldErrors.description ? "#FB7185" : "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
                {fieldErrors.description && (
                  <p className="mt-1.5 text-[12.5px] text-rose-400">
                    {fieldErrors.description}
                  </p>
                )}
              </div>

              {/* Starter Kit URL (Optional) */}
              <div>
                <label
                  htmlFor="starter-kit"
                  className="flex items-center gap-2 text-[13.5px] font-semibold mb-2"
                >
                  <Link2 className="w-4 h-4 text-[#7ABFFF]" />
                  <span>
                    Starter kit{" "}
                    <span className="font-normal text-[var(--sp-muted)]">
                      (optional)
                    </span>
                  </span>
                </label>
                <input
                  id="starter-kit"
                  type="url"
                  value={starterKitUrl}
                  onChange={(e) => {
                    setStarterKitUrl(e.target.value);
                    setFieldErrors((p) => ({ ...p, starterKitUrl: "" }));
                  }}
                  placeholder="Google Drive or GitHub link"
                  className="w-full min-h-[46px] rounded-[10px] border px-3.5 text-[14.5px] focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: fieldErrors.starterKitUrl
                      ? "#FB7185"
                      : "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
                {fieldErrors.starterKitUrl && (
                  <p className="mt-1.5 text-[12.5px] text-rose-400">
                    {fieldErrors.starterKitUrl}
                  </p>
                )}
              </div>
            </section>

            {/* Right Column: Submission Settings + Student Preview */}
            <div className="space-y-5">
              {/* Submission Settings */}
              <section
                className="rounded-[15px] border p-5 sm:p-6 space-y-5"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <h2 className="text-[19px] font-bold tracking-[-0.015em]">
                  Submission settings
                </h2>

                <div>
                  <label
                    htmlFor="max-score"
                    className="block text-[13.5px] font-semibold mb-2"
                  >
                    Maximum score <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="max-score"
                    type="number"
                    min={1}
                    max={1000}
                    step="any"
                    required
                    value={maxScore}
                    onChange={(e) => {
                      setMaxScore(e.target.value);
                      setFieldErrors((p) => ({ ...p, maxScore: "" }));
                    }}
                    className="w-full min-h-[46px] rounded-[10px] border px-3.5 text-[15px] font-semibold focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: fieldErrors.maxScore ? "#FB7185" : "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                  {fieldErrors.maxScore && (
                    <p className="mt-1.5 text-[12.5px] text-rose-400">
                      {fieldErrors.maxScore}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="due-date"
                      className="block text-[13.5px] font-semibold mb-2"
                    >
                      Due date <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="due-date"
                      type="date"
                      required
                      value={dueDate}
                      onChange={(e) => {
                        setDueDate(e.target.value);
                        setFieldErrors((p) => ({ ...p, dueDate: "" }));
                      }}
                      className="w-full min-h-[46px] rounded-[10px] border px-3 text-[14px] focus:outline-none focus:border-[#FFBE38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: fieldErrors.dueDate ? "#FB7185" : "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                    {fieldErrors.dueDate && (
                      <p className="mt-1 text-[12px] text-rose-400">
                        {fieldErrors.dueDate}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="due-time"
                      className="block text-[13.5px] font-semibold mb-2"
                    >
                      Time <span className="text-rose-400">*</span>
                    </label>
                    <input
                      id="due-time"
                      type="time"
                      required
                      value={dueTime}
                      onChange={(e) => {
                        setDueTime(e.target.value);
                        setFieldErrors((p) => ({ ...p, dueTime: "" }));
                      }}
                      className="w-full min-h-[46px] rounded-[10px] border px-3 text-[14px] focus:outline-none focus:border-[#FFBE38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: fieldErrors.dueTime ? "#FB7185" : "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                    {fieldErrors.dueTime && (
                      <p className="mt-1 text-[12px] text-rose-400">
                        {fieldErrors.dueTime}
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-[12.5px] text-[var(--sp-muted)]">
                  Local branch time (Egypt / Africa/Cairo)
                </p>
              </section>

              {/* Live Student Preview Card */}
              <section
                className="rounded-[15px] border p-5 sm:p-6 space-y-4"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[19px] font-bold tracking-[-0.015em]">
                    Student preview
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowPreviewModal(true)}
                    className="sm:hidden min-h-[38px] px-3.5 rounded-[9px] border inline-flex items-center gap-1.5 text-[13px] font-medium hover:border-[#FFBE38] cursor-pointer"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    <Eye className="w-4 h-4" />
                    <span>Preview</span>
                  </button>
                </div>

                <div className="flex items-start gap-3">
                  <div className="pt-0.5">
                    <TrackBadgeIcon name={selectedTrackName} />
                  </div>
                  <div className="min-w-0">
                    <p
                      dir="auto"
                      className="text-[16px] font-bold text-[var(--sp-ink)] leading-snug break-words"
                    >
                      {title.trim() || "Untitled assignment"}
                    </p>
                    <p className="text-[13.5px] text-[var(--sp-muted)] mt-1">
                      {targetTrackId ? selectedTrackName : "No track selected"} ·{" "}
                      {previewDueLabel} · {Number(maxScore) || 0} pts
                    </p>
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* Desktop Action Footer Bar */}
          <div
            className="hidden sm:flex items-center justify-between gap-4 rounded-[14px] border px-5 py-4"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
            }}
          >
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-[44px] px-5 rounded-[10px] border text-[14px] font-semibold hover:border-[#FFBE38] transition-colors cursor-pointer"
              style={{
                borderColor: "var(--sp-line)",
                color: "var(--sp-ink)",
              }}
            >
              Cancel
            </button>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="min-h-[44px] px-5 rounded-[10px] border text-[14px] font-semibold inline-flex items-center gap-2 hover:border-[#FFBE38] transition-colors cursor-pointer"
                style={{
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              >
                <Eye className="w-4 h-4" />
                <span>Preview</span>
              </button>

              <button
                type="submit"
                disabled={publishing}
                className="min-h-[44px] px-6 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14.5px] font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                style={{ color: "#061321" }}
              >
                <Send className="w-4 h-4" />
                <span>{publishing ? "Publishing..." : "Publish task"}</span>
              </button>
            </div>
          </div>

          {/* Mobile Sticky Bottom Action Bar (Screen 15) */}
          <div
            className="sm:hidden fixed bottom-[64px] left-0 right-0 z-40 border-t px-4 py-3 flex items-center justify-between gap-3"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
            }}
          >
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-[44px] px-4 rounded-[10px] border text-[14px] font-semibold cursor-pointer"
              style={{ borderColor: "var(--sp-line)", color: "var(--sp-ink)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={publishing}
              className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              style={{ color: "#061321" }}
            >
              <Send className="w-4 h-4" />
              <span>{publishing ? "Publishing..." : "Publish task"}</span>
            </button>
          </div>
        </form>
      </main>

      {/* Read-Only Student Preview Modal */}
      {showPreviewModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-preview-modal-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowPreviewModal(false)}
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
                  Student view preview (read-only)
                </span>
                <h3
                  id="student-preview-modal-title"
                  dir="auto"
                  className="text-[20px] font-bold mt-1"
                >
                  {title.trim() || "Untitled assignment"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                aria-label="Close preview"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[13.5px] text-[var(--sp-muted)]">
              <span className="inline-flex items-center gap-2 font-medium text-[var(--sp-ink)]">
                <TrackBadgeIcon name={selectedTrackName} size="sm" />
                {targetTrackId ? selectedTrackName : "Track not selected"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                Due {previewDueLabel}
                {previewTimeLabel ? ` at ${previewTimeLabel}` : ""}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#946000] dark:text-[#FFBE38]">
                <Clock className="w-4 h-4" />
                {Number(maxScore) || 0} points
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
              {description.trim() || "No description entered yet."}
            </div>

            {starterKitUrl.trim() && (
              <a
                href={starterKitUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#7ABFFF] hover:underline"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open starter kit link</span>
              </a>
            )}

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="min-h-[42px] px-5 rounded-[10px] border text-[14px] font-semibold cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Close preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CreateAssignmentPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center text-sm"
          style={{ backgroundColor: "var(--sp-bg)", color: "var(--sp-muted)" }}
        >
          Loading assignment editor...
        </div>
      }
    >
      <CreateAssignmentContent />
    </Suspense>
  );
}
