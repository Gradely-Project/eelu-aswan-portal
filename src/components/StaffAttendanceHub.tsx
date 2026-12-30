"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import TrackSelector from "@/components/TrackSelector";
import {
  GraduationCap,
  Search,
  Calendar,
  MapPin,
  Lock,
  Plus,
  X,
} from "lucide-react";

interface SessionRow {
  id: string;
  trackId: string;
  title: string;
  date: string;
  time: string | null;
  location: string | null;
  checkInCode: string | null;
  codeExpiresAt?: string | null;
  track: { id: string; name: string };
  _count: { attendance: number };
}

interface TrackItem {
  id: string;
  name: string;
}

interface StaffAttendanceHubProps {
  userRole: string;
  tracks: TrackItem[];
  selectedTrackId: string;
  onTrackChange: (trackId: string) => void;
  sessions: SessionRow[];
  loading: boolean;
  onRefresh: () => Promise<void>;
}

function getCairoTodayYmd(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().split("T")[0];
  }
}

function formatDateTile(ymd: string): { month: string; day: string } {
  const m = (ymd || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return {
      month: d.toLocaleDateString("en-US", { month: "short" }).toUpperCase(),
      day: String(Number(m[3])),
    };
  }
  return { month: "DATE", day: "—" };
}

type SessionStatusKind = "OPEN" | "UPCOMING" | "PAST";

/**
 * Staff Classroom Attendance Hub matching Screen 04 (04-Classroom-attendance.png).
 */
