"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import AdminShell from "@/components/AdminShell";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import {
  GraduationCap,
  SlidersHorizontal,
  MoreHorizontal,
  Edit2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Plus,
} from "lucide-react";

interface BranchLeader {
  id: string;
  name: string;
  roleTitle: string;
  affiliation: string | null;
  contactLink?: string | null;
  displayOrder: number;
}

interface TrackLeadershipRow {
  id: string;
  name: string;
  instructors: Array<{
    id: string;
    name: string;
    trackTeamRole: string | null;
  }>;
}

function getInitials(name?: string | null): string {
  const clean = (name || "").replace(/^(Prof\.|Dr\.|Eng\.)\s*/gi, "").trim();
  if (!clean) return "BL";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

/**
 * Organizational Leadership Board matching Screen 10 (10-Leadership-board.png):
 * Manages BranchLeader positions (displayed live on the landing page) alongside
 * dynamic Track Leadership (Head & Vice head per track).
 */
export default function LeadershipManagementPage() {
  const [leaders, setLeaders] = useState<BranchLeader[]>([]);
  const [tracks, setTracks] = useState<TrackLeadershipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Manage Position Slide-Over Drawer
  const [showDrawer, setShowDrawer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [affiliation, setAffiliation] = useState("");
  const [contactLink, setContactLink] = useState("");
  const [displayOrder, setDisplayOrder] = useState<number>(1);
  const [submitting, setSubmitting] = useState(false);

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const fetchBoard = useCallback(async () => {
    try {
      const [leadRes, trkRes] = await Promise.all([
        fetch("/api/leadership", { cache: "no-store" }),
        fetch("/api/tracks", { cache: "no-store" }),
      ]);
      const leadData = await leadRes.json().catch(() => ({}));
      const trkData = await trkRes.json().catch(() => ({}));
      if (leadData.leaders) {
        setLeaders(leadData.leaders);
      }
      if (trkData.tracks) {
        setTracks(trkData.tracks);
      }
    } catch {
      setError("Failed to load leadership board.");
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

  const openNewPosition = () => {
    setEditingId(null);
    setName("");
    setRoleTitle("");
    setAffiliation("");
    setContactLink("");
    setDisplayOrder(leaders.length + 1);
    setError(null);
    setShowDrawer(true);
  };

  const openEditPosition = (leader: BranchLeader) => {
    setEditingId(leader.id);
    setName(leader.name);
    setRoleTitle(leader.roleTitle);
    setAffiliation(leader.affiliation || "");
    setContactLink(leader.contactLink || "");
    setDisplayOrder(leader.displayOrder || 1);
    setOpenMenuId(null);
    setError(null);
    setShowDrawer(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const method = editingId ? "PUT" : "POST";
      const payload = editingId
        ? { id: editingId, name, roleTitle, affiliation, contactLink, displayOrder }
        : { name, roleTitle, affiliation, contactLink, displayOrder };

      const res = await fetch("/api/leadership", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save leadership position.");
      } else {
        setSuccess(
          editingId
            ? `Updated "${name}" on Leadership Board.`
            : `Added "${name}" to Leadership Board.`
        );
        setShowDrawer(false);
        await fetchBoard();
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (leader: BranchLeader) => {
    setOpenMenuId(null);
    if (!window.confirm(`Remove "${leader.name}" (${leader.roleTitle}) from the Leadership Board?`)) {
      return;
    }
    try {
      const res = await fetch(`/api/leadership?id=${encodeURIComponent(leader.id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to remove position.");
      } else {
        setSuccess(`Removed "${leader.name}" from Leadership Board.`);
        await fetchBoard();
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
        {/* Compact Aswan Panorama Banner (Screen 10) */}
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
              Leadership{" "}
              <span className="att-banner-accent" style={{ color: "#FFBE38" }}>
                board
              </span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6">
          <AdminShell active="leadership" userRole="ADMIN">
            <div className="space-y-8">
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

              {/* Section 1: Branch Leadership Positions */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.02em]">
                    Branch leadership
                  </h2>
                  <button
                    type="button"
                    onClick={openNewPosition}
                    className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer"
                    style={{ color: "#061321" }}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    <span>Manage positions</span>
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[1, 2].map((i) => (
                      <div
                        key={i}
                        className="h-28 rounded-[15px] animate-pulse"
                        style={{ backgroundColor: "var(--sp-panel)" }}
                      />
                    ))}
                  </div>
                ) : leaders.length === 0 ? (
                  <div
                    className="rounded-[15px] border p-8 text-center text-[14px] text-[var(--sp-muted)]"
                    style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                  >
                    No branch leadership positions configured yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {leaders.map((leader) => {
                      const isMenu = openMenuId === leader.id;
                      return (
                        <div
                          key={leader.id}
                          className="rounded-[15px] border p-5 flex items-center justify-between gap-4 relative"
                          style={{
                            backgroundColor: "var(--sp-panel)",
                            borderColor: "var(--sp-line)",
                          }}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <span
                              className="w-12 h-12 rounded-full border flex items-center justify-center text-[15px] font-bold shrink-0"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              {getInitials(leader.name)}
                            </span>
                            <div className="min-w-0">
                              <span className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#946000] dark:text-[#FFBE38] block truncate">
                                {leader.roleTitle}
                              </span>
                              <p
                                dir="auto"
                                className="text-[19px] font-bold leading-snug mt-0.5 truncate"
                              >
                                {leader.name}
                              </p>
                              {leader.affiliation && (
                                <p className="text-[12.5px] text-[var(--sp-muted)] truncate mt-0.5">
                                  {leader.affiliation}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="relative shrink-0">
                            <button
                              type="button"
                              onClick={() => setOpenMenuId(isMenu ? null : leader.id)}
                              aria-label={`Manage position for ${leader.name}`}
                              className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] hover:bg-white/5 cursor-pointer"
                            >
                              <MoreHorizontal className="w-5 h-5" />
                            </button>

                            {isMenu && (
                              <div
                                className="absolute right-0 top-full mt-1 z-30 w-44 rounded-[11px] border py-1.5 shadow-xl text-[13.5px]"
                                style={{
                                  backgroundColor: "var(--sp-bg)",
                                  borderColor: "var(--sp-line)",
                                }}
                              >
                                <button
                                  type="button"
                                  onClick={() => openEditPosition(leader)}
                                  className="w-full px-3.5 py-2 text-left hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                                >
                                  <Edit2 className="w-4 h-4 text-[#FFBE38]" />
                                  <span>Edit position</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(leader)}
                                  className="w-full px-3.5 py-2 text-left text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Section 2: Track Leadership Table (Screen 10) */}
              <section className="space-y-4">
                <h2 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.02em]">
                  Track leadership
                </h2>

                <div
                  className="rounded-[15px] border overflow-x-auto"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <table className="w-full text-left border-collapse min-w-[620px]">
                    <thead className="att-thead">
                      <tr
                        className="border-b text-[13px] font-semibold"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <th className="py-3.5 pl-6 pr-4">Track</th>
                        <th className="py-3.5 px-4">Head</th>
                        <th className="py-3.5 px-4">Vice head</th>
                        <th className="py-3.5 pl-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tracks.map((trk, idx) => {
                        const head = trk.instructors.find((i) => i.trackTeamRole === "HEAD");
                        const vice = trk.instructors.find((i) => i.trackTeamRole === "VICE_HEAD");
                        const isLast = idx === tracks.length - 1;
                        return (
                          <tr
                            key={trk.id}
                            className={!isLast ? "border-b" : ""}
                            style={{ borderColor: "var(--sp-line)" }}
                          >
                            <td className="py-3.5 pl-6 pr-4">
                              <span className="inline-flex items-center gap-2.5 text-[15px] font-semibold">
                                <TrackBadgeIcon name={trk.name} size="sm" />
                                <span>{trk.name}</span>
                              </span>
                            </td>

                            <td className="py-3.5 px-4">
                              {head ? (
                                <span className="inline-flex items-center gap-2.5 text-[14.5px]">
                                  <span
                                    className="w-8 h-8 rounded-full border flex items-center justify-center text-[11.5px] font-bold shrink-0"
                                    style={{
                                      backgroundColor: "var(--sp-chip)",
                                      borderColor: "var(--sp-line)",
                                    }}
                                  >
                                    {getInitials(head.name)}
                                  </span>
                                  <span className="font-medium">{head.name}</span>
                                </span>
                              ) : (
                                <span className="text-[14px] text-[var(--sp-muted)]">Vacant</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4">
                              {vice ? (
                                <span className="inline-flex items-center gap-2.5 text-[14.5px]">
                                  <span
                                    className="w-8 h-8 rounded-full border flex items-center justify-center text-[11.5px] font-bold shrink-0"
                                    style={{
                                      backgroundColor: "var(--sp-chip)",
                                      borderColor: "var(--sp-line)",
                                    }}
                                  >
                                    {getInitials(vice.name)}
                                  </span>
                                  <span className="font-medium">{vice.name}</span>
                                </span>
                              ) : (
                                <span className="text-[14px] text-[var(--sp-muted)]">Vacant</span>
                              )}
                            </td>

                            <td className="py-3.5 pl-4 pr-6 text-right">
                              <Link
                                href="/admin/teams"
                                className="min-h-[38px] px-4 rounded-[9px] border text-[13.5px] font-medium hover:border-[#FFBE38] inline-flex items-center justify-center transition-colors"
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

      {/* Add / Edit Leadership Position Drawer */}
      {showDrawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? "Edit leadership position" : "Add leadership position"}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => !submitting && setShowDrawer(false)}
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
            <form id="leader-pos-form" onSubmit={handleSubmit} className="space-y-4 text-[13.5px]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] block">
                    Leadership board
                  </span>
                  <h3 className="text-[21px] font-bold mt-1">
                    {editingId ? "Edit position" : "Add leadership position"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDrawer(false)}
                  className="p-1.5 text-[var(--sp-muted)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Full name &amp; title *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Eng. Abdelrahman Mahmoud"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Role title *</label>
                <input
                  type="text"
                  required
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="e.g. Branch Chairperson"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Affiliation / Faculty</label>
                <input
                  type="text"
                  value={affiliation}
                  onChange={(e) => setAffiliation(e.target.value)}
                  placeholder="e.g. Faculty of Information Technology, EELU"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">
                  Contact link (WhatsApp, Email, or LinkedIn)
                </label>
                <input
                  type="text"
                  value={contactLink}
                  onChange={(e) => setContactLink(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Display order</label>
                <input
                  type="number"
                  min={1}
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10) || 1)}
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>
            </form>

            <div
              className="pt-5 mt-6 border-t flex items-center justify-between gap-3"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowDrawer(false)}
                className="min-h-[44px] px-4 text-[14px] font-medium text-[var(--sp-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="leader-pos-form"
                disabled={submitting}
                className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                style={{ color: "#061321" }}
              >
                <Plus className="w-4 h-4" />
                <span>{submitting ? "Saving..." : editingId ? "Save position" : "Add position"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
