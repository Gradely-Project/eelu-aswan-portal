"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";

export interface PublicManagerTrack {
  id: string;
  name: string;
}

interface PublicDirectoryMember {
  id: string;
  source: "INSTRUCTOR" | "CUSTOM";
  trackId: string;
  name: string;
  trackTeamRole: "HEAD" | "VICE_HEAD" | "CORE_TEAM";
  photoDataUrl: string | null;
  linkedinUrl: string | null;
  isVisible: boolean;
  displayOrder: number;
}

function getInitials(name: string): string {
  const clean = (name || "").trim();
  if (!clean) return "TM";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function roleBadgeInfo(role: string) {
  if (role === "HEAD") {
    return { label: "Track Head", bg: "#FFBB35", text: "#061526" };
  }
  if (role === "VICE_HEAD") {
    return { label: "Vice Head", bg: "#2563EB", text: "#FFFFFF" };
  }
  return { label: "Core Team", bg: "#22C55E", text: "#042412" };
}

async function cropPortrait(src: string, zoom: number, offsetY: number): Promise<string> {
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
  const maxShiftY = Math.max(0, (drawH - size) / 2);
  const dx = (size - drawW) / 2;
  const dy = (size - drawH) / 2 + (offsetY / 100) * maxShiftY;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, drawW, drawH);
  return canvas.toDataURL("image/jpeg", 0.88);
}

