"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import TopNav from "@/components/TopNav";
import {
  Trophy,
  Sliders,
  Crown,
  Trash2,
  Plus,
  EyeOff,
  Search,
  ChevronDown,
  X,
} from "lucide-react";

interface RankedStudent {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  college: string | null;
  academicYear: string | null;
  image?: string | null;
  presentCount: number;
  attendanceRate: number;
  attendanceScore: number;
  submittedTasksCount: number;
  tasksScore: number;
  bonusScore: number;
  bonusList?: Array<{
    id: string;
    points: number;
    reason: string;
    awardedBy?: string;
    createdAt: string;
  }>;
  totalScore: number;
  rank: number;
}

interface Track {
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

const getInitials = (name: string) => {
  const parts = (name || "ST").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  return (name || "ST").slice(0, 2).toUpperCase();
};

function LaurelWreathSvg({ side }: { side: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 64 132"
      fill="none"
      aria-hidden="true"
      className={`w-10 h-24 sm:w-14 sm:h-32 shrink-0 pointer-events-none select-none ${
        side === "right" ? "-scale-x-100" : ""
      }`}
    >
      <defs>
        <linearGradient id={`laurelGrad-${side}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff0a6" />
          <stop offset="50%" stopColor="#ffbe38" />
          <stop offset="100%" stopColor="#b87814" />
        </linearGradient>
      </defs>
      {/* Curved stem */}
      <path
        d="M54 120C28 104 16 74 22 36C25 22 32 12 40 6"
        stroke={`url(#laurelGrad-${side})`}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Pairs of golden laurel leaves along the branch */}
      {[
        { cx: 36, cy: 14, r1: -48, r2: 18 },
        { cx: 28, cy: 29, r1: -58, r2: 8 },
        { cx: 22, cy: 46, r1: -66, r2: -4 },
        { cx: 20, cy: 64, r1: -74, r2: -14 },
        { cx: 23, cy: 82, r1: -82, r2: -22 },
        { cx: 31, cy: 98, r1: -92, r2: -32 },
        { cx: 43, cy: 112, r1: -108, r2: -44 },
      ].map((leaf, i) => (
        <g key={i}>
          <ellipse
            cx={leaf.cx - 7}
            cy={leaf.cy - 2}
            rx="9"
            ry="3.6"
            transform={`rotate(${leaf.r1} ${leaf.cx - 7} ${leaf.cy - 2})`}
            fill={`url(#laurelGrad-${side})`}
          />
          <ellipse
            cx={leaf.cx + 7}
            cy={leaf.cy + 2}
            rx="8.5"
            ry="3.4"
            transform={`rotate(${leaf.r2} ${leaf.cx + 7} ${leaf.cy + 2})`}
            fill={`url(#laurelGrad-${side})`}
            opacity="0.9"
          />
        </g>
      ))}
    </svg>
  );
}

function MedalBadge({
  rank,
  tier,
}: {
  rank: number;
  tier: "gold" | "silver" | "bronze";
}) {
  const palette =
    tier === "gold"
      ? {
          outer: "linear-gradient(145deg, #fff1aa 0%, #ffbe38 48%, #a66810 100%)",
          inner: "linear-gradient(145deg, #e39f20 0%, #ffcf5c 100%)",
          text: "#2c1800",
          size: "w-11 h-11 sm:w-12 sm:h-12 text-lg sm:text-xl",
        }
      : tier === "silver"
      ? {
          outer: "linear-gradient(145deg, #ffffff 0%, #cbd5e1 52%, #64748b 100%)",
          inner: "linear-gradient(145deg, #94a3b8 0%, #e2e8f0 100%)",
          text: "#0f172a",
          size: "w-9 h-9 sm:w-10 sm:h-10 text-sm sm:text-base",
        }
      : {
          outer: "linear-gradient(145deg, #ffd4b3 0%, #cd8450 52%, #7c421c 100%)",
          inner: "linear-gradient(145deg, #a65d2e 0%, #e6a373 100%)",
          text: "#291103",
          size: "w-9 h-9 sm:w-10 sm:h-10 text-sm sm:text-base",
        };

  return (
    <div
      className={`${palette.size} rounded-full p-[3px] shadow-[0_6px_16px_rgba(0,0,0,0.45)] flex items-center justify-center`}
      style={{ background: palette.outer }}
    >
      <div
        className="w-full h-full rounded-full flex items-center justify-center font-extrabold border border-white/35"
        style={{ background: palette.inner, color: palette.text }}
      >
        {rank}
      </div>
    </div>
  );
}

export default function WeightedLeaderboardPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>("");
  const [leaderboard, setLeaderboard] = useState<RankedStudent[]>([]);
  const [trackStats, setTrackStats] = useState<{ totalSessions: number; totalTasks: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Bonus / Minus Adjustment Modal (Head, Core Team, Chair, Admin)
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustStudent, setAdjustStudent] = useState<RankedStudent | null>(null);
  const [adjustMode, setAdjustMode] = useState<"BONUS" | "MINUS">("BONUS");
  const [adjustPoints, setAdjustPoints] = useState<number>(5);
  const [adjustReason, setAdjustReason] = useState<string>("");
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [submittingAdjust, setSubmittingAdjust] = useState(false);

  // Bonus History Modal
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyStudent, setHistoryStudent] = useState<RankedStudent | null>(null);

  // Anonymous Mode State (Admin Controlled)
  const [isAnonymousMode, setIsAnonymousMode] = useState(false);
  const [togglingAnon, setTogglingAnon] = useState(false);

  const canManageBonus =
    user?.role === "ADMIN" ||
    user?.role === "CHAIR_PERSON" ||
    user?.role === "VICE_CHAIR" ||
    (user?.role === "INSTRUCTOR" && (!user?.assignedTrackId || user?.assignedTrackId === selectedTrackId));

  // Track Caching & Hall of Fame
  const [trackCache, setTrackCache] = useState<Record<string, { leaderboard: RankedStudent[]; stats: any }>>({});
  const [activeTab, setActiveTab] = useState<"STANDINGS" | "HALL_OF_FAME">("STANDINGS");
  const [hofItems, setHofItems] = useState<any[]>([]);
  const [loadingHof, setLoadingHof] = useState(false);
  const [showNominateModal, setShowNominateModal] = useState(false);
  const [nominateStudentName, setNominateStudentName] = useState("");
  const [nominateTrackName, setNominateTrackName] = useState("");
  const [nominateTitle, setNominateTitle] = useState("Outstanding Project Excellence");
  const [nominateBadge, setNominateBadge] = useState("CHAMPION");
  const [nominateNote, setNominateNote] = useState("");
  const [submittingNominate, setSubmittingNominate] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/tracks?summary=true").then((r) => r.json()),
    ])
      .then(([meData, tracksData]) => {
        const u = meData.user;
        setUser(u);
        const tList: Track[] = tracksData.tracks || [];
        if (u?.role === "INSTRUCTOR" && u.assignedTrackId) {
          const myTracks = tList.filter((t) => t.id === u.assignedTrackId);
          setTracks(myTracks.length > 0 ? myTracks : u.assignedTrack ? [u.assignedTrack] : []);
          setSelectedTrackId(u.assignedTrackId);
        } else if (u?.role === "STUDENT") {
          const enrolledTrackIds = u.enrollments?.map((e: any) => e.trackId) || [];
          const studentTracks = tList.filter((t) => enrolledTrackIds.includes(t.id));
          setTracks(studentTracks);
          if (studentTracks.length > 0) {
            setSelectedTrackId(studentTracks[0].id);
          } else {
            setSelectedTrackId("");
            setLoading(false);
          }
        } else {
          setTracks(tList);
          if (tList.length > 0) setSelectedTrackId(tList[0].id);
          else setLoading(false);
        }
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, []);

  const fetchLeaderboard = async (trackId: string) => {
    if (trackCache[trackId]) {
      setLeaderboard(trackCache[trackId].leaderboard);
      setTrackStats(trackCache[trackId].stats);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const res = await fetch(`/api/leaderboard?trackId=${trackId}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        const rows = data.leaderboard || [];
        const st = data.stats || null;
        setLeaderboard(rows);
        if (st) setTrackStats(st);
        if (data.isAnonymousMode !== undefined) setIsAnonymousMode(data.isAnonymousMode);
        setTrackCache((prev) => ({ ...prev, [trackId]: { leaderboard: rows, stats: st } }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleAnonymousMode = async () => {
    if (user?.role !== "ADMIN") return;
    setTogglingAnon(true);
    try {
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anonymousMode: !isAnonymousMode }),
      });
      const data = await res.json();
      if (res.ok) {
        setIsAnonymousMode(data.anonymousMode);
        setTrackCache({});
        if (selectedTrackId) fetchLeaderboard(selectedTrackId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTogglingAnon(false);
    }
  };

  const fetchHallOfFame = async () => {
    setLoadingHof(true);
    try {
      const res = await fetch("/api/hall-of-fame");
      const data = await res.json();
      if (res.ok) setHofItems(data.items || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHof(false);
    }
  };

  useEffect(() => {
    if (selectedTrackId) fetchLeaderboard(selectedTrackId);
  }, [selectedTrackId]);

  useEffect(() => {
    if (activeTab === "HALL_OF_FAME") fetchHallOfFame();
  }, [activeTab]);

  const handleNominate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nominateStudentName || !nominateTitle) return;
    setSubmittingNominate(true);
    try {
      const res = await fetch("/api/hall-of-fame", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentName: nominateStudentName.trim(),
          trackName:
            nominateTrackName.trim() ||
            tracks.find((t) => t.id === selectedTrackId)?.name ||
            "Cross-Track",
          badgeType: nominateBadge,
          title: nominateTitle.trim(),
          note: nominateNote.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowNominateModal(false);
        setNominateStudentName("");
        setNominateNote("");
        fetchHallOfFame();
      } else {
        alert(data.error || "Failed to induct student.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSubmittingNominate(false);
    }
  };

  const handleDeleteHofItem = async (id: string) => {
    if (!confirm("Are you sure you want to remove this student from Hall of Fame?")) return;
    try {
      const res = await fetch(`/api/hall-of-fame?id=${id}`, { method: "DELETE" });
      if (res.ok) fetchHallOfFame();
    } catch {
      alert("Failed to delete record.");
    }
  };

  const isLeadership =
    user?.role === "ADMIN" || user?.role === "CHAIR_PERSON" || user?.role === "VICE_CHAIR";
  const isStudent = user?.role === "STUDENT";
  const canAddBonus =
    isLeadership || (user?.role === "INSTRUCTOR" && user?.assignedTrackId === selectedTrackId);

  const handleAdminAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrackId || !adjustStudent) return;
    setSubmittingAdjust(true);
    setAdjustError(null);

    const numericPoints = Math.abs(adjustPoints || 0);
    const finalPoints = adjustMode === "BONUS" ? numericPoints : -numericPoints;

    try {
      const res = await fetch("/api/bonus", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trackId: selectedTrackId,
          studentId: adjustStudent.id,
          points: finalPoints,
          reason:
            adjustReason.trim() ||
            (adjustMode === "BONUS" ? "Academic Excellence Bonus" : "Administrative Deduction"),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setShowAdjustModal(false);
        setAdjustStudent(null);
        setTrackCache({});
        await fetchLeaderboard(selectedTrackId);
      } else {
        setAdjustError(data.error || "Failed to adjust score.");
      }
    } catch {
      setAdjustError("Network error. Please try again.");
    } finally {
      setSubmittingAdjust(false);
    }
  };

  const openAdjustFor = (st: RankedStudent) => {
    setAdjustStudent(st);
    setAdjustMode("BONUS");
    setAdjustPoints(5);
    setAdjustReason("");
    setAdjustError(null);
    setShowAdjustModal(true);
  };

  const top1 = leaderboard[0] || null;
  const top2 = leaderboard[1] || null;
  const top3 = leaderboard[2] || null;

  // When searching, search across ALL students (including top 3).
  // Otherwise display remaining students (rank 4+) in the table when > 3 students exist,
  // or show all students in the table as well if staff needs quick access when <= 3.
  const tableStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      return leaderboard.filter(
        (st) =>
          st.name.toLowerCase().includes(q) ||
          (st.college || "").toLowerCase().includes(q) ||
          String(st.rank).includes(q)
      );
    }
    if (leaderboard.length > 3) {
      return leaderboard.slice(3);
    }
    return leaderboard;
  }, [leaderboard, searchQuery]);

  const activeTrackName = useMemo(() => {
    const found = tracks.find((t) => t.id === selectedTrackId);
    return found ? found.name.toUpperCase() : "EELU ASWAN";
  }, [tracks, selectedTrackId]);

  const canSwitchTrack = tracks.length > 1;

  const renderPodiumAvatar = (
    st: RankedStudent,
    tier: "gold" | "silver" | "bronze"
  ) => {
    const isMe = !!user?.id && st.id === user.id;
    const ringStyle =
      tier === "gold"
        ? "linear-gradient(145deg, #fff2ad 0%, #ffbe38 50%, #a56910 100%)"
        : tier === "silver"
        ? "linear-gradient(145deg, #ffffff 0%, #cbd5e1 52%, #64748b 100%)"
        : "linear-gradient(145deg, #ffd3b0 0%, #cc834f 52%, #7d441e 100%)";

    const sizeClass =
      tier === "gold"
        ? "w-[116px] h-[116px] sm:w-[144px] sm:h-[144px]"
        : "w-[88px] h-[88px] sm:w-[112px] sm:h-[112px]";

    return (
      <div className="relative flex items-center justify-center">
        {tier === "gold" && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 rounded-full opacity-35 blur-2xl"
            style={{
              background:
                "radial-gradient(circle, rgba(255,190,56,0.55) 0%, rgba(255,190,56,0) 70%)",
            }}
          />
        )}

        {tier === "gold" && <LaurelWreathSvg side="left" />}

        <div className="relative flex flex-col items-center">
          <div
            className={`${sizeClass} rounded-full p-[3.5px] sm:p-[4px] shadow-[0_12px_28px_rgba(0,0,0,0.45)] relative z-10`}
            style={{ background: ringStyle }}
          >
            <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center bg-[#0f243d] border-2 border-[#061321]">
              {st.image ? (
                <img
                  src={st.image}
                  alt={st.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span
                  className={`font-extrabold tracking-tight select-none ${
                    tier === "gold" ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl"
                  }`}
                  style={{
                    color:
                      tier === "gold"
                        ? "#ffbe38"
                        : tier === "silver"
                        ? "#e2e8f0"
                        : "#f0ad7c",
                  }}
                >
                  {getInitials(st.name)}
                </span>
              )}
            </div>
          </div>

          {/* Overlapping Embossed Medal */}
          <div className="-mt-5 sm:-mt-6 relative z-20">
            <MedalBadge rank={st.rank} tier={tier} />
          </div>

          {isMe && (
            <span
              className="mt-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-[#ffbe38] shadow-sm relative z-20"
              style={{ color: "#061321" }}
            >
              You
            </span>
          )}
        </div>

        {tier === "gold" && <LaurelWreathSvg side="right" />}
      </div>
    );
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
      <TopNav
        selectedTrackId={selectedTrackId}
        onTrackChange={(id) => {
          if (id && id !== "ALL") setSelectedTrackId(id);
        }}
      />

      <main className="flex-1 w-full min-w-0">
        {/* Adaptive Panoramic Aswan Banner (Matches Reference) */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 max-w-[1360px] w-[89%] mx-auto py-6 sm:py-8">
            {canSwitchTrack ? (
              <div className="inline-flex items-center relative">
                <select
                  aria-label="Select track"
                  value={selectedTrackId}
                  onChange={(e) => setSelectedTrackId(e.target.value)}
                  className="att-banner-eyebrow appearance-none bg-transparent pr-6 text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px] focus:outline-none cursor-pointer"
                  style={{ backgroundColor: "transparent", border: "none" }}
                >
                  {tracks.map((t) => (
                    <option key={t.id} value={t.id} className="text-slate-900">
                      {t.name.toUpperCase()}
                    </option>
                  ))}
                </select>
                <ChevronDown className="att-banner-eyebrow w-4 h-4 -ml-5 pointer-events-none" />
              </div>
            ) : (
              <div className="att-banner-eyebrow inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px]">
                <span>{activeTrackName}</span>
              </div>
            )}

            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.4vw,2.9rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">
              Track <span className="att-banner-accent">Leaderboard</span>
            </h1>
          </div>
        </section>

        {/* Sub-Navigation Bar Directly Below Banner: Leaderboard | Certificates | Academic Transcript + Hall of Fame */}
        <div
          className="w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="max-w-[1360px] w-[89%] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-6 sm:gap-8 overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("STANDINGS")}
                className={`relative py-3.5 text-[15px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === "STANDINGS"
                    ? "text-[var(--sp-ink)]"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                }`}
              >
                <span>Leaderboard</span>
                {activeTab === "STANDINGS" && (
                  <span className="absolute left-0 right-0 bottom-0 h-[3px] rounded-t-full bg-[#ffbe38]" />
                )}
              </button>

              {!(user?.role === "ADMIN" || user?.role === "CHAIR_PERSON" || user?.role === "VICE_CHAIR") && (
                <Link
                  href="/certificates"
                  className="relative py-3.5 text-[15px] font-medium whitespace-nowrap text-[var(--sp-muted)] hover:text-[var(--sp-ink)] transition-colors"
                >
                  Certificates
                </Link>
              )}

              <Link
                href="/report"
                className="relative py-3.5 text-[15px] font-medium whitespace-nowrap text-[var(--sp-muted)] hover:text-[var(--sp-ink)] transition-colors"
              >
                {isStudent ? "Academic Transcript" : "Reports & Export"}
              </Link>
            </div>

            <div className="flex items-center gap-2.5 pb-3 sm:pb-0 flex-wrap">
              {canSwitchTrack && tracks.length > 0 && (
                <div className="relative inline-flex items-center">
                  <select
                    aria-label="Filter leaderboard by track"
                    value={selectedTrackId}
                    onChange={(e) => setSelectedTrackId(e.target.value)}
                    className="h-9 rounded-[10px] border pl-3.5 pr-8 text-[13px] font-bold appearance-none cursor-pointer focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "rgba(255, 190, 56, 0.55)",
                      color: "var(--sp-ink)",
                    }}
                  >
                    {tracks.map((t) => (
                      <option key={t.id} value={t.id} className="text-slate-900">
                        Track: {t.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-[#946000] dark:text-[#FFBE38] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}

              {user?.role === "ADMIN" && activeTab === "STANDINGS" && (
                <button
                  type="button"
                  onClick={handleToggleAnonymousMode}
                  disabled={togglingAnon}
                  title="Hide or show student names for student accounts"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border text-xs font-semibold transition-colors cursor-pointer ${
                    isAnonymousMode
                      ? "bg-purple-600/20 border-purple-400/50 text-purple-600 dark:text-purple-300"
                      : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>{isAnonymousMode ? "Anonymous: ON" : "Anonymous: OFF"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  setActiveTab(activeTab === "HALL_OF_FAME" ? "STANDINGS" : "HALL_OF_FAME")
                }
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-[10px] border text-[13.5px] font-semibold transition-colors cursor-pointer ${
                  activeTab === "HALL_OF_FAME"
                    ? "bg-[#ffbe38] border-[#ffbe38] text-[#061321]"
                    : "text-[var(--sp-ink)] hover:border-[#ffbe38] border-[var(--sp-line)]"
                }`}
                style={
                  activeTab === "HALL_OF_FAME"
                    ? { color: "#061321" }
                    : { backgroundColor: "var(--sp-panel)" }
                }
              >
                <Trophy
                  className={`w-4 h-4 ${
                    activeTab === "HALL_OF_FAME" ? "text-[#061321]" : "text-[var(--sp-gold)]"
                  }`}
                />
                <span>Hall of Fame</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area (Continuous Vertical Flow — Zero Pagination, Zero Nested Scrollbars) */}
        <div className="max-w-[1360px] w-[89%] mx-auto pt-6 pb-14 space-y-8">
          {activeTab === "HALL_OF_FAME" ? (
            <div className="space-y-6">
              <div className="sp-box p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-[1.6px] text-[var(--sp-gold)] block">
                    EELU Aswan Honors
                  </span>
                  <h2 className="text-2xl sm:text-[26px] font-bold text-[var(--sp-ink)] mt-1 flex items-center gap-2">
                    <Crown className="w-6 h-6 text-[var(--sp-gold)]" />
                    Hall of Fame &amp; Academic Champions
                  </h2>
                  <p className="text-sm text-[var(--sp-muted)] mt-1 max-w-2xl">
                    Honoring standout scholars, top project builders, and track leaders inducted by branch leadership.
                  </p>
                </div>

                {canAddBonus && (
                  <button
                    type="button"
                    onClick={() => setShowNominateModal(true)}
                    className="sp-btn cursor-pointer self-start md:self-auto"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Induct Student</span>
                  </button>
                )}
              </div>

              {loadingHof ? (
                <div className="py-16 text-center text-sm text-[var(--sp-muted)]">
                  Loading Hall of Fame records...
                </div>
              ) : hofItems.length === 0 ? (
                <div className="sp-box p-12 text-center">
                  <Crown className="w-11 h-11 text-[var(--sp-gold)] mx-auto mb-3 opacity-50" />
                  <p className="font-bold text-base text-[var(--sp-ink)]">
                    No Hall of Fame honorees inducted yet.
                  </p>
                  <p className="text-sm text-[var(--sp-muted)] mt-1">
                    Branch leadership and track heads can induct standout scholars here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {hofItems.map((item) => (
                    <div
                      key={item.id}
                      className="sp-box p-6 flex flex-col justify-between gap-4 hover:border-[#ffbe38]/60 transition-colors"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-[#ffbe38]/35 bg-[#ffbe38]/12 text-[var(--sp-gold)]">
                            {item.badgeType === "CHAMPION"
                              ? "Top Champion"
                              : item.badgeType === "FASTEST"
                              ? "Fastest Finisher"
                              : item.badgeType === "STAR"
                              ? "Lecture Star"
                              : "Track Distinction"}
                          </span>

                          {isLeadership && (
                            <button
                              type="button"
                              onClick={() => handleDeleteHofItem(item.id)}
                              className="text-[var(--sp-muted)] hover:text-rose-500 p-1 transition-colors cursor-pointer"
                              title="Remove honor"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        <h3 className="text-lg font-bold text-[var(--sp-ink)]">
                          {item.studentName}
                        </h3>
                        <span className="text-xs font-semibold text-[var(--sp-gold)] block mt-0.5 mb-3">
                          {item.trackName}
                        </span>

                        <div
                          className="p-3.5 rounded-xl border"
                          style={{
                            backgroundColor: "var(--sp-bg)",
                            borderColor: "var(--sp-line)",
                          }}
                        >
                          <p className="text-sm font-semibold text-[var(--sp-ink)]">{item.title}</p>
                          {item.note && (
                            <p className="text-xs text-[var(--sp-muted)] italic mt-1 leading-relaxed">
                              &ldquo;{item.note}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div
                        className="flex items-center justify-between pt-3 border-t text-xs text-[var(--sp-muted)]"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <span>{item.date}</span>
                        <span>{item.inductedBy}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* CONNECTED 3-LEVEL WINNERS PODIUM (Pure CSS + SVG, Matches Reference) */}
              {loading ? (
                <div className="py-12 flex justify-center">
                  <div
                    className="w-full max-w-4xl h-64 rounded-[20px] animate-pulse"
                    style={{ backgroundColor: "var(--sp-panel)" }}
                  />
                </div>
              ) : leaderboard.length > 0 ? (
                <section className="relative pt-4 pb-2 overflow-hidden">
                  {/* Subtle Decorative Golden Topographic Contour Lines on Left & Right */}
                  <svg
                    viewBox="0 0 1200 320"
                    fill="none"
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-35 dark:opacity-45"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M-20 80 C120 60, 150 180, 290 150 M-20 120 C110 100, 165 215, 280 190 M-20 165 C95 145, 160 250, 260 235"
                      stroke="#ffbe38"
                      strokeOpacity="0.32"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M1220 75 C1080 55, 1050 175, 910 145 M1220 118 C1090 98, 1035 212, 920 188 M1220 165 C1105 145, 1040 248, 940 232"
                      stroke="#ffbe38"
                      strokeOpacity="0.32"
                      strokeWidth="1.2"
                    />
                  </svg>

                  {/* Connected Three-Level Podium Grid */}
                  <div className="relative z-10 max-w-[960px] mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-3 items-end gap-4 md:gap-0">
                      {/* 2ND PLACE — LEFT STEP (Silver) */}
                      <div className="order-2 md:order-1 flex flex-col items-center podium-animate podium-delay-2">
                        {top2 ? (
                          <>
                            <div className="mb-3">{renderPodiumAvatar(top2, "silver")}</div>
                            <div className="w-full relative">
                              {/* Metallic Silver Top Rim */}
                              <div
                                className="h-[10px] w-full rounded-tl-[12px] md:rounded-tr-none rounded-tr-[12px]"
                                style={{
                                  background:
                                    "linear-gradient(90deg, #64748b 0%, #e2e8f0 45%, #cbd5e1 100%)",
                                }}
                              />
                              <div className="lb-podium-face border border-t-0 md:border-r-0 rounded-bl-[14px] rounded-br-[14px] md:rounded-br-none px-4 py-5 sm:py-6 text-center min-h-[118px] flex flex-col justify-center">
                                <h3 className="text-[17px] sm:text-[19px] font-bold text-[var(--sp-ink)] truncate">
                                  {top2.name}
                                </h3>
                                <p className="text-xl sm:text-[23px] font-extrabold mt-0.5 text-slate-600 dark:text-[#d5e1ee]">
                                  {top2.totalScore} pts
                                </p>
                                {canManageBonus && (
                                  <button
                                    type="button"
                                    onClick={() => openAdjustFor(top2)}
                                    className="mt-2 mx-auto text-[11px] font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-gold)] cursor-pointer"
                                  >
                                    ± Bonus / Minus
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="hidden md:block h-[118px]" />
                        )}
                      </div>

                      {/* 1ST PLACE — ELEVATED CENTER STEP (Gold + Laurel Wreath) */}
                      <div className="order-1 md:order-2 flex flex-col items-center podium-animate podium-delay-1 relative z-20">
                        {top1 && (
                          <>
                            <div className="mb-3">{renderPodiumAvatar(top1, "gold")}</div>
                            <div className="w-full relative">
                              {/* Metallic Gold Top Rim */}
                              <div
                                className="h-[12px] w-full rounded-t-[12px]"
                                style={{
                                  background:
                                    "linear-gradient(90deg, #b87814 0%, #ffe788 50%, #ffbe38 75%, #b87814 100%)",
                                }}
                              />
                              <div className="lb-podium-center border border-t-0 border-[#ffbe38]/40 rounded-b-[14px] md:rounded-b-none px-5 py-6 sm:py-8 text-center min-h-[146px] flex flex-col justify-center">
                                <h3 className="text-[19px] sm:text-[22px] font-extrabold text-[var(--sp-ink)] truncate">
                                  {top1.name}
                                </h3>
                                <p
                                  className="text-2xl sm:text-[28px] font-extrabold mt-0.5"
                                  style={{ color: "var(--sp-gold)" }}
                                >
                                  {top1.totalScore} pts
                                </p>
                                {canManageBonus && (
                                  <button
                                    type="button"
                                    onClick={() => openAdjustFor(top1)}
                                    className="mt-2 mx-auto text-[11px] font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-gold)] cursor-pointer"
                                  >
                                    ± Bonus / Minus
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        )}
                      </div>

                      {/* 3RD PLACE — RIGHT STEP (Bronze) */}
                      <div className="order-3 flex flex-col items-center podium-animate podium-delay-3">
                        {top3 ? (
                          <>
                            <div className="mb-3">{renderPodiumAvatar(top3, "bronze")}</div>
                            <div className="w-full relative">
                              {/* Metallic Bronze Top Rim */}
                              <div
                                className="h-[10px] w-full rounded-tr-[12px] md:rounded-tl-none rounded-tl-[12px]"
                                style={{
                                  background:
                                    "linear-gradient(90deg, #d9915d 0%, #f4bc90 55%, #8a4b21 100%)",
                                }}
                              />
                              <div className="lb-podium-face border border-t-0 md:border-l-0 rounded-br-[14px] rounded-bl-[14px] md:rounded-bl-none px-4 py-5 sm:py-6 text-center min-h-[118px] flex flex-col justify-center">
                                <h3 className="text-[17px] sm:text-[19px] font-bold text-[var(--sp-ink)] truncate">
                                  {top3.name}
                                </h3>
                                <p className="text-xl sm:text-[23px] font-extrabold mt-0.5 text-[#a85a27] dark:text-[#f0a978]">
                                  {top3.totalScore} pts
                                </p>
                                {canManageBonus && (
                                  <button
                                    type="button"
                                    onClick={() => openAdjustFor(top3)}
                                    className="mt-2 mx-auto text-[11px] font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-gold)] cursor-pointer"
                                  >
                                    ± Bonus / Minus
                                  </button>
                                )}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="hidden md:block h-[118px]" />
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              ) : null}

              {/* STUDENT RANKINGS HEADER + SEARCH */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <div>
                  <h2 className="text-[22px] sm:text-[25px] font-bold tracking-[-0.02em] text-[var(--sp-ink)]">
                    Student rankings
                  </h2>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search students"
                    aria-label="Search students"
                    className="w-full h-10 rounded-[10px] border pl-10 pr-4 text-sm focus:outline-none focus:border-[#ffbe38]"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                      color: "var(--sp-ink)",
                    }}
                  />
                </div>
              </div>

              {/* CONTINUOUS FULL-WIDTH STUDENT RANKINGS TABLE (No Pagination, No Fixed Height) */}
              {loading ? (
                <div className="space-y-2.5">
                  {[1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="h-14 rounded-xl animate-pulse"
                      style={{ backgroundColor: "var(--sp-panel)" }}
                    />
                  ))}
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="sp-box p-12 text-center">
                  <Trophy className="w-10 h-10 text-[var(--sp-muted)] mx-auto mb-2 opacity-60" />
                  <p className="text-base font-semibold text-[var(--sp-ink)]">
                    No ranked records yet for this track
                  </p>
                  <p className="text-sm text-[var(--sp-muted)] mt-1">
                    Rankings appear automatically once attendance or graded tasks are recorded.
                  </p>
                </div>
              ) : tableStudents.length === 0 ? (
                <div className="sp-box p-10 text-center text-sm text-[var(--sp-muted)]">
                  No students match &ldquo;{searchQuery}&rdquo;.
                </div>
              ) : (
                <div>
                  {/* Desktop Full-Width Table */}
                  <div className="hidden md:block w-full">
                    <table className="w-full text-left border-collapse">
                      <thead className="att-thead">
                        <tr className="text-[13px] font-semibold">
                          <th className="py-3.5 pl-5 pr-4 w-20 text-center rounded-l-[10px]">
                            Rank
                          </th>
                          <th className="py-3.5 px-4">Student</th>
                          <th className="py-3.5 px-4 text-center whitespace-nowrap">Attendance</th>
                          <th className="py-3.5 px-4 text-center whitespace-nowrap">Assignments</th>
                          <th className="py-3.5 px-4 text-center whitespace-nowrap">Bonus</th>
                          <th
                            className={`py-3.5 px-4 text-center whitespace-nowrap ${
                              !canManageBonus ? "rounded-r-[10px] pr-6" : ""
                            }`}
                          >
                            Total points
                          </th>
                          {canManageBonus && (
                            <th className="py-3.5 pl-4 pr-5 text-right rounded-r-[10px] whitespace-nowrap">
                              Adjust
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y" style={{ borderColor: "var(--sp-line)" }}>
                        {tableStudents.map((st) => {
                          const isMe = !!user?.id && st.id === user.id;
                          return (
                            <tr
                              key={st.id}
                              className={`transition-colors hover:bg-[var(--sp-panel)]/55 ${
                                isMe ? "lb-row-me" : ""
                              }`}
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <td className="py-3.5 pl-5 pr-4 text-center font-bold text-[15px] text-[var(--sp-ink)]">
                                {st.rank}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3 min-w-0">
                                  {st.image ? (
                                    <img
                                      src={st.image}
                                      alt={st.name}
                                      className="w-9 h-9 rounded-full object-cover border border-white/20 shrink-0"
                                    />
                                  ) : (
                                    <span
                                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 border"
                                      style={{
                                        backgroundColor: isMe ? "#ffbe38" : "var(--sp-chip)",
                                        borderColor: isMe ? "#ffbe38" : "var(--sp-line)",
                                        color: isMe ? "#061321" : "var(--sp-ink)",
                                      }}
                                    >
                                      {getInitials(st.name)}
                                    </span>
                                  )}
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="font-semibold text-[15px] text-[var(--sp-ink)] truncate">
                                      {st.name}
                                    </span>
                                    {isMe && (
                                      <span
                                        className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#ffbe38] shrink-0"
                                        style={{ color: "#061321" }}
                                      >
                                        You
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-center font-medium text-[14.5px] text-[var(--sp-muted)]">
                                {st.attendanceScore}
                              </td>
                              <td className="py-3.5 px-4 text-center font-medium text-[14.5px] text-[var(--sp-muted)]">
                                {st.tasksScore}
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setHistoryStudent(st);
                                    setShowHistoryModal(true);
                                  }}
                                  title="View bonus & adjustment history"
                                  className="font-semibold text-[14.5px] hover:underline cursor-pointer"
                                >
                                  {st.bonusScore > 0 ? (
                                    <span className="text-emerald-600 dark:text-emerald-400">
                                      +{st.bonusScore}
                                    </span>
                                  ) : st.bonusScore < 0 ? (
                                    <span className="text-rose-600 dark:text-rose-400">
                                      {st.bonusScore}
                                    </span>
                                  ) : (
                                    <span className="text-[var(--sp-muted)]">0</span>
                                  )}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 text-center font-extrabold text-[15.5px] text-[var(--sp-ink)]">
                                {st.totalScore}
                              </td>
                              {canManageBonus && (
                                <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => openAdjustFor(st)}
                                    className="sp-outline text-xs py-1.5 px-3 cursor-pointer"
                                  >
                                    ± Bonus
                                  </button>
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Compact Stacked Rankings */}
                  <div
                    className="md:hidden sp-box divide-y overflow-hidden"
                    style={{ borderColor: "var(--sp-line)" }}
                  >
                    {tableStudents.map((st) => {
                      const isMe = !!user?.id && st.id === user.id;
                      return (
                        <div
                          key={st.id}
                          className={`p-4 space-y-2.5 ${isMe ? "lb-row-me" : ""}`}
                          style={{ borderColor: "var(--sp-line)" }}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-7 text-center font-bold text-sm text-[var(--sp-muted)] shrink-0">
                                #{st.rank}
                              </span>
                              <span
                                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                                style={{
                                  backgroundColor: isMe ? "#ffbe38" : "var(--sp-chip)",
                                  color: isMe ? "#061321" : "var(--sp-ink)",
                                }}
                              >
                                {getInitials(st.name)}
                              </span>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-semibold text-[15px] text-[var(--sp-ink)] truncate">
                                  {st.name}
                                </span>
                                {isMe && (
                                  <span
                                    className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#ffbe38] shrink-0"
                                    style={{ color: "#061321" }}
                                  >
                                    You
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="font-extrabold text-[15px] text-[var(--sp-ink)] shrink-0">
                              {st.totalScore} pts
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-xs text-[var(--sp-muted)] pl-10">
                            <span>
                              Attend: {st.attendanceScore} · Tasks: {st.tasksScore} · Bonus:{" "}
                              {st.bonusScore > 0 ? `+${st.bonusScore}` : st.bonusScore}
                            </span>
                            {canManageBonus && (
                              <button
                                type="button"
                                onClick={() => openAdjustFor(st)}
                                className="font-semibold text-[var(--sp-gold)] cursor-pointer"
                              >
                                ± Bonus
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Modal: Bonus / Penalty History (Preserved Intact) */}
      {showHistoryModal && historyStudent && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowHistoryModal(false);
          }}
        >
          <div
            className="w-full max-w-lg rounded-[18px] border p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div
              className="flex items-center justify-between pb-3 mb-4 border-b"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div>
                <h3 className="text-base font-bold text-[var(--sp-ink)]">
                  Bonus &amp; Penalty History
                </h3>
                <span className="text-xs text-[var(--sp-muted)]">{historyStudent.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto text-xs">
              {!historyStudent.bonusList || historyStudent.bonusList.length === 0 ? (
                <p className="text-center text-[var(--sp-muted)] py-6">
                  No bonus or penalty records for this student yet.
                </p>
              ) : (
                historyStudent.bonusList.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border flex items-center justify-between gap-3"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-bold font-mono text-sm ${
                            item.points >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {item.points > 0 ? `+${item.points}` : item.points} pts
                        </span>
                        <span className="text-[11px] text-[var(--sp-muted)]">
                          {item.awardedBy || "Administration"}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--sp-ink)] mt-1">{item.reason}</p>
                      <span className="text-[10.5px] text-[var(--sp-muted)] mt-0.5 block">
                        {new Date(item.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    {canManageBonus && (
                      <button
                        type="button"
                        onClick={async () => {
                          if (!confirm("Delete this bonus/penalty entry?")) return;
                          try {
                            const res = await fetch(`/api/bonus?id=${item.id}`, {
                              method: "DELETE",
                            });
                            if (res.ok) {
                              setShowHistoryModal(false);
                              setTrackCache({});
                              await fetchLeaderboard(selectedTrackId);
                            }
                          } catch {}
                        }}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div
              className="mt-4 pt-3 border-t flex justify-end"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="sp-outline text-xs py-2 px-4 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Bonus / Minus Score Adjustment (Preserved Intact) */}
      {showAdjustModal && adjustStudent && canManageBonus && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowAdjustModal(false);
              setAdjustStudent(null);
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 sm:p-7 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Sliders className="w-5 h-5 text-[var(--sp-gold)]" />
                <div>
                  <h3 className="text-lg font-bold text-[var(--sp-ink)]">
                    {adjustMode === "BONUS" ? "Award Bonus Points (+)" : "Apply Deduction (-)"}
                  </h3>
                  <p className="text-xs text-[var(--sp-muted)]">{adjustStudent.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAdjustModal(false);
                  setAdjustStudent(null);
                }}
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div
              className="grid grid-cols-2 gap-2 mb-4 p-1 rounded-xl border"
              style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                onClick={() => {
                  setAdjustMode("BONUS");
                  if (adjustPoints < 0) setAdjustPoints(Math.abs(adjustPoints));
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  adjustMode === "BONUS"
                    ? "bg-emerald-600 text-white"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                }`}
                style={adjustMode === "BONUS" ? { color: "#FFFFFF" } : undefined}
              >
                + Bonus
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdjustMode("MINUS");
                  if (adjustPoints < 0) setAdjustPoints(Math.abs(adjustPoints));
                }}
                className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  adjustMode === "MINUS"
                    ? "bg-rose-600 text-white"
                    : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                }`}
                style={adjustMode === "MINUS" ? { color: "#FFFFFF" } : undefined}
              >
                - Minus
              </button>
            </div>

            <div
              className="mb-4 p-3.5 rounded-xl border text-xs space-y-1.5"
              style={{ backgroundColor: "var(--sp-bg)", borderColor: "var(--sp-line)" }}
            >
              <div className="flex justify-between">
                <span className="text-[var(--sp-muted)]">Current total:</span>
                <span className="font-mono font-bold">{adjustStudent.totalScore} pts</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--sp-muted)]">Projected total:</span>
                <span className="font-mono font-extrabold text-[var(--sp-gold)]">
                  {Math.round(
                    (adjustStudent.totalScore +
                      (adjustMode === "BONUS"
                        ? Math.abs(adjustPoints || 0)
                        : -Math.abs(adjustPoints || 0))) *
                      10
                  ) / 10}{" "}
                  pts
                </span>
              </div>
            </div>

            {adjustError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 dark:text-rose-400 text-xs font-semibold">
                {adjustError}
              </div>
            )}

            <form onSubmit={handleAdminAdjust} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Points *
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step="any"
                  required
                  value={adjustPoints}
                  onChange={(e) => setAdjustPoints(Math.abs(parseFloat(e.target.value) || 0))}
                  className="w-full rounded-xl border px-4 py-2.5 text-center font-mono text-base font-bold focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Reason / Note *
                </label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Enter reason for this adjustment..."
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div
                className="pt-3 border-t flex justify-end gap-2.5"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowAdjustModal(false);
                    setAdjustStudent(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdjust}
                  className={`px-5 py-2.5 rounded-xl font-bold text-xs cursor-pointer ${
                    adjustMode === "BONUS"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                  style={{ color: "#FFFFFF" }}
                >
                  {submittingAdjust ? "Saving..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Induct Student to Hall of Fame (Preserved Intact) */}
      {showNominateModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowNominateModal(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-[18px] border p-6 sm:p-7 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-[var(--sp-gold)]" />
                <h3 className="text-lg font-bold text-[var(--sp-ink)]">
                  Induct Star to Hall of Fame
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNominateModal(false)}
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleNominate} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Student Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={nominateStudentName}
                  onChange={(e) => setNominateStudentName(e.target.value)}
                  placeholder="e.g. Youssef Mohamed"
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Track / Domain *
                </label>
                <input
                  type="text"
                  disabled={user?.role === "INSTRUCTOR"}
                  value={
                    user?.role === "INSTRUCTOR"
                      ? user.assignedTrack?.name || "Assigned Track"
                      : nominateTrackName ||
                        tracks.find((t) => t.id === selectedTrackId)?.name ||
                        ""
                  }
                  onChange={(e) => setNominateTrackName(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38] disabled:opacity-60"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Distinction Category *
                </label>
                <select
                  value={nominateBadge}
                  onChange={(e) => setNominateBadge(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                >
                  <option value="CHAMPION">Top Champion</option>
                  <option value="FASTEST">Fastest Submissions</option>
                  <option value="STAR">Lecture Star</option>
                  <option value="DISTINCTION">Track Distinction</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Honors Title *
                </label>
                <input
                  type="text"
                  required
                  value={nominateTitle}
                  onChange={(e) => setNominateTitle(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div>
                <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                  Citation Note (Optional)
                </label>
                <textarea
                  rows={3}
                  value={nominateNote}
                  onChange={(e) => setNominateNote(e.target.value)}
                  className="w-full rounded-xl border px-3.5 py-2.5 text-xs focus:outline-none focus:border-[#ffbe38] resize-none"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div
                className="pt-3 border-t flex justify-end gap-2.5"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <button
                  type="button"
                  onClick={() => setShowNominateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingNominate}
                  className="sp-btn text-xs py-2.5 px-5 cursor-pointer disabled:opacity-50"
                >
                  {submittingNominate ? "Inducting..." : "Confirm Induction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
