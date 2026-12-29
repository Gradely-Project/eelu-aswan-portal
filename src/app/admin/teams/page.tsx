"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import AdminShell from "@/components/AdminShell";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import PublicTeamsManager from "@/components/PublicTeamsManager";
import {
  GraduationCap,
  UserPlus,
  Search,
  Users,
  ArrowUpRight,
  MoreHorizontal,
  X,
  CheckCircle2,
  AlertCircle,
  Ban,
  Trash2,
  Camera,
  Upload,
} from "lucide-react";

interface MemberPublicMeta {
  photoDataUrl?: string | null;
  linkedinUrl?: string | null;
  showOnPublicPage?: boolean;
}

async function cropMemberPortrait(src: string, zoom: number, offsetY: number): Promise<string> {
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

interface Instructor {
  id: string;
  name: string;
  email: string;
  trackTeamRole: string | null;
  assignedTrackId: string | null;
  status?: string;
}

interface Track {
  id: string;
  name: string;
  description: string | null;
  instructors: Instructor[];
}

function getInitials(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "TM";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

function formatRoleLabel(role: string | null): string {
  if (role === "HEAD") return "Head";
  if (role === "VICE_HEAD") return "Vice head";
  return "Core team";
}

export default function AdminTeamsPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [adminTab, setAdminTab] = useState<"accounts" | "public">("accounts");
  const [memberMeta, setMemberMeta] = useState<Record<string, MemberPublicMeta>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  // Team Members Slide-Over Drawer (Screen 08b)
  const [drawerTrackId, setDrawerTrackId] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberRoleFilter, setMemberRoleFilter] = useState("ALL");
  const [openMemberMenuId, setOpenMemberMenuId] = useState<string | null>(null);

  // Member Public Photo & LinkedIn Modal
  const [profileMember, setProfileMember] = useState<Instructor | null>(null);
  const [rawPhotoSrc, setRawPhotoSrc] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoZoom, setPhotoZoom] = useState<number>(1);
  const [photoOffsetY, setPhotoOffsetY] = useState<number>(0);
  const [profileLinkedin, setProfileLinkedin] = useState<string>("");
  const [profileShowPublic, setProfileShowPublic] = useState<boolean>(true);
  const [savingProfile, setSavingProfile] = useState<boolean>(false);

  // Add Member Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "password123",
    trackId: "",
    trackTeamRole: "CORE_TEAM",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchTracks = useCallback(async () => {
    try {
      const [tracksRes, metaRes] = await Promise.all([
        fetch("/api/tracks", { cache: "no-store" }),
        fetch("/api/admin/assign-team", { cache: "no-store" }),
      ]);
      if (tracksRes.ok) {
        const data = await tracksRes.json();
        setTracks(data.tracks || []);
      }
      if (metaRes.ok) {
        const mData = await metaRes.json();
        setMemberMeta(mData.memberMeta || {});
      }
    } catch {
      setError("Failed to load track teams.");
    } finally {
      setLoading(false);
    }
  }, []);

  const openProfileEditor = (member: Instructor) => {
    const existing = memberMeta[member.id] || {};
    setOpenMemberMenuId(null);
    setProfileMember(member);
    setRawPhotoSrc(null);
    setPhotoPreview(existing.photoDataUrl || null);
    setPhotoZoom(1);
    setPhotoOffsetY(0);
    setProfileLinkedin(existing.linkedinUrl || "");
    setProfileShowPublic(existing.showOnPublicPage !== false);
  };

  const handlePhotoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG, or WebP image.");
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
        const cropped = await cropMemberPortrait(src, 1, 0);
        setPhotoPreview(cropped);
      } catch {
        setError("Could not process image.");
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (!rawPhotoSrc) return;
    let active = true;
    cropMemberPortrait(rawPhotoSrc, photoZoom, photoOffsetY)
      .then((url) => {
        if (active) setPhotoPreview(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [rawPhotoSrc, photoZoom, photoOffsetY]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileMember) return;
    setSavingProfile(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/admin/assign-team", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: profileMember.id,
          photoDataUrl: photoPreview,
          linkedinUrl: profileLinkedin.trim() || null,
          showOnPublicPage: profileShowPublic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update profile.");
      } else {
        setMemberMeta((prev) => ({ ...prev, [profileMember.id]: data.meta }));
        setSuccess(data.message || "Public profile updated.");
        setProfileMember(null);
      }
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSavingProfile(false);
    }
  };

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

  const drawerTrack = useMemo(
    () => tracks.find((t) => t.id === drawerTrackId) || null,
    [tracks, drawerTrackId]
  );

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      if (roleFilter !== "ALL") {
        const hasRole = t.instructors.some((i) => (i.trackTeamRole || "CORE_TEAM") === roleFilter);
        if (!hasRole) return false;
      }
      if (q) {
        const hitTrack = t.name.toLowerCase().includes(q);
        const hitMember = t.instructors.some(
          (i) => i.name.toLowerCase().includes(q) || i.email.toLowerCase().includes(q)
        );
        if (!hitTrack && !hitMember) return false;
      }
      return true;
    });
  }, [tracks, searchQuery, roleFilter]);

  const drawerMembers = useMemo(() => {
    if (!drawerTrack) return [];
    const q = memberSearch.trim().toLowerCase();
    const order: Record<string, number> = { HEAD: 0, VICE_HEAD: 1, CORE_TEAM: 2 };
    return [...drawerTrack.instructors]
      .filter((m) => {
        if (memberRoleFilter !== "ALL" && (m.trackTeamRole || "CORE_TEAM") !== memberRoleFilter) {
          return false;
        }
        if (q) {
          return m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q);
        }
        return true;
      })
      .sort(
        (a, b) =>
          (order[a.trackTeamRole || "CORE_TEAM"] ?? 3) -
          (order[b.trackTeamRole || "CORE_TEAM"] ?? 3)
      );
  }, [drawerTrack, memberSearch, memberRoleFilter]);

  const openAddMember = (trackId?: string) => {
    setForm({
      name: "",
      email: "",
      password: "password123",
      trackId: trackId || tracks[0]?.id || "",
      trackTeamRole: "CORE_TEAM",
    });
    setError(null);
    setShowAddModal(true);
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/assign-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to assign team member.");
      } else {
        setSuccess(data.message || "Team member assigned successfully.");
        setShowAddModal(false);
        await fetchTracks();
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveMember = async (member: Instructor) => {
    if (!window.confirm(`Remove ${member.name} from this track team?`)) return;
    try {
      const res = await fetch("/api/admin/assign-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ removeUserId: member.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(data.message || `Removed ${member.name}.`);
        setOpenMemberMenuId(null);
        await fetchTracks();
      } else {
        setError(data.error || "Failed to remove member.");
      }
    } catch {
      setError("Network error.");
    }
  };

  const handleSuspendToggle = async (member: Instructor) => {
    const action = member.status === "SUSPENDED" ? "REACTIVATE" : "SUSPEND";
    const verb = action === "SUSPEND" ? "suspend" : "reactivate";
    if (!window.confirm(`Confirm ${verb} account for ${member.name}?`)) return;
    try {
      const res = await fetch("/api/admin/suspend-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: member.id, action }),
      });
      const data = await res.json();
      if (res.ok) {
        setSuccess(data.message || `Updated account status for ${member.name}.`);
        setOpenMemberMenuId(null);
        await fetchTracks();
      } else {
        setError(data.error || "Failed to update account status.");
      }
    } catch {
      setError("Network error.");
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
        {/* Compact Aswan Panorama Banner (Screen 08) */}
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
              Branch{" "}
              <span className="att-banner-accent" style={{ color: "#FFBE38" }}>
                teams
              </span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6">
          <AdminShell active="teams" userRole="ADMIN">
            <div className="space-y-5">
              {/* Header + Add Member */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.02em]">
                  Track teams
                </h2>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <Link
                    href="/teams"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 rounded-[10px] border text-[13.5px] font-semibold inline-flex items-center gap-1.5 hover:border-[#FFBE38] transition-colors"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <span>Public Teams Page</span>
                    <ArrowUpRight className="w-4 h-4 text-[#FFBE38]" />
                  </Link>
                  {adminTab === "accounts" && (
                    <button
                      type="button"
                      onClick={() => openAddMember()}
                      className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer"
                      style={{ color: "#061321" }}
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>Add member</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Workspace Switcher: Instructor Accounts vs Public /teams Page */}
              <div
                className="inline-flex items-center p-1 rounded-[12px] border gap-1"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setAdminTab("accounts")}
                  className={`min-h-[38px] px-4 rounded-[9px] text-[13.5px] font-semibold transition-colors cursor-pointer ${
                    adminTab === "accounts"
                      ? "bg-[#FFBE38] text-[#061321]"
                      : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                  }`}
                >
                  Platform Accounts
                </button>
                <button
                  type="button"
                  onClick={() => setAdminTab("public")}
                  className={`min-h-[38px] px-4 rounded-[9px] text-[13.5px] font-semibold transition-colors cursor-pointer ${
                    adminTab === "public"
                      ? "bg-[#FFBE38] text-[#061321]"
                      : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                  }`}
                >
                  Public /teams Directory
                </button>
              </div>

              {adminTab === "public" ? (
                <PublicTeamsManager tracks={tracks.map((t) => ({ id: t.id, name: t.name }))} />
              ) : (
                <>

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

              {/* Search + Role Filter Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[220px] max-w-[320px]">
                  <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search teams or members"
                    aria-label="Search teams or members"
                    className="w-full min-h-[42px] rounded-[10px] border pl-10 pr-3.5 text-[13.5px] focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[13.5px] text-[var(--sp-muted)]">
                    {filteredTracks.length} {filteredTracks.length === 1 ? "team" : "teams"}
                  </span>
                  <select
                    aria-label="Filter teams by role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="min-h-[40px] rounded-[10px] border px-3.5 text-[13.5px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    <option value="ALL">All roles</option>
                    <option value="HEAD">Head</option>
                    <option value="VICE_HEAD">Vice head</option>
                    <option value="CORE_TEAM">Core team</option>
                  </select>
                </div>
              </div>

              {/* 2-Column Track Team Cards (Screen 08) */}
              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-44 rounded-[15px] animate-pulse"
                      style={{ backgroundColor: "var(--sp-panel)" }}
                    />
                  ))}
                </div>
              ) : filteredTracks.length === 0 ? (
                <div
                  className="rounded-[15px] border p-10 text-center text-[14px] text-[var(--sp-muted)]"
                  style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                >
                  No track teams match your search.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredTracks.map((track) => {
                    const head = track.instructors.find((i) => i.trackTeamRole === "HEAD");
                    const vice = track.instructors.find((i) => i.trackTeamRole === "VICE_HEAD");

                    return (
                      <article
                        key={track.id}
                        className="rounded-[15px] border p-5 flex flex-col justify-between gap-4 transition-colors hover:border-[#FFBE38]/40"
                        style={{
                          backgroundColor: "var(--sp-panel)",
                          borderColor: "var(--sp-line)",
                        }}
                      >
                        {/* Card Top */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className="w-10 h-10 rounded-[10px] border flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: "var(--sp-bg)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              <TrackBadgeIcon name={track.name} />
                            </span>
                            <h3 className="text-[17px] font-bold truncate">{track.name}</h3>
                          </div>

                          <button
                            type="button"
                            onClick={() => openAddMember(track.id)}
                            aria-label={`Add member to ${track.name}`}
                            title="Add member to track"
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] hover:bg-white/5 cursor-pointer"
                          >
                            <MoreHorizontal className="w-5 h-5" />
                          </button>
                        </div>

                        {/* Head & Vice Head Row */}
                        <div
                          className="py-4 border-y grid grid-cols-2 gap-3"
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-9 h-9 rounded-full border flex items-center justify-center text-[12px] font-bold shrink-0"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              {head ? getInitials(head.name) : "—"}
                            </span>
                            <div className="min-w-0">
                              <p dir="auto" className="text-[14px] font-semibold truncate">
                                {head ? head.name : "Unassigned"}
                              </p>
                              <p className="text-[12px] text-[var(--sp-muted)]">Head</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-9 h-9 rounded-full border flex items-center justify-center text-[12px] font-bold shrink-0"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              {vice ? getInitials(vice.name) : "—"}
                            </span>
                            <div className="min-w-0">
                              <p dir="auto" className="text-[14px] font-semibold truncate">
                                {vice ? vice.name : "Unassigned"}
                              </p>
                              <p className="text-[12px] text-[var(--sp-muted)]">Vice head</p>
                            </div>
                          </div>
                        </div>

                        {/* Card Footer */}
                        <div className="flex items-center justify-between gap-2 text-[13.5px]">
                          <span className="inline-flex items-center gap-1.5 text-[var(--sp-muted)]">
                            <Users className="w-4 h-4" />
                            <span>
                              {track.instructors.length}{" "}
                              {track.instructors.length === 1 ? "member" : "members"}
                            </span>
                          </span>

                          <button
                            type="button"
                            onClick={() => {
                              setDrawerTrackId(track.id);
                              setMemberSearch("");
                              setMemberRoleFilter("ALL");
                            }}
                            className="inline-flex items-center gap-1 font-semibold text-[var(--sp-ink)] hover:text-[#FFBE38] transition-colors cursor-pointer"
                          >
                            <span>View team</span>
                            <ArrowUpRight className="w-4 h-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
                </>
              )}
            </div>
          </AdminShell>
        </div>
      </main>

      {/* Team Members Slide-Over Drawer (Screen 08b) */}
      {drawerTrack && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${drawerTrack.name} team members`}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => setDrawerTrackId(null)}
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
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] block">
                    Teams / {drawerTrack.instructors.length} members
                  </span>
                  <h3 className="text-[22px] font-bold mt-1">{drawerTrack.name}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerTrackId(null)}
                  aria-label="Close drawer"
                  className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Find a member"
                    className="w-full min-h-[42px] rounded-[10px] border pl-9 pr-3 text-[13.5px] focus:outline-none focus:border-[#FFBE38]"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
                <select
                  value={memberRoleFilter}
                  onChange={(e) => setMemberRoleFilter(e.target.value)}
                  className="min-h-[42px] rounded-[10px] border px-3 text-[13px] font-medium"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  <option value="ALL">All roles</option>
                  <option value="HEAD">Head</option>
                  <option value="VICE_HEAD">Vice head</option>
                  <option value="CORE_TEAM">Core team</option>
                </select>
              </div>

              <div className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                {drawerMembers.length === 0 ? (
                  <p className="py-10 text-center text-[14px] text-[var(--sp-muted)]">
                    No team members assigned yet.
                  </p>
                ) : (
                  drawerMembers.map((member) => {
                    const isMenu = openMemberMenuId === member.id;
                    return (
                      <div
                        key={member.id}
                        className="py-3.5 flex items-center justify-between gap-3 relative"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-10 h-10 rounded-full border overflow-hidden flex items-center justify-center text-[12.5px] font-bold shrink-0"
                            style={{
                              backgroundColor: "var(--sp-chip)",
                              borderColor: memberMeta[member.id]?.photoDataUrl
                                ? "rgba(255,190,56,0.55)"
                                : "var(--sp-line)",
                            }}
                          >
                            {memberMeta[member.id]?.photoDataUrl ? (
                              <img
                                src={memberMeta[member.id].photoDataUrl!}
                                alt={member.name}
                                className="w-full h-full object-cover object-top"
                              />
                            ) : (
                              getInitials(member.name)
                            )}
                          </span>
                          <div className="min-w-0">
                            <p dir="auto" className="text-[15px] font-semibold truncate">
                              {member.name}
                            </p>
                            <p className="text-[12.5px] text-[var(--sp-muted)] truncate">
                              {formatRoleLabel(member.trackTeamRole)}
                              {member.status === "SUSPENDED" ? " · Suspended" : ""}
                            </p>
                          </div>
                        </div>

                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setOpenMemberMenuId(isMenu ? null : member.id)}
                            aria-label={`Actions for ${member.name}`}
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                          >
                            <MoreHorizontal className="w-5 h-5" />
                          </button>

                          {isMenu && (
                            <div
                              className="absolute right-0 top-full mt-1 z-30 w-52 rounded-[11px] border py-1.5 shadow-xl text-[13.5px]"
                              style={{
                                backgroundColor: "var(--sp-bg)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => openProfileEditor(member)}
                                className="w-full px-3.5 py-2 text-left hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                              >
                                <Camera className="w-4 h-4 text-[#FFBE38]" />
                                <span>Photo &amp; public profile</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSuspendToggle(member)}
                                className="w-full px-3.5 py-2 text-left hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                              >
                                <Ban className="w-4 h-4 text-[#FFBE38]" />
                                <span>
                                  {member.status === "SUSPENDED"
                                    ? "Reactivate account"
                                    : "Suspend account"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveMember(member)}
                                className="w-full px-3.5 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                                <span>Remove from team</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div
              className="pt-5 mt-6 border-t flex items-center justify-between gap-3"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                onClick={() => setDrawerTrackId(null)}
                className="min-h-[44px] px-4 text-[14px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => openAddMember(drawerTrack.id)}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer"
                style={{ color: "#061321" }}
              >
                <UserPlus className="w-4 h-4" />
                <span>Add member</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Assign Team Member Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add track team member"
          className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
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
              <h3 className="text-[19px] font-bold">Add team member</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3.5 text-[13.5px]">
              <div>
                <label className="block font-semibold mb-1.5">Target track *</label>
                <select
                  required
                  value={form.trackId}
                  onChange={(e) => setForm({ ...form, trackId: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border px-3"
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
                <label className="block font-semibold mb-1.5">Team role *</label>
                <select
                  required
                  value={form.trackTeamRole}
                  onChange={(e) => setForm({ ...form, trackTeamRole: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border px-3"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                >
                  <option value="HEAD">Head (Lead Instructor)</option>
                  <option value="VICE_HEAD">Vice head</option>
                  <option value="CORE_TEAM">Core team</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Full name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Mariam Samy"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Email address *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="instructor@eelu.edu.eg"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Initial password *</label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 font-mono"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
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
                  {submitting ? "Saving..." : "Confirm assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Member Public Photo & Profile Modal */}
      {profileMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit public profile for ${profileMember.name}`}
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setProfileMember(null)}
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
                <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-[#946000] dark:text-[#FFBE38]">
                  Public Track Teams Profile
                </p>
                <h3 className="text-[19px] font-bold mt-0.5">{profileMember.name}</h3>
                <p className="text-xs text-[var(--sp-muted)]">
                  {formatRoleLabel(profileMember.trackTeamRole)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfileMember(null)}
                aria-label="Close modal"
                className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-[13.5px]">
              {/* Portrait Preview + Upload */}
              <div className="flex flex-col items-center gap-3">
                <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-[#FFBE38]/70 bg-[#0A1A2F] flex items-center justify-center">
                  {photoPreview ? (
                    <img
                      src={photoPreview}
                      alt={profileMember.name}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="text-2xl font-extrabold text-[#FFBE38]">
                      {getInitials(profileMember.name)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <label className="min-h-[38px] px-3.5 rounded-[9px] border border-[#FFBE38]/50 bg-[#FFBE38]/10 text-[#946000] dark:text-[#FFBE38] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#FFBE38]/20 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{photoPreview ? "Change photo" : "Upload photo"}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoFileChange}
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
                      className="min-h-[38px] px-3 rounded-[9px] border border-rose-500/35 text-rose-400 text-xs font-semibold hover:bg-rose-500/10 cursor-pointer"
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

              <div>
                <label className="block font-semibold mb-1.5">LinkedIn URL (optional)</label>
                <input
                  type="url"
                  value={profileLinkedin}
                  onChange={(e) => setProfileLinkedin(e.target.value)}
                  placeholder="https://www.linkedin.com/in/username"
                  className="w-full min-h-[42px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={profileShowPublic}
                  onChange={(e) => setProfileShowPublic(e.target.checked)}
                  className="w-4 h-4 accent-[#FFBE38] rounded"
                />
                <span className="text-[13px] font-medium">
                  Show on public Track Teams page (/teams)
                </span>
              </label>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setProfileMember(null)}
                  className="min-h-[42px] px-4 rounded-[10px] border font-medium cursor-pointer"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="min-h-[42px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {savingProfile ? "Saving..." : "Save profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