export default function PublicTeamsManager({
  tracks,
}: {
  tracks: PublicManagerTrack[];
}) {
  const [members, setMembers] = useState<PublicDirectoryMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTrackId, setFilterTrackId] = useState<string>("ALL");
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Add / Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PublicDirectoryMember | null>(null);
  const [formTrackId, setFormTrackId] = useState<string>("");
  const [formName, setFormName] = useState<string>("");
  const [formRole, setFormRole] = useState<"HEAD" | "VICE_HEAD" | "CORE_TEAM">("CORE_TEAM");
  const [formLinkedin, setFormLinkedin] = useState<string>("");
  const [formVisible, setFormVisible] = useState<boolean>(true);
  const [rawPhotoSrc, setRawPhotoSrc] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoZoom, setPhotoZoom] = useState<number>(1);
  const [photoOffsetY, setPhotoOffsetY] = useState<number>(0);
  const [saving, setSaving] = useState<boolean>(false);

  const loadMembers = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/public-teams", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setMembers(Array.isArray(data.members) ? data.members : []);
      }
    } catch {
      setError("Failed to load public teams directory.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    if (!rawPhotoSrc) return;
    let active = true;
    cropPortrait(rawPhotoSrc, photoZoom, photoOffsetY)
      .then((url) => {
        if (active) setPhotoPreview(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rawPhotoSrc, photoZoom, photoOffsetY]);

  const trackNameMap = useMemo(
    () => new Map(tracks.map((t) => [t.id, t.name])),
    [tracks]
  );

  const visibleMembers = useMemo(() => {
    const roleRank: Record<string, number> = { HEAD: 0, VICE_HEAD: 1, CORE_TEAM: 2 };
    return members
      .filter((m) => filterTrackId === "ALL" || m.trackId === filterTrackId)
      .sort((a, b) => {
        const tnA = trackNameMap.get(a.trackId) || "";
        const tnB = trackNameMap.get(b.trackId) || "";
        if (tnA !== tnB) return tnA.localeCompare(tnB);
        const rA = roleRank[a.trackTeamRole] ?? 3;
        const rB = roleRank[b.trackTeamRole] ?? 3;
        if (rA !== rB) return rA - rB;
        return a.name.localeCompare(b.name);
      });
  }, [members, filterTrackId, trackNameMap]);

  const openAddModal = () => {
    setEditing(null);
    setFormTrackId(
      filterTrackId !== "ALL" ? filterTrackId : tracks[0]?.id || ""
    );
    setFormName("");
    setFormRole("CORE_TEAM");
    setFormLinkedin("");
    setFormVisible(true);
    setRawPhotoSrc(null);
    setPhotoPreview(null);
    setPhotoZoom(1);
    setPhotoOffsetY(0);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (m: PublicDirectoryMember) => {
    setEditing(m);
    setFormTrackId(m.trackId);
    setFormName(m.name);
    setFormRole(m.trackTeamRole);
    setFormLinkedin(m.linkedinUrl || "");
    setFormVisible(m.isVisible);
    setRawPhotoSrc(null);
    setPhotoPreview(m.photoDataUrl || null);
    setPhotoZoom(1);
    setPhotoOffsetY(0);
    setError(null);
    setModalOpen(true);
  };

  const handlePhotoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image file must be under 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const src = String(reader.result || "");
      setRawPhotoSrc(src);
      setPhotoZoom(1);
      setPhotoOffsetY(0);
      try {
        const cropped = await cropPortrait(src, 1, 0);
        setPhotoPreview(cropped);
      } catch {
        setError("Could not process image.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const isEdit = Boolean(editing);
      const res = await fetch("/api/admin/public-teams", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                id: editing!.id,
                source: editing!.source,
                trackId: formTrackId,
                name: formName.trim(),
                trackTeamRole: formRole,
                photoDataUrl: photoPreview,
                linkedinUrl: formLinkedin.trim() || null,
                isVisible: formVisible,
              }
            : {
                trackId: formTrackId,
                name: formName.trim(),
                trackTeamRole: formRole,
                photoDataUrl: photoPreview,
                linkedinUrl: formLinkedin.trim() || null,
                isVisible: formVisible,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save member.");
      } else {
        setSuccess(data.message || "Saved successfully.");
        setModalOpen(false);
        await loadMembers();
      }
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (m: PublicDirectoryMember) => {
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/admin/public-teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: m.id,
          source: m.source,
          photoDataUrl: m.photoDataUrl,
          linkedinUrl: m.linkedinUrl,
          isVisible: !m.isVisible,
        }),
      });
      if (res.ok) {
        setSuccess(
          !m.isVisible
            ? `${m.name} is now visible on /teams.`
            : `${m.name} is now hidden from /teams.`
        );
        await loadMembers();
      }
    } catch {
      setError("Failed to toggle visibility.");
    }
  };

  const handleDelete = async (m: PublicDirectoryMember) => {
    if (m.source === "INSTRUCTOR") {
      await handleToggleVisibility({ ...m, isVisible: true });
      return;
    }
    if (!confirm(`Remove "${m.name}" from the public Track Teams page?`)) return;
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch(`/api/admin/public-teams?id=${encodeURIComponent(m.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete member.");
      } else {
        setSuccess(data.message || "Member removed.");
        await loadMembers();
      }
    } catch {
      setError("Network error while deleting.");
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={filterTrackId}
            onChange={(e) => setFilterTrackId(e.target.value)}
            aria-label="Filter by track"
            className="min-h-[42px] rounded-[10px] border px-3.5 text-[13.5px] font-medium"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <option value="ALL">All tracks ({members.length})</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({members.filter((m) => m.trackId === t.id).length})
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="min-h-[42px] px-4 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[13.5px] font-bold inline-flex items-center gap-2 cursor-pointer"
          style={{ color: "#061321" }}
        >
          <Plus className="w-4 h-4" />
          <span>Add public member</span>
        </button>
      </div>

      {success && (
        <div className="rounded-[12px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-[13.5px] text-emerald-500 dark:text-[#5CDBB5] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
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
            <AlertCircle className="w-4 h-4" />
            {error}
          </span>
          <button type="button" onClick={() => setError(null)} className="p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Members List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 rounded-[14px] border animate-pulse"
              style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
            />
          ))}
        </div>
      ) : visibleMembers.length === 0 ? (
        <div
          className="rounded-[15px] border py-14 px-6 text-center"
          style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
        >
          <Users className="w-9 h-9 text-[#FFBE38] mx-auto mb-2.5 opacity-80" />
          <p className="font-bold text-[15px]">No public team members yet</p>
          <p className="text-xs text-[var(--sp-muted)] mt-1">
            Add Track Heads, Vice Heads, or Core Team students with their photo and LinkedIn URL.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleMembers.map((m) => {
            const badge = roleBadgeInfo(m.trackTeamRole);
            const trackLabel = trackNameMap.get(m.trackId) || "Track";
            return (
              <article
                key={`${m.source}_${m.id}`}
                className={`rounded-[15px] border p-4 flex flex-col justify-between gap-3.5 transition-opacity ${
                  m.isVisible ? "" : "opacity-60"
                }`}
                style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-14 h-14 rounded-full overflow-hidden flex items-center justify-center shrink-0 bg-[#0A1A2F]"
                    style={{ border: `2.5px solid ${badge.bg}` }}
                  >
                    {m.photoDataUrl ? (
                      <img
                        src={m.photoDataUrl}
                        alt={m.name}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <span className="text-sm font-extrabold" style={{ color: badge.bg }}>
                        {getInitials(m.name)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider"
                        style={{ backgroundColor: badge.bg, color: badge.text }}
                      >
                        {badge.label}
                      </span>
                      {!m.isVisible && (
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/20 text-[var(--sp-muted)]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <h4 dir="auto" className="mt-1 text-[15px] font-bold truncate">
                      {m.name}
                    </h4>
                    <p className="text-xs text-[var(--sp-muted)] truncate">{trackLabel}</p>
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex items-center justify-between gap-2 text-xs"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  {m.linkedinUrl ? (
                    <a
                      href={m.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#38BDF8] hover:underline"
                    >
                      <span>LinkedIn</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-[var(--sp-muted)]">No LinkedIn</span>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(m)}
                      title="Edit photo, LinkedIn, and role"
                      className="h-8 px-2.5 rounded-lg border hover:border-[#FFBE38] inline-flex items-center gap-1 font-semibold cursor-pointer"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(m)}
                      title={m.isVisible ? "Hide from /teams" : "Show on /teams"}
                      className="w-8 h-8 rounded-lg border hover:border-[#FFBE38] inline-flex items-center justify-center cursor-pointer"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      {m.isVisible ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-[var(--sp-muted)]" />
                      )}
                    </button>
                    {m.source === "CUSTOM" && (
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        title="Delete from /teams"
                        className="w-8 h-8 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Public Member Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[16px] border p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#946000] dark:text-[#FFBE38]">
                  Public /teams Directory
                </p>
                <h3 className="text-[19px] font-bold mt-0.5">
                  {editing ? `Edit ${editing.name}` : "Add Public Team Member"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-[13.5px]">
              {/* Photo Upload & Crop */}
              <div className="flex flex-col items-center gap-3">
                <div
                  className="w-28 h-28 rounded-full overflow-hidden flex items-center justify-center bg-[#0A1A2F]"
                  style={{ border: `3px solid ${roleBadgeInfo(formRole).bg}` }}
                >
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt={formName || "Preview"}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span
                      className="text-2xl font-extrabold"
                      style={{ color: roleBadgeInfo(formRole).bg }}
                    >
                      {getInitials(formName || "TM")}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label className="min-h-[36px] px-3.5 rounded-[9px] border border-[#FFBE38]/50 bg-[#FFBE38]/10 text-[#946000] dark:text-[#FFBE38] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#FFBE38]/20">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{photoPreview ? "Change photo" : "Upload photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoFile}
                      className="hidden"
                    />
                  </label>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setRawPhotoSrc(null);
                        setPhotoPreview(null);
                      }}
                      className="min-h-[36px] px-3 rounded-[9px] border border-rose-500/35 text-rose-400 text-xs font-semibold hover:bg-rose-500/10 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>

                {rawPhotoSrc && (
                  <div className="w-full grid grid-cols-2 gap-3 pt-1">
                    <label className="text-xs text-[var(--sp-muted)] space-y-1">
                      <span>Zoom ({photoZoom.toFixed(1)}x)</span>
                      <input
                        type="range"
                        min={1}
                        max={2.4}
                        step={0.05}
                        value={photoZoom}
                        onChange={(e) => setPhotoZoom(Number(e.target.value))}
                        className="w-full accent-[#FFBE38]"
                      />
                    </label>
                    <label className="text-xs text-[var(--sp-muted)] space-y-1">
                      <span>Vertical position</span>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        step={2}
                        value={photoOffsetY}
                        onChange={(e) => setPhotoOffsetY(Number(e.target.value))}
                        className="w-full accent-[#FFBE38]"
                      />
                    </label>
                  </div>
                )}
              </div>

              {(!editing || editing.source === "CUSTOM") && (
                <>
                  <div>
                    <label className="block font-semibold mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="e.g. Eng. Ahmed Ali"
                      className="w-full min-h-[42px] rounded-[10px] border px-3.5"
                      style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1.5">Track *</label>
                      <select
                        required
                        value={formTrackId}
                        onChange={(e) => setFormTrackId(e.target.value)}
                        className="w-full min-h-[42px] rounded-[10px] border px-3"
                        style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                      >
                        {tracks.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1.5">Role *</label>
                      <select
                        value={formRole}
                        onChange={(e) =>
                          setFormRole(e.target.value as "HEAD" | "VICE_HEAD" | "CORE_TEAM")
                        }
                        className="w-full min-h-[42px] rounded-[10px] border px-3"
                        style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                      >
                        <option value="HEAD">Track Head (Gold)</option>
                        <option value="VICE_HEAD">Vice Head (Blue)</option>
                        <option value="CORE_TEAM">Core Team (Green)</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block font-semibold mb-1.5">LinkedIn URL</label>
                <input
                  type="url"
                  value={formLinkedin}
                  onChange={(e) => setFormLinkedin(e.target.value)}
                  placeholder="https://www.linkedin.com/in/username"
                  className="w-full min-h-[42px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formVisible}
                  onChange={(e) => setFormVisible(e.target.checked)}
                  className="w-4 h-4 accent-[#FFBE38]"
                />
                <span className="text-[13px] font-medium">Visible on public /teams page</span>
              </label>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-[10px] border font-medium cursor-pointer"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
