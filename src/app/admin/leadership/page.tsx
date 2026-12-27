"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import AdminShell from "@/components/AdminShell";
import PortalFooter from "@/components/PortalFooter";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import LeadershipPortraitCard, {
  LeadershipMember,
  getLeaderInitials,
} from "@/components/LeadershipPortraitCard";
import {
  GraduationCap,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Plus,
  Upload,
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  ZoomIn,
} from "lucide-react";

interface TrackLeadershipRow {
  id: string;
  name: string;
  instructors: Array<{
    id: string;
    name: string;
    trackTeamRole: string | null;
  }>;
}

const DEFAULT_CATEGORIES = [
  "Academic Supervision",
  "Executive Leadership",
];

/**
 * Crops an uploaded image to a crisp 400x400 head-and-shoulders JPEG/WebP data URL
 * using zoom + vertical/horizontal offset sliders.
 */
async function cropImageToPortrait(
  src: string,
  zoom: number,
  offsetX: number,
  offsetY: number
): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("Failed to load image"));
    i.src = src;
  });

  const size = 400;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  ctx.fillStyle = "#0A1A2F";
  ctx.fillRect(0, 0, size, size);

  const baseScale = Math.max(size / img.width, size / img.height);
  const scale = baseScale * zoom;
  const drawW = img.width * scale;
  const drawH = img.height * scale;

  const maxShiftX = Math.max(0, (drawW - size) / 2);
  const maxShiftY = Math.max(0, (drawH - size) / 2);

  const dx = (size - drawW) / 2 + (offsetX / 100) * maxShiftX;
  const dy = (size - drawH) / 2 + (offsetY / 100) * maxShiftY;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, drawW, drawH);

  return canvas.toDataURL("image/jpeg", 0.88);
}

