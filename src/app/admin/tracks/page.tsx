"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import TopNav from "@/components/TopNav";
import AdminShell from "@/components/AdminShell";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import {
  OfficialTrackIcon,
  TRACK_ACCENT_SWATCHES,
  TRACK_ICON_OPTIONS,
  TrackIconKey,
  resolveTrackIdentity,
} from "@/lib/trackIdentity";
import {
  GraduationCap,
  Plus,
  Search,
  Edit3,
  MoreHorizontal,
  Trash2,
  Check,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

interface TrackItem {
  id: string;
  name: string;
  description: string | null;
  icon?: string | null;
  accentColor?: string | null;
  duration?: string | null;
  isActive?: boolean;
  registrationOpen?: boolean;
  displayOrder?: number;
  _count: {
    enrollments: number;
    sessions: number;
    tasks: number;
    instructors: number;
  };
  instructors: Array<{
    id: string;
    name: string;
    trackTeamRole: string | null;
  }>;
}

export default function AdminTracksPage() {
  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Drawers & Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [editTrack, setEditTrack] = useState<TrackItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TrackItem | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editIcon, setEditIcon] = useState<TrackIconKey>("default");
  const [editColor, setEditColor] = useState<string>("#FFBE2E");
  const [editDuration, setEditDuration] = useState<string>("8 Weeks");
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [editRegOpen, setEditRegOpen] = useState<boolean>(true);
  const [editOrder, setEditOrder] = useState<number>(0);

  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchTracks = useCallback(async () => {
    try {
      const res = await fetch("/api/tracks", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const list = data.tracks || [];
        setTracks(list);
        try {
          localStorage.setItem("eelu_tracks_cache", JSON.stringify(list));
        } catch {}
      }
    } catch {
      setError("Failed to load tracks.");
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
    fetchTracks();
  }, [fetchTracks]);

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((t) => {
      const head = t.instructors.find((i) => i.trackTeamRole === "HEAD")?.name || "";
      return (
        t.name.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q) ||
        head.toLowerCase().includes(q)
      );
    });
  }, [tracks, searchQuery]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/tracks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName, description: newDesc }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create track.");
      } else {
        setSuccess(`Track "${data.track.name}" created successfully.`);
        setNewName("");
        setNewDesc("");
        setShowAddModal(false);
        await fetchTracks();
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTrack || updating) return;
    setUpdating(true);
    setError(null);
    try {
      const res = await fetch("/api/tracks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editTrack.id,
          name: editName,
          description: editDesc,
          icon: editIcon,
          accentColor: editColor,
          duration: editDuration,
          isActive: editIsActive,
          registrationOpen: editRegOpen,
          displayOrder: editOrder,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update track.");
      } else {
        setSuccess(`Track "${data.track.name}" updated successfully.`);
        setEditTrack(null);
        await fetchTracks();
      }
    } catch {
      setError("Network error.");
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/tracks?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete track.");
      } else {
        setSuccess(data.message || `Track "${deleteTarget.name}" permanently deleted.`);
        setDeleteTarget(null);
        await fetchTracks();
      }
    } catch {
      setError("Network error.");
    } finally {
      setDeleting(false);
    }
  };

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

      <main className="flex-1 w-full min-w-0 pb-16">
        {/* Compact Aswan Panorama Banner (Screen 09) */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-7 min-h-[144px] sm:min-h-[164px] flex flex-col justify-center">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[2px]">
              <GraduationCap className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>ADMIN PORTAL</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.3vw,2.7rem)] font-extrabold leading-[1.08] tracking-[-0.028em]">
              Manage{" "}
              <span className="att-banner-accent" style={{ color: "#FFBE38" }}>
                tracks
              </span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6">
          <AdminShell active="tracks" userRole="ADMIN">
            <div className="space-y-5">
              {/* Header + Add Track */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.02em]">
                  Track directory
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setShowAddModal(true);
                  }}
                  className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer"
                  style={{ color: "#061321" }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Add track</span>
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

              {/* Status Tab + Search Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-5 text-[14.5px]">
                  <span className="relative pb-2 font-bold text-[#946000] dark:text-[#FFBE38]">
                    All {tracks.length}
                    <span
                      className="absolute left-0 right-0 bottom-0 h-[3px] rounded-full bg-[#FFBE38]"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="pb-2 font-medium text-[var(--sp-muted)]">
                    Active {tracks.length}
                  </span>
                </div>

                <div className="relative w-full sm:w-[270px]">
                  <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find a track"
                    aria-label="Find a track"
                    className="w-full min-h-[42px] rounded-[10px] border pl-10 pr-3.5 text-[13.5px] focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              </div>

              {/* Desktop Compact Directory Table (Screen 09) */}
              <div
                className="hidden md:block rounded-[15px] border overflow-visible"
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
                      <th className="py-3.5 pl-6 pr-4 rounded-tl-[14px]">Track</th>
                      <th className="py-3.5 px-4">Head</th>
                      <th className="py-3.5 px-4">Enrollments</th>
                      <th className="py-3.5 px-4">Sessions</th>
                      <th className="py-3.5 px-4">Tasks</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 pl-4 pr-6 text-right rounded-tr-[14px]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-[14px] text-[var(--sp-muted)]">
                          Loading tracks...
                        </td>
                      </tr>
                    ) : filteredTracks.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-[14px] text-[var(--sp-muted)]">
                          No tracks match your search.
                        </td>
                      </tr>
                    ) : (
                      filteredTracks.map((trk, idx) => {
                        const head = trk.instructors.find((i) => i.trackTeamRole === "HEAD");
                        const isLast = idx === filteredTracks.length - 1;
                        const isMenu = openMenuId === trk.id;

                        return (
                          <tr
                            key={trk.id}
                            className={`transition-colors hover:bg-white/[0.025] ${
                              !isLast ? "border-b" : ""
                            }`}
                            style={{ borderColor: "var(--sp-line)" }}
                          >
                            <td className="py-3.5 pl-6 pr-4">
                              <div className="flex items-center gap-3">
                                <span
                                  className="w-9 h-9 rounded-[9px] border flex items-center justify-center shrink-0"
                                  style={{
                                    backgroundColor: "var(--sp-bg)",
                                    borderColor: "var(--sp-line)",
                                  }}
                                >
                                  <TrackBadgeIcon
                                    name={trk.name}
                                    icon={trk.icon}
                                    accentColor={trk.accentColor}
                                    size="sm"
                                  />
                                </span>
                                <span className="text-[15px] font-bold">{trk.name}</span>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-[14.5px] text-[var(--sp-ink)]">
                              {head ? head.name : <span className="text-[var(--sp-muted)]">Unassigned</span>}
                            </td>

                            <td className="py-3.5 px-4 text-[14.5px] font-medium">
                              {trk._count?.enrollments ?? 0}
                            </td>

                            <td className="py-3.5 px-4 text-[14.5px] font-medium">
                              {trk._count?.sessions ?? 0}
                            </td>

                            <td className="py-3.5 px-4 text-[14.5px] font-medium">
                              {trk._count?.tasks ?? 0}
                            </td>

                            <td className="py-3.5 px-4">
                              <span className="inline-flex items-center gap-2 text-[14px] font-medium text-emerald-500 dark:text-[#5CDBB5]">
                                <span className="w-2 h-2 rounded-full bg-current" />
                                <span>Active</span>
                              </span>
                            </td>

                            <td className="py-3.5 pl-4 pr-6 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const idInfo = resolveTrackIdentity(trk);
                                    setEditTrack(trk);
                                    setEditName(trk.name);
                                    setEditDesc(trk.description || "");
                                    setEditIcon(idInfo.iconKey);
                                    setEditColor(idInfo.accentColor);
                                    setEditDuration(idInfo.duration);
                                    setEditIsActive(idInfo.isActive);
                                    setEditRegOpen(idInfo.registrationOpen);
                                    setEditOrder(idInfo.displayOrder);
                                    setError(null);
                                  }}
                                  className="min-h-[38px] px-3.5 rounded-[9px] border text-[13.5px] font-medium inline-flex items-center gap-1.5 hover:border-[#FFBE38] cursor-pointer"
                                  style={{ borderColor: "var(--sp-line)" }}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>

                                <div className="relative">
                                  <button
                                    type="button"
                                    onClick={() => setOpenMenuId(isMenu ? null : trk.id)}
                                    aria-label={`More actions for ${trk.name}`}
                                    className="w-[38px] h-[38px] rounded-[9px] flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] hover:bg-white/5 cursor-pointer"
                                  >
                                    <MoreHorizontal className="w-5 h-5" />
                                  </button>

                                  {isMenu && (
                                    <div
                                      className="absolute right-0 top-full mt-1 z-30 w-44 rounded-[11px] border py-1.5 shadow-xl text-left text-[13.5px]"
                                      style={{
                                        backgroundColor: "var(--sp-panel)",
                                        borderColor: "var(--sp-line)",
                                      }}
                                    >
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setDeleteTarget(trk);
                                        }}
                                        className="w-full px-3.5 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                        <span>Delete track</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile Track Cards */}
              <div className="md:hidden space-y-3">
                {filteredTracks.map((trk) => {
                  const head = trk.instructors.find((i) => i.trackTeamRole === "HEAD");
                  return (
                    <div
                      key={trk.id}
                      className="rounded-[14px] border p-4 space-y-3"
                      style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <TrackBadgeIcon
                            name={trk.name}
                            icon={trk.icon}
                            accentColor={trk.accentColor}
                          />
                          <span className="text-[16px] font-bold">{trk.name}</span>
                        </div>
                        <span className="text-[13px] font-medium text-emerald-400">• Active</span>
                      </div>
                      <p className="text-[13px] text-[var(--sp-muted)]">
                        Head: {head ? head.name : "Unassigned"} · {trk._count?.enrollments ?? 0}{" "}
                        enrollments · {trk._count?.sessions ?? 0} sessions
                      </p>
                      <div className="flex items-center gap-2 pt-2 border-t" style={{ borderColor: "var(--sp-line)" }}>
                        <button
                          type="button"
                          onClick={() => {
                            const idInfo = resolveTrackIdentity(trk);
                            setEditTrack(trk);
                            setEditName(trk.name);
                            setEditDesc(trk.description || "");
                            setEditIcon(idInfo.iconKey);
                            setEditColor(idInfo.accentColor);
                            setEditDuration(idInfo.duration);
                            setEditIsActive(idInfo.isActive);
                            setEditRegOpen(idInfo.registrationOpen);
                            setEditOrder(idInfo.displayOrder);
                          }}
                          className="flex-1 min-h-[42px] rounded-[9px] border text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <Edit3 className="w-4 h-4" />
                          <span>Edit track</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(trk)}
                          className="min-w-[42px] min-h-[42px] rounded-[9px] border border-rose-500/35 text-rose-400 flex items-center justify-center cursor-pointer"
                          aria-label={`Delete ${trk.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </AdminShell>
        </div>
      </main>

      {/* Edit Track Slide-Over Drawer (Screen 09b) */}
      {editTrack && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit track"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => !updating && setEditTrack(null)}
        >
          <div
            className="w-full max-w-md h-full overflow-y-auto border-l p-6 flex flex-col justify-between shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <form id="edit-track-form" onSubmit={handleUpdate} className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] block">
                    Manage tracks
                  </span>
                  <h3 className="text-[22px] font-bold mt-1">Edit track</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditTrack(null)}
                  className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="block text-[13.5px] font-semibold mb-2">Track name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[46px] rounded-[10px] border px-3.5 text-[14.5px] focus:outline-none focus:border-[#FFBE38]"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-semibold mb-2">Description</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-[10px] border p-3.5 text-[14.5px] leading-relaxed focus:outline-none focus:border-[#FFBE38]"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              {/* Centralized Official Icon Picker */}
              <div>
                <label className="block text-[13.5px] font-semibold mb-2">
                  Official Track Icon
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {TRACK_ICON_OPTIONS.map((opt) => {
                    const active = editIcon === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setEditIcon(opt.key);
                          setEditColor(opt.defaultColor);
                        }}
                        title={opt.label}
                        className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 transition-colors cursor-pointer ${
                          active
                            ? "border-[#FFBE38] bg-[#FFBE38]/15"
                            : "border-[var(--sp-line)] hover:border-[#FFBE38]/50"
                        }`}
                        style={!active ? { backgroundColor: "var(--sp-bg)" } : undefined}
                      >
                        <OfficialTrackIcon
                          iconKey={opt.key}
                          color={active ? editColor : opt.defaultColor}
                          className="w-7 h-7"
                        />
                        <span className="text-[10px] font-semibold truncate w-full text-center">
                          {opt.key.toUpperCase()}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Accent Color Swatches */}
              <div>
                <label className="block text-[13.5px] font-semibold mb-2">
                  Accent Color
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {TRACK_ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setEditColor(hex)}
                      aria-label={`Select accent color ${hex}`}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                        editColor.toLowerCase() === hex.toLowerCase()
                          ? "scale-110 border-white ring-2 ring-[#FFBE38]"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="text"
                    value={editColor}
                    onChange={(e) => setEditColor(e.target.value)}
                    aria-label="Custom hex color"
                    className="w-24 h-8 rounded-lg border px-2 text-xs font-mono focus:outline-none focus:border-[#FFBE38]"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
              </div>

              {/* Duration & Display Order */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[13px] font-semibold mb-1.5">Duration</label>
                  <input
                    type="text"
                    value={editDuration}
                    onChange={(e) => setEditDuration(e.target.value)}
                    placeholder="8 Weeks"
                    className="w-full min-h-[42px] rounded-[10px] border px-3 text-[14px] focus:outline-none focus:border-[#FFBE38]"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
                <div>
                  <label className="block text-[13px] font-semibold mb-1.5">Display order</label>
                  <input
                    type="number"
                    min={0}
                    value={editOrder}
                    onChange={(e) => setEditOrder(Number(e.target.value) || 0)}
                    className="w-full min-h-[42px] rounded-[10px] border px-3 text-[14px] focus:outline-none focus:border-[#FFBE38]"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
              </div>

              {/* Active Status & Registration Availability */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <label
                  className="flex items-center gap-2 p-3 rounded-xl border cursor-pointer"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                >
                  <input
                    type="checkbox"
                    checked={editIsActive}
                    onChange={(e) => setEditIsActive(e.target.checked)}
                    className="w-4 h-4 accent-[#FFBE38]"
                  />
                  <span className="font-semibold">Active track</span>
                </label>
                <label
                  className="flex items-center gap-2 p-3 rounded-xl border cursor-pointer"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                >
                  <input
                    type="checkbox"
                    checked={editRegOpen}
                    onChange={(e) => setEditRegOpen(e.target.checked)}
                    className="w-4 h-4 accent-[#FFBE38]"
                  />
                  <span className="font-semibold">Open for signup</span>
                </label>
              </div>

              {/* Read-Only Track Details Summary */}
              <div
                className="rounded-[12px] border p-4 space-y-2.5 text-[14px]"
                style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
              >
                <h4 className="font-bold text-[15px] mb-1">Track details</h4>
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Head</span>
                  <span className="font-semibold">
                    {editTrack.instructors.find((i) => i.trackTeamRole === "HEAD")?.name ||
                      "Unassigned"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Enrollments</span>
                  <span className="font-semibold">{editTrack._count?.enrollments ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Sessions</span>
                  <span className="font-semibold">{editTrack._count?.sessions ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--sp-muted)]">Tasks</span>
                  <span className="font-semibold">{editTrack._count?.tasks ?? 0}</span>
                </div>
              </div>
            </form>

            <div
              className="pt-5 mt-6 border-t flex items-center justify-between gap-3"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                disabled={updating}
                onClick={() => setEditTrack(null)}
                className="min-h-[44px] px-4 text-[14px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="edit-track-form"
                disabled={updating}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                style={{ color: "#061321" }}
              >
                <Check className="w-4 h-4" />
                <span>{updating ? "Saving..." : "Save changes"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Track Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add new track"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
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
              <h3 className="text-[19px] font-bold">Add track</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-[13.5px]">
              <div>
                <label className="block font-semibold mb-1.5">Track name *</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Mobile Development"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>
              <div>
                <label className="block font-semibold mb-1.5">Description</label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Describe curriculum goals and deliverables..."
                  className="w-full rounded-[10px] border p-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[44px] px-4 rounded-[10px] border font-medium cursor-pointer"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {submitting ? "Creating..." : "Create track"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Permanent Delete Warning Modal (Explicitly lists real dependencies) */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete track confirmation"
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 space-y-4 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <h3 className="text-[19px] font-bold text-rose-500">
              Permanently delete &ldquo;{deleteTarget.name}&rdquo;?
            </h3>
            <p className="text-[14px] text-[var(--sp-muted)] leading-relaxed">
              Deleting this track will permanently remove{" "}
              <strong className="text-[var(--sp-ink)]">
                {deleteTarget._count?.enrollments ?? 0} enrollments
              </strong>
              ,{" "}
              <strong className="text-[var(--sp-ink)]">
                {deleteTarget._count?.sessions ?? 0} sessions
              </strong>
              , and{" "}
              <strong className="text-[var(--sp-ink)]">
                {deleteTarget._count?.tasks ?? 0} tasks
              </strong>{" "}
              (including attendance and submissions) and unassign{" "}
              <strong className="text-[var(--sp-ink)]">
                {deleteTarget._count?.instructors ?? 0} instructors
              </strong>
              . This cannot be undone.
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-[44px] px-4 rounded-[10px] border text-[14px] font-medium cursor-pointer"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="min-h-[44px] px-5 rounded-[10px] bg-rose-600 hover:bg-rose-700 text-[14px] font-bold cursor-pointer disabled:opacity-50"
                style={{ color: "#FFFFFF" }}
              >
                {deleting ? "Deleting..." : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