export default function StaffAttendanceHub({
  userRole,
  tracks,
  selectedTrackId,
  onTrackChange,
  sessions,
  loading,
  onRefresh,
}: StaffAttendanceHubProps) {
  const [statusTab, setStatusTab] = useState<"ALL" | SessionStatusKind>("ALL");
  const [dateRange, setDateRange] = useState<"ALL" | "THIS_WEEK" | "THIS_MONTH">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Add Session Modal (preserved from existing workflow)
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newTrackId, setNewTrackId] = useState(
    selectedTrackId && selectedTrackId !== "ALL" ? selectedTrackId : tracks[0]?.id || ""
  );
  const [newDate, setNewDate] = useState(getCairoTodayYmd());
  const [newTime, setNewTime] = useState("04:00 PM");
  const [newLocation, setNewLocation] = useState("");
  const [adding, setAdding] = useState(false);

  const isExec = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(userRole);
  const todayYmd = useMemo(() => getCairoTodayYmd(), []);

  const classifiedSessions = useMemo(() => {
    const nowMs = Date.now();
    return sessions.map((s) => {
      const isCodeActive = Boolean(
        s.checkInCode &&
          (!s.codeExpiresAt || new Date(s.codeExpiresAt).getTime() > nowMs)
      );
      let kind: SessionStatusKind = "PAST";
      if (isCodeActive) kind = "OPEN";
      else if ((s.date || "") >= todayYmd) kind = "UPCOMING";
      return { ...s, kind };
    });
  }, [sessions, todayYmd]);

  const trackScopedSessions = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    const toYmd = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;
    const wkStart = toYmd(startOfWeek);
    const wkEnd = toYmd(endOfWeek);
    const currentMonthPrefix = todayYmd.slice(0, 7);

    return classifiedSessions.filter((s) => {
      if (selectedTrackId && selectedTrackId !== "ALL" && selectedTrackId !== "NONE") {
        if (s.trackId !== selectedTrackId) return false;
      }
      if (dateRange === "THIS_WEEK") {
        if ((s.date || "") < wkStart || (s.date || "") > wkEnd) return false;
      } else if (dateRange === "THIS_MONTH") {
        if (!(s.date || "").startsWith(currentMonthPrefix)) return false;
      }
      return true;
    });
  }, [classifiedSessions, selectedTrackId, dateRange, todayYmd]);

  const counts = useMemo(() => {
    let open = 0;
    let upcoming = 0;
    let past = 0;
    for (const s of trackScopedSessions) {
      if (s.kind === "OPEN") open++;
      else if (s.kind === "UPCOMING") upcoming++;
      else past++;
    }
    return { all: trackScopedSessions.length, open, upcoming, past };
  }, [trackScopedSessions]);

  const visibleSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = trackScopedSessions.filter((s) => {
      if (statusTab !== "ALL" && s.kind !== statusTab) return false;
      if (q) {
        const hit =
          s.title.toLowerCase().includes(q) ||
          (s.track?.name || "").toLowerCase().includes(q) ||
          (s.location || "").toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    // Order: Open first, then Upcoming (earliest first), then Past (latest first)
    return filtered.sort((a, b) => {
      const rank = { OPEN: 0, UPCOMING: 1, PAST: 2 };
      if (rank[a.kind] !== rank[b.kind]) return rank[a.kind] - rank[b.kind];
      if (a.kind === "UPCOMING") return (a.date || "").localeCompare(b.date || "");
      return (b.date || "").localeCompare(a.date || "");
    });
  }, [trackScopedSessions, statusTab, searchQuery]);

  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenTrack =
      newTrackId ||
      (selectedTrackId !== "ALL" && selectedTrackId !== "NONE"
        ? selectedTrackId
        : tracks[0]?.id);
    if (!newTitle.trim() || !chosenTrack || !newDate) return;
    setAdding(true);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTitle.trim(),
          trackId: chosenTrack,
          date: newDate,
          time: newTime.trim() || null,
          location: newLocation.trim() || null,
        }),
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewTitle("");
        await onRefresh();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to create session.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setAdding(false);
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
      <TopNav
        selectedTrackId={selectedTrackId}
        onTrackChange={isExec ? onTrackChange : undefined}
      />

      <main className="flex-1 w-full min-w-0 pb-16">
        {/* Compact Aswan Panorama Banner */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-7 min-h-[144px] sm:min-h-[164px] flex flex-col justify-center">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[2px]">
              <GraduationCap className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>ATTENDANCE</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.3vw,2.7rem)] font-extrabold leading-[1.08] tracking-[-0.028em]">
              Classroom{" "}
              <span className="att-banner-accent">
                attendance
              </span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6 space-y-5">
          {/* Mobile Track Selector (Screen 16) */}
          {isExec && tracks.length > 0 && (
            <div className="md:hidden">
              <TrackSelector
                tracks={tracks}
                selectedTrackId={selectedTrackId}
                onTrackChange={onTrackChange}
                allowAll
                allLabel="All tracks"
                compactMobileTrigger
              />
            </div>
          )}

          {/* Row 1: Section Summary + Date Filter + Search + Add Session */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div>
              <h2 className="text-[19px] font-bold tracking-[-0.02em] text-[var(--sp-ink)]">
                Session Attendance Log
              </h2>
              <p className="text-[13px] text-[var(--sp-muted)]">
                Launch live QR check-in codes or record attendance manually for each lecture.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Calendar className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  aria-label="Filter sessions by date range"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value as any)}
                  className="appearance-none min-h-[42px] rounded-[10px] border pl-10 pr-8 text-[13.5px] font-medium focus:outline-none focus:border-[#FFBE38] cursor-pointer"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  <option value="ALL">All dates</option>
                  <option value="THIS_WEEK">This week</option>
                  <option value="THIS_MONTH">This month</option>
                </select>
              </div>

              <div className="relative flex-1 sm:flex-none sm:w-[230px]">
                <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search sessions"
                  aria-label="Search sessions"
                  className="w-full min-h-[42px] rounded-[10px] border pl-10 pr-3.5 text-[13.5px] focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setNewTrackId(
                    selectedTrackId && selectedTrackId !== "ALL" && selectedTrackId !== "NONE"
                      ? selectedTrackId
                      : tracks[0]?.id || ""
                  );
                  setShowAddModal(true);
                }}
                className="min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-semibold inline-flex items-center gap-1.5 hover:border-[#FFBE38] cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              >
                <Plus className="w-4 h-4 text-[#FFBE38]" />
                <span>New session</span>
              </button>
            </div>
          </div>

          {/* Row 2: Sessions Heading + Segmented Status Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <h2 className="text-[22px] font-bold tracking-[-0.02em]">Sessions</h2>

            <div
              role="tablist"
              aria-label="Filter sessions by status"
              className="inline-flex items-center p-1 rounded-[11px] border overflow-x-auto max-w-full"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              {(
                [
                  { id: "ALL", label: "All", count: counts.all },
                  { id: "OPEN", label: "Open", count: counts.open },
                  { id: "UPCOMING", label: "Upcoming", count: counts.upcoming },
                  { id: "PAST", label: "Past", count: counts.past },
                ] as const
              ).map((tab) => {
                const active = statusTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStatusTab(tab.id)}
                    className={`min-h-[34px] px-3.5 rounded-[8px] text-[13.5px] whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "font-bold text-[var(--sp-ink)]"
                        : "font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                    }`}
                    style={
                      active
                        ? { backgroundColor: "var(--sp-chip)" }
                        : undefined
                    }
                  >
                    {tab.label} {tab.count}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Sessions Table (Screen 04) */}
          <div
            className="hidden md:block rounded-[15px] border overflow-hidden"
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
                  <th className="py-3.5 pl-6 pr-4">Session</th>
                  <th className="py-3.5 px-4">Track</th>
                  <th className="py-3.5 px-4">Venue</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[14px] text-[var(--sp-muted)]">
                      Loading sessions...
                    </td>
                  </tr>
                ) : visibleSessions.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-[14px] text-[var(--sp-muted)]">
                      No sessions match the current filters.
                    </td>
                  </tr>
                ) : (
                  visibleSessions.map((sess, idx) => {
                    const tile = formatDateTile(sess.date);
                    const isLast = idx === visibleSessions.length - 1;

                    return (
                      <tr
                        key={sess.id}
                        className={`transition-colors hover:bg-white/[0.025] ${
                          !isLast ? "border-b" : ""
                        }`}
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <td className="py-4 pl-6 pr-4">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className="w-[48px] h-[50px] rounded-[10px] border flex flex-col items-center justify-center shrink-0 text-center"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              <span className="text-[10px] font-bold uppercase text-[var(--sp-muted)] leading-none">
                                {tile.month}
                              </span>
                              <span className="text-[17px] font-extrabold leading-tight mt-0.5">
                                {tile.day}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <p
                                dir="auto"
                                className="text-[15.5px] font-bold text-[var(--sp-ink)] truncate"
                              >
                                {sess.title}
                              </p>
                              <p className="text-[13px] text-[var(--sp-muted)] mt-0.5">
                                {sess.time || `${sess._count?.attendance || 0} marked`}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className="inline-flex items-center gap-2 text-[14.5px] font-medium">
                            <TrackBadgeIcon name={sess.track?.name} size="sm" />
                            <span>{sess.track?.name}</span>
                          </div>
                        </td>

                        <td className="py-4 px-4 text-[14px] text-[var(--sp-muted)]">
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 shrink-0" />
                            <span>{sess.location || "—"}</span>
                          </span>
                        </td>

                        <td className="py-4 px-4">
                          {sess.kind === "OPEN" ? (
                            <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-emerald-500 dark:text-[#5CDBB5]">
                              <span className="w-2 h-2 rounded-full bg-current" />
                              <span>Check-in open</span>
                            </span>
                          ) : sess.kind === "UPCOMING" ? (
                            <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-sky-500 dark:text-[#7ABFFF]">
                              <Calendar className="w-4 h-4" />
                              <span>Scheduled</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--sp-muted)]">
                              <Lock className="w-3.5 h-3.5" />
                              <span>Closed</span>
                            </span>
                          )}
                        </td>

                        <td className="py-4 pl-4 pr-6 text-right">
                          {sess.kind === "OPEN" ? (
                            <Link
                              href={`/attendance/${sess.id}`}
                              className="min-h-[40px] px-4 rounded-[9px] bg-[#FFBE38] hover:bg-[#FFD068] text-[13.5px] font-bold inline-flex items-center justify-center transition-colors"
                              style={{ color: "#061321" }}
                            >
                              Take attendance
                            </Link>
                          ) : (
                            <Link
                              href={`/attendance/${sess.id}`}
                              className="min-h-[40px] px-4 rounded-[9px] border text-[13.5px] font-medium hover:border-[#FFBE38] inline-flex items-center justify-center transition-colors"
                              style={{
                                borderColor: "var(--sp-line)",
                                color: "var(--sp-ink)",
                              }}
                            >
                              {sess.kind === "UPCOMING" ? "View session" : "View register"}
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div
                className="rounded-[14px] border p-8 text-center text-[14px] text-[var(--sp-muted)]"
                style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
              >
                Loading sessions...
              </div>
            ) : visibleSessions.length === 0 ? (
              <div
                className="rounded-[14px] border p-8 text-center text-[14px] text-[var(--sp-muted)]"
                style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
              >
                No sessions match the current filters.
              </div>
            ) : (
              visibleSessions.map((sess) => {
                const tile = formatDateTile(sess.date);
                return (
                  <div
                    key={sess.id}
                    className="rounded-[14px] border p-4 space-y-3"
                    style={{ backgroundColor: "var(--sp-panel)", borderColor: "var(--sp-line)" }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-12 rounded-[9px] border flex flex-col items-center justify-center shrink-0"
                          style={{ backgroundColor: "var(--sp-chip)", borderColor: "var(--sp-line)" }}
                        >
                          <span className="text-[9.5px] font-bold uppercase text-[var(--sp-muted)] leading-none">
                            {tile.month}
                          </span>
                          <span className="text-[16px] font-extrabold leading-tight">
                            {tile.day}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p dir="auto" className="text-[15.5px] font-bold truncate">
                            {sess.title}
                          </p>
                          <p className="text-[13px] text-[var(--sp-muted)]">
                            {sess.track?.name}
                            {sess.time ? ` · ${sess.time}` : ""}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="text-[var(--sp-muted)] inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {sess.location || "—"}
                      </span>
                      {sess.kind === "OPEN" ? (
                        <span className="font-semibold text-emerald-400">• Check-in open</span>
                      ) : sess.kind === "UPCOMING" ? (
                        <span className="font-medium text-[#7ABFFF]">Scheduled</span>
                      ) : (
                        <span className="text-[var(--sp-muted)]">Closed</span>
                      )}
                    </div>

                    <Link
                      href={`/attendance/${sess.id}`}
                      className={`w-full min-h-[44px] rounded-[10px] text-[14px] inline-flex items-center justify-center transition-colors ${
                        sess.kind === "OPEN"
                          ? "bg-[#FFBE38] font-bold"
                          : "border font-semibold"
                      }`}
                      style={
                        sess.kind === "OPEN"
                          ? { color: "#061321" }
                          : { borderColor: "var(--sp-line)", color: "var(--sp-ink)" }
                      }
                    >
                      {sess.kind === "OPEN"
                        ? "Take attendance"
                        : sess.kind === "UPCOMING"
                        ? "View session"
                        : "View register"}
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Add Session Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Create new session"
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
              <h3 className="text-[18px] font-bold">New session</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSession} className="space-y-3.5 text-[13.5px]">
              <div>
                <label className="block font-semibold mb-1.5">Session title *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Responsive Web Design"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
                  style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                />
              </div>

              {tracks.length > 1 && (
                <div>
                  <label className="block font-semibold mb-1.5">Track *</label>
                  <select
                    required
                    value={newTrackId}
                    onChange={(e) => setNewTrackId(e.target.value)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3 focus:outline-none focus:border-[#FFBE38]"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  >
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1.5">Date *</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-[10px] border px-3 focus:outline-none focus:border-[#FFBE38]"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1.5">Time</label>
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="2:00 – 4:00 PM"
                    className="w-full min-h-[44px] rounded-[10px] border px-3 focus:outline-none focus:border-[#FFBE38]"
                    style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1.5">Venue / Hall</label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="e.g. Lab 2"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 focus:outline-none focus:border-[#FFBE38]"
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
                  disabled={adding}
                  className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {adding ? "Creating..." : "Create session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