export default function LeadershipManagementPage() {
  const [leaders, setLeaders] = useState<LeadershipMember[]>([]);
  const [tracks, setTracks] = useState<TrackLeadershipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Add/Edit Slide-Over Drawer with Live Preview & Photo Cropper
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [affiliation, setAffiliation] = useState("");
  const [category, setCategory] = useState("Executive Leadership");
  const [contactLink, setContactLink] = useState("");
  const [academicSeason, setAcademicSeason] = useState("2026 – 2027");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);

  // Interactive Photo Cropper State
  const [rawPhotoSrc, setRawPhotoSrc] = useState<string | null>(null);
  const [cropZoom, setCropZoom] = useState<number>(1.1);
  const [cropOffsetX, setCropOffsetX] = useState<number>(0);
  const [cropOffsetY, setCropOffsetY] = useState<number>(15);

  const [submitting, setSubmitting] = useState(false);

  const fetchBoard = useCallback(async () => {
    try {
      const [leadRes, trkRes] = await Promise.all([
        fetch("/api/leadership?includeHidden=true", { cache: "no-store" }),
        fetch("/api/tracks", { cache: "no-store" }),
      ]);
      const leadData = await leadRes.json().catch(() => ({}));
      const trkData = await trkRes.json().catch(() => ({}));
      if (leadData.leaders) setLeaders(leadData.leaders);
      if (trkData.tracks) setTracks(trkData.tracks);
    } catch {
      setError("Failed to load leadership directory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.user?.role !== "ADMIN") {
          window.location.href = "/dashboard";
        }
      })
      .catch(() => {});
    fetchBoard();
  }, [fetchBoard]);

  // Re-render cropped portrait whenever cropper sliders move
  useEffect(() => {
    if (!rawPhotoSrc) return;
    let active = true;
    cropImageToPortrait(rawPhotoSrc, cropZoom, cropOffsetX, cropOffsetY)
      .then((url) => {
        if (active) setPhotoDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rawPhotoSrc, cropZoom, cropOffsetX, cropOffsetY]);

  const openNewPosition = () => {
    setEditingId(null);
    setName("");
    setRoleTitle("");
    setAffiliation("");
    setCategory("Executive Leadership");
    setContactLink("");
    setAcademicSeason("2026 – 2027");
    setDisplayOrder(leaders.length + 1);
    setIsVisible(true);
    setPhotoDataUrl(null);
    setRawPhotoSrc(null);
    setError(null);
    setShowDrawer(true);
  };

  const openEditPosition = (leader: LeadershipMember) => {
    setEditingId(leader.id);
    setName(leader.name);
    setRoleTitle(leader.roleTitle);
    setAffiliation(leader.affiliation || "");
    setCategory(leader.category || "Executive Leadership");
    setContactLink(leader.contactLink || "");
    setAcademicSeason(leader.academicSeason || "");
    setDisplayOrder(leader.displayOrder || 1);
    setIsVisible(leader.isVisible !== false);
    setPhotoDataUrl(leader.photoDataUrl || null);
    setRawPhotoSrc(null);
    setError(null);
    setShowDrawer(true);
  };

  const handlePhotoFileChange = (file: File | null) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG, or WebP portrait photograph.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Image file must be under 8 MB.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || "");
      if (result.startsWith("data:image/")) {
        setRawPhotoSrc(result);
        setCropZoom(1.1);
        setCropOffsetX(0);
        setCropOffsetY(15);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const method = editingId ? "PUT" : "POST";
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        name,
        roleTitle,
        affiliation,
        contactLink,
        displayOrder,
        category,
        isVisible,
        academicSeason: academicSeason.trim() || null,
        photoDataUrl,
      };

      const res = await fetch("/api/leadership", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save leadership member.");
      } else {
        setSuccess(
          editingId
            ? `Updated "${name}" on the Leadership Board.`
            : `Added "${name}" to the Leadership Board.`
        );
        setShowDrawer(false);
        await fetchBoard();
      }
    } catch {
      setError("Network error while saving.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleVisibility = async (leader: LeadershipMember) => {
    try {
      const res = await fetch("/api/leadership", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: leader.id,
          name: leader.name,
          roleTitle: leader.roleTitle,
          affiliation: leader.affiliation,
          contactLink: leader.contactLink,
          displayOrder: leader.displayOrder,
          category: leader.category,
          academicSeason: leader.academicSeason,
          isVisible: leader.isVisible === false,
        }),
      });
      if (res.ok) {
        setSuccess(
          leader.isVisible === false
            ? `"${leader.name}" is now visible on the public homepage.`
            : `"${leader.name}" is now hidden from the public homepage.`
        );
        await fetchBoard();
      }
    } catch {
      setError("Failed to update visibility.");
    }
  };

  const handleReorder = async (index: number, dir: -1 | 1) => {
    const targetIdx = index + dir;
    if (targetIdx < 0 || targetIdx >= leaders.length) return;
    const a = leaders[index];
    const b = leaders[targetIdx];
    try {
      await Promise.all([
        fetch("/api/leadership", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...a, displayOrder: b.displayOrder }),
        }),
        fetch("/api/leadership", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...b, displayOrder: a.displayOrder }),
        }),
      ]);
      await fetchBoard();
    } catch {
      setError("Failed to reorder members.");
    }
  };

  const handleDelete = async (leader: LeadershipMember) => {
    if (!confirm(`Remove "${leader.name}" from the Branch Leadership directory?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/leadership?id=${encodeURIComponent(leader.id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setSuccess(`Removed "${leader.name}" from the Leadership Board.`);
        await fetchBoard();
      }
    } catch {
      setError("Failed to remove leadership member.");
    }
  };

  const previewMember: LeadershipMember = {
    id: editingId || "preview",
    name: name.trim() || "Full Name",
    roleTitle: roleTitle.trim() || "Leadership Position",
    affiliation: affiliation.trim() || "Department / Faculty",
    contactLink: contactLink.trim() || null,
    displayOrder,
    category,
    isVisible,
    academicSeason: academicSeason.trim() || null,
    photoDataUrl,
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
      <TopNav />

      <main className="flex-1 w-full min-w-0">
        {/* Banner */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-8">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px]">
              <GraduationCap className="w-[18px] h-[18px]" strokeWidth={1.9} />
              <span>ADMIN PORTAL</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">
              Leadership <span className="att-banner-accent">board</span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container py-7">
          <AdminShell active="leadership" userRole="ADMIN">
            <div className="space-y-8">
              {success && (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{success}</span>
                </div>
              )}
              {error && (
                <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Branch Leadership Directory Management */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold text-[var(--sp-ink)]">
                      Branch leadership directory
                    </h2>
                    <p className="text-xs text-[var(--sp-muted)] mt-0.5">
                      Manage public homepage portraits, categories, order, and visibility.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openNewPosition}
                    className="sp-btn text-xs py-2.5 px-4 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add leader</span>
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-32 rounded-[14px] animate-pulse"
                        style={{ backgroundColor: "var(--sp-panel)" }}
                      />
                    ))}
                  </div>
                ) : leaders.length === 0 ? (
                  <div
                    className="rounded-[14px] border p-10 text-center"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <p className="text-sm font-semibold text-[var(--sp-ink)]">
                      No leadership members configured yet.
                    </p>
                    <p className="text-xs text-[var(--sp-muted)] mt-1">
                      Add Academic Supervision and Executive Leadership members to populate the public homepage directory.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {leaders.map((leader, idx) => (
                      <div
                        key={leader.id}
                        className={`rounded-[15px] border p-4 flex items-center justify-between gap-4 transition-colors ${
                          leader.isVisible === false ? "opacity-60" : ""
                        }`}
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-14 h-14 rounded-full p-[2px] bg-gradient-to-br from-[#E6B84C] to-[#C88A1A] shrink-0">
                            <div className="w-full h-full rounded-full overflow-hidden bg-[#0D213B] flex items-center justify-center">
                              {leader.photoDataUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={leader.photoDataUrl}
                                  alt={leader.name}
                                  className="w-full h-full object-cover object-top"
                                />
                              ) : (
                                <span className="text-sm font-bold text-[#FFBB35]">
                                  {getLeaderInitials(leader.name)}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--sp-gold)]">
                                {leader.category || "Executive Leadership"}
                              </span>
                              {leader.isVisible === false && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-500/20 text-[var(--sp-muted)] font-semibold">
                                  Hidden
                                </span>
                              )}
                            </div>
                            <h3 className="font-bold text-base text-[var(--sp-ink)] truncate">
                              {leader.name}
                            </h3>
                            <p className="text-xs text-[var(--sp-muted)] truncate">
                              {leader.roleTitle}
                              {leader.affiliation ? ` · ${leader.affiliation}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleReorder(idx, -1)}
                            disabled={idx === 0}
                            title="Move up"
                            className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReorder(idx, 1)}
                            disabled={idx === leaders.length - 1}
                            title="Move down"
                            className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] disabled:opacity-30 cursor-pointer"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(leader)}
                            title={
                              leader.isVisible === false
                                ? "Show on homepage"
                                : "Hide from homepage"
                            }
                            className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-gold)] cursor-pointer"
                          >
                            {leader.isVisible === false ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditPosition(leader)}
                            title="Edit leader"
                            className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-gold)] cursor-pointer"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(leader)}
                            title="Remove leader"
                            className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Track Leadership Summary Table */}
              <section className="space-y-3">
                <h2 className="text-xl font-bold text-[var(--sp-ink)]">
                  Track leadership
                </h2>
                <div
                  className="rounded-[15px] border overflow-x-auto"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr
                        className="border-b text-xs uppercase tracking-wider text-[var(--sp-muted)]"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <th className="py-3.5 px-5 font-semibold">Track</th>
                        <th className="py-3.5 px-5 font-semibold">Head</th>
                        <th className="py-3.5 px-5 font-semibold">Vice head</th>
                        <th className="py-3.5 px-5 font-semibold text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody
                      className="divide-y"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      {tracks.map((track) => {
                        const head = track.instructors?.find(
                          (i) => i.trackTeamRole === "HEAD"
                        );
                        const vice = track.instructors?.find(
                          (i) => i.trackTeamRole === "VICE_HEAD"
                        );
                        return (
                          <tr
                            key={track.id}
                            className="hover:bg-white/[0.02] transition-colors"
                          >
                            <td className="py-3.5 px-5 font-semibold text-[var(--sp-ink)]">
                              <span className="inline-flex items-center gap-2.5">
                                <TrackBadgeIcon name={track.name} size="sm" />
                                <span>{track.name}</span>
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-[var(--sp-ink)]">
                              {head ? head.name : <span className="text-[var(--sp-muted)]">—</span>}
                            </td>
                            <td className="py-3.5 px-5 text-[var(--sp-ink)]">
                              {vice ? vice.name : <span className="text-[var(--sp-muted)]">—</span>}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <Link
                                href="/admin/teams"
                                className="inline-flex items-center px-3 py-1.5 rounded-lg border text-xs font-semibold hover:border-[#ffbe38] transition-colors"
                                style={{ borderColor: "var(--sp-line)" }}
                              >
                                View team
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </AdminShell>
        </div>
      </main>

      <PortalFooter />

      {/* Add / Edit Leader Modal with Photo Cropper & Live Portrait Card Preview */}
      {showDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDrawer(false);
          }}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] rounded-[18px] border shadow-2xl flex flex-col overflow-hidden"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div
              className="px-5 py-4 border-b flex items-center justify-between"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div>
                <h3 className="font-bold text-base text-[var(--sp-ink)]">
                  {editingId ? "Edit Leadership Member" : "Add Leadership Member"}
                </h3>
                <p className="text-xs text-[var(--sp-muted)]">
                  Upload and crop a portrait photo, configure group &amp; visibility, and preview live before publishing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDrawer(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
            >
              {/* Left Form Fields */}
              <div
                className="lg:col-span-7 overflow-y-auto p-5 space-y-4 text-xs border-b lg:border-b-0 lg:border-r"
                style={{ borderColor: "var(--sp-line)" }}
              >
                {/* Portrait Upload + Cropper */}
                <div
                  className="p-3.5 rounded-xl border space-y-3"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--sp-ink)]">
                      Portrait Photograph
                    </span>
                    <div className="flex items-center gap-2">
                      <label
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-semibold hover:border-[#ffbe38] cursor-pointer"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <Upload className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                        <span>{photoDataUrl ? "Change Photo" : "Upload Photo"}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(e) =>
                            handlePhotoFileChange(e.target.files?.[0] || null)
                          }
                        />
                      </label>
                      {photoDataUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoDataUrl(null);
                            setRawPhotoSrc(null);
                          }}
                          className="text-rose-400 font-semibold hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  {rawPhotoSrc && (
                    <div className="space-y-2 pt-1">
                      <div className="flex items-center gap-2">
                        <ZoomIn className="w-3.5 h-3.5 text-[var(--sp-gold)] shrink-0" />
                        <span className="w-16 text-[var(--sp-muted)]">Zoom</span>
                        <input
                          type="range"
                          min={1}
                          max={2.4}
                          step={0.05}
                          value={cropZoom}
                          onChange={(e) => setCropZoom(Number(e.target.value))}
                          className="flex-1 accent-[#ffbe38]"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-[var(--sp-muted)]">Horizontal</span>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          step={2}
                          value={cropOffsetX}
                          onChange={(e) => setCropOffsetX(Number(e.target.value))}
                          className="flex-1 accent-[#ffbe38]"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-[var(--sp-muted)]">Vertical</span>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          step={2}
                          value={cropOffsetY}
                          onChange={(e) => setCropOffsetY(Number(e.target.value))}
                          className="flex-1 accent-[#ffbe38]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Eng. Abdelrahman Mahmoud"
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
                      Position *
                    </label>
                    <input
                      type="text"
                      required
                      value={roleTitle}
                      onChange={(e) => setRoleTitle(e.target.value)}
                      placeholder="e.g. Branch Supervisor"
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
                    Department / Affiliation
                  </label>
                  <input
                    type="text"
                    value={affiliation}
                    onChange={(e) => setAffiliation(e.target.value)}
                    placeholder="e.g. Faculty of Information Technology, EELU Aswan"
                    className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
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
                      Leadership Category
                    </label>
                    <input
                      list="leadership-categories"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="Academic Supervision or Executive Leadership"
                      className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                    <datalist id="leadership-categories">
                      {DEFAULT_CATEGORIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                      Academic Season
                    </label>
                    <input
                      type="text"
                      value={academicSeason}
                      onChange={(e) => setAcademicSeason(e.target.value)}
                      placeholder="e.g. 2026 – 2027"
                      className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                      LinkedIn URL (optional)
                    </label>
                    <input
                      type="url"
                      value={contactLink}
                      onChange={(e) => setContactLink(e.target.value)}
                      placeholder="https://www.linkedin.com/in/..."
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
                      Display Order
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={displayOrder}
                      onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
                      className="w-full rounded-xl border px-3 py-2 text-xs focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={(e) => setIsVisible(e.target.checked)}
                    className="w-4 h-4 accent-[#ffbe38]"
                  />
                  <span className="font-semibold text-[var(--sp-ink)]">
                    Visible on public homepage directory
                  </span>
                </label>
              </div>

              {/* Right Live Preview Panel */}
              <div
                className="lg:col-span-5 p-5 flex flex-col justify-between gap-4 overflow-y-auto"
                style={{ backgroundColor: "var(--sp-bg)" }}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold uppercase tracking-wider text-[var(--sp-gold)]">
                      Live Homepage Preview
                    </span>
                    <span className="text-[11px] text-[var(--sp-muted)]">
                      {category || "Executive Leadership"}
                    </span>
                  </div>

                  <div className="max-w-[290px] mx-auto">
                    <LeadershipPortraitCard member={previewMember} />
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-end gap-2.5"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  <button
                    type="button"
                    onClick={() => setShowDrawer(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                  >
                    {submitting
                      ? "Saving..."
                      : editingId
                      ? "Save Changes"
                      : "Publish Member"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
