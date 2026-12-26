"use client";

import { useEffect, useState } from "react";
import TopNav from "@/components/TopNav";
import Sidebar from "@/components/Sidebar";
import {
  Trophy,
  Sparkles,
  CalendarCheck,
  FileCheck2,
  CheckCircle2,
  AlertCircle,
  Flame,
  Sliders,
  Save,
  Award,
  Crown,
  Star,
  Zap,
  Trash2,
  Plus,
  EyeOff,
  Eye,
} from "lucide-react";

interface RankedStudent {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  college: string | null;
  academicYear: string | null;
  presentCount: number;
  attendanceRate: number;
  attendanceScore: number;
  submittedTasksCount: number;
  tasksScore: number;
  bonusScore: number;
  bonusList?: Array<{ id: string; points: number; reason: string; awardedBy?: string; createdAt: string }>;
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

export default function WeightedLeaderboardPage() {
  const [user, setUser] = useState<UserData | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>("");
  const [leaderboard, setLeaderboard] = useState<RankedStudent[]>([]);
  const [trackStats, setTrackStats] = useState<{ totalSessions: number; totalTasks: number } | null>(null);
  const [loading, setLoading] = useState(true);

  // Bonus / Minus Adjustment Modal (Head, Core Team, Chair, Admin)
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustStudent, setAdjustStudent] = useState<RankedStudent | null>(null);
  const [adjustMode, setAdjustMode] = useState<"BONUS" | "MINUS">("BONUS");
  const [adjustPoints, setAdjustPoints] = useState<number>(5);
  const [adjustReason, setAdjustReason] = useState<string>("");
  const [adjustError, setAdjustError] = useState<string | null>(null);
  const [submittingAdjust, setSubmittingAdjust] = useState(false);

  // Bonus History Popover / Modal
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
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/tracks").then((r) => r.json()),
    ])
      .then(([meData, tracksData]) => {
        const u = meData.user;
        setUser(u);
        const tList: Track[] = tracksData.tracks || [];
        if (u?.role === "INSTRUCTOR" && u.assignedTrackId) {
          const myTracks = tList.filter((t) => t.id === u.assignedTrackId);
          setTracks(myTracks.length > 0 ? myTracks : (u.assignedTrack ? [u.assignedTrack] : []));
          setSelectedTrackId(u.assignedTrackId);
        } else if (u?.role === "STUDENT") {
          // Strictly show only the tracks the student is enrolled in!
          const enrolledTrackIds = u.enrollments?.map((e: any) => e.trackId) || [];
          const studentTracks = tList.filter((t) => enrolledTrackIds.includes(t.id));
          setTracks(studentTracks);
          if (studentTracks.length > 0) {
            setSelectedTrackId(studentTracks[0].id);
          } else {
            setSelectedTrackId("");
          }
        } else {
          setTracks(tList);
          if (tList.length > 0) setSelectedTrackId(tList[0].id);
        }
      })
      .catch((e) => console.error(e));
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
        // Invalidate cache and refetch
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
          trackName: nominateTrackName.trim() || (tracks.find((t) => t.id === selectedTrackId)?.name || "Cross-Track"),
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

  const isLeadership = user?.role === "ADMIN" || user?.role === "CHAIR_PERSON" || user?.role === "VICE_CHAIR";

  const canAddBonus =
    isLeadership ||
    (user?.role === "INSTRUCTOR" && user?.assignedTrackId === selectedTrackId);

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
          reason: adjustReason.trim() || (adjustMode === "BONUS" ? "بونص تفوق إداري" : "خصم درجات إداري"),
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setShowAdjustModal(false);
        setAdjustStudent(null);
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

  const top1 = leaderboard[0];
  const top2 = leaderboard[1];
  const top3 = leaderboard[2];

  return (
    <div className="min-h-screen portal-ambient-bg bg-[#F7F6F2] dark:bg-[#071526] text-[#071526] dark:text-[#F5F7FA] flex flex-col font-sans transition-colors duration-200">
      <TopNav selectedTrackId={selectedTrackId} onTrackChange={(id) => setSelectedTrackId(id)} />

      <div className="flex flex-1">
        <Sidebar userRole={user?.role} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black text-[#E5A93C] uppercase tracking-wider block mb-1">
                Student Rankings
              </span>
              <h1 className="text-2xl sm:text-3xl font-black text-[#F5F7FB] flex items-center gap-2">
                <Trophy className="w-7 h-7 text-[#E5A93C]" />
                Weighted Leaderboard & Rankings
              </h1>
              <p className="text-xs text-[#8FA4BD] font-medium mt-0.5 max-w-2xl">
                Automatically calculated per track based on verified session attendance, assignment scores, and competition bonuses.
              </p>
            </div>

            {/* Switch between Standings and Hall of Fame */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setActiveTab("STANDINGS")}
                className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === "STANDINGS"
                    ? "bg-[#269CF0] text-white shadow-md shadow-[#269CF0]/25"
                    : "bg-[#0D1D32] border border-[#1E3A5F] text-[#8FA4BD] hover:text-white"
                }`}
              >
                <Trophy className="w-4 h-4 text-[#E5A93C]" />
                Track Leaderboard (الترتيب الأكاديمي)
              </button>
              <button
                onClick={() => setActiveTab("HALL_OF_FAME")}
                className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === "HALL_OF_FAME"
                    ? "bg-gradient-to-r from-[#E5A93C] to-amber-500 text-[#07172A] shadow-md shadow-amber-500/25"
                    : "bg-[#0D1D32] border border-[#1E3A5F] text-[#8FA4BD] hover:text-[#E5A93C]"
                }`}
              >
                <Crown className="w-4 h-4" />
                Hall of Fame (لوحة الشرف والأبطال)
              </button>

              {user?.role === "ADMIN" && activeTab === "STANDINGS" && (
                <button
                  onClick={handleToggleAnonymousMode}
                  disabled={togglingAnon}
                  className={`px-4 py-2.5 rounded-xl font-black text-xs transition-all flex items-center gap-2 cursor-pointer shadow-md ${
                    isAnonymousMode
                      ? "bg-purple-600 hover:bg-purple-700 text-white shadow-purple-600/25"
                      : "bg-[#0D1D32] hover:bg-[#1E3A5F] border border-[#1E3A5F] text-[#8FA4BD] hover:text-white"
                  }`}
                  title="إخفاء أو إظهار أسماء باقي الطلاب عند عرض لوحة الشرف للطلبة"
                >
                  <EyeOff className="w-4 h-4" />
                  <span>
                    {isAnonymousMode ? "Anonymous Mode: ON (حجب الأسماء)" : "Anonymous Mode: OFF (عرض الأسماء)"}
                  </span>
                </button>
              )}
            </div>
          </div>

          {activeTab === "HALL_OF_FAME" ? (
            <div className="space-y-6">
              {/* Hall of Fame Hero Banner */}
              <div className="bg-gradient-to-br from-[#0D1D32] via-[#091524] to-[#12233b] border border-[#E5A93C]/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                  <div>
                    <span className="text-[10px] font-black text-[#E5A93C] uppercase tracking-wider block mb-1">
                      ⭐ EELU ASWAN STUDENT BRANCH HONORS
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2">
                      <Crown className="w-7 h-7 text-[#E5A93C]" />
                      Hall of Fame & Academic Champions
                    </h2>
                    <p className="text-xs text-[#8FA4BD] max-w-2xl mt-1">
                      Honoring top-tier students, fastest project finishers, hackathon winners, and lecture stars inducted by academic branch leadership.
                    </p>
                  </div>

                  {canAddBonus && (
                    <button
                      onClick={() => setShowNominateModal(true)}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-[#07172A] font-black text-xs shadow-lg shadow-amber-500/20 transition-all flex items-center gap-2 cursor-pointer self-start md:self-auto"
                    >
                      <Plus className="w-4 h-4" />
                      Induct Student to Hall of Fame
                    </button>
                  )}
                </div>
              </div>

              {/* Honors Grid */}
              {loadingHof ? (
                <div className="py-20 text-center text-xs text-[#8FA4BD]">
                  Loading Hall of Fame records...
                </div>
              ) : hofItems.length === 0 ? (
                <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-12 text-center text-xs text-[#8FA4BD]">
                  <Crown className="w-12 h-12 text-[#E5A93C] mx-auto mb-3 opacity-40" />
                  <p className="font-bold text-sm text-[#F5F7FB] mb-1">No Hall of Fame honorees inducted yet.</p>
                  <p>Branch administration and track heads can induct outstanding champions here.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {hofItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-3xl p-6 bg-[#0D1D32] border border-[#E5A93C]/20 hover:border-[#E5A93C]/50 transition-all shadow-xl relative flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                              item.badgeType === "CHAMPION"
                                ? "bg-amber-500/15 text-[#E5A93C] border-[#E5A93C]/30"
                                : item.badgeType === "FASTEST"
                                ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/30"
                                : item.badgeType === "STAR"
                                ? "bg-purple-500/15 text-purple-300 border-purple-500/30"
                                : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                            }`}
                          >
                            {item.badgeType === "CHAMPION"
                              ? "🏆 Top Champion"
                              : item.badgeType === "FASTEST"
                              ? "⚡ Fastest Submissions"
                              : item.badgeType === "STAR"
                              ? "🌟 Lecture Star"
                              : "🎖️ Track Distinction"}
                          </span>

                          {isLeadership && (
                            <button
                              onClick={() => handleDeleteHofItem(item.id)}
                              className="text-[#8FA4BD] hover:text-rose-400 p-1 transition-colors cursor-pointer"
                              title="Remove honor"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <h3 className="text-lg font-black text-white mb-0.5 group-hover:text-[#E5A93C] transition-colors">
                          {item.studentName}
                        </h3>
                        <span className="text-[11px] font-bold text-[#48D5F5] block mb-2">
                          Track: {item.trackName}
                        </span>

                        <div className="p-3 bg-[#07172A] rounded-xl border border-[#1E3A5F] mb-3">
                          <span className="text-xs font-black text-[#F5F7FB] block mb-1">
                            {item.title}
                          </span>
                          {item.note && (
                            <p className="text-[11px] text-[#8FA4BD] italic leading-relaxed">
                              &ldquo;{item.note}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-[#1E3A5F]/60 text-[10px] text-[#8FA4BD]">
                        <span>Inducted: {item.date}</span>
                        <span className="font-semibold text-slate-400">{item.inductedBy}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Track Switcher Tabs */}
          <div className="bg-[#0D1D32] border border-[#1E3A5F] p-2.5 rounded-2xl overflow-x-auto shadow-md">
            <div className="flex items-center gap-2 min-w-max">
              <span className="text-[11px] font-black text-[#8FA4BD] uppercase px-2">
                Active Track:
              </span>
              {tracks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTrackId(t.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    t.id === selectedTrackId
                      ? "bg-[#269CF0] text-white shadow-md font-black"
                      : "text-[#8FA4BD] hover:text-[#F5F7FB] hover:bg-[#10243C]"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>

          {/* Podium Top 3 */}
          {!loading && leaderboard.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end max-w-4xl mx-auto py-6">
              {/* Silver #2 */}
              {top2 ? (
                <div className="bg-white dark:bg-[#0D1D32] border-2 border-slate-300 dark:border-slate-400/40 rounded-3xl p-6 text-center shadow-lg order-2 md:order-1">
                  <span className="text-3xl block mb-2">🥈</span>
                  <span className="text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest block">
                    Rank #2
                  </span>
                  <h3 className="text-lg font-black text-[#0F172A] dark:text-[#F5F7FB] mt-1">{top2.name}</h3>
                  <span className="text-xs text-[#64748B] dark:text-[#8FA4BD] block mb-3">{top2.college || "Academy Scholar"}</span>
                  <div className="bg-[#F8F6F0] dark:bg-[#07172A] border border-[#E2D7C3] dark:border-[#1E3A5F] py-2 px-4 rounded-xl inline-block">
                    <span className="text-2xl font-black text-[#0F172A] dark:text-[#F5F7FB]">{top2.totalScore}</span>
                    <span className="text-[10px] text-[#64748B] dark:text-[#8FA4BD] ml-1">PTS</span>
                  </div>
                </div>
              ) : (
                <div className="order-2 md:order-1 h-32 hidden md:block" />
              )}

              {/* Gold #1 */}
              {top1 && (
                <div className="bg-gradient-to-b from-[#FFFDF8] via-white to-[#FDF8EE] dark:from-[#10243C] dark:to-[#0D1D32] border-2 border-[#E5A93C] rounded-3xl p-8 text-center shadow-2xl glow-gold order-1 md:order-2 transform -translate-y-2">
                  <span className="text-4xl block mb-2">🥇</span>
                  <div className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#E5A93C]/20 border border-[#E5A93C]/40 text-[#C88A1A] dark:text-[#E5A93C] text-[10px] font-black uppercase mb-1">
                    <Flame className="w-3 h-3" />
                    Grand Champion
                  </div>
                  <h3 className="text-xl font-black text-[#0F172A] dark:text-[#F5F7FB] mt-1">{top1.name}</h3>
                  <span className="text-xs text-[#64748B] dark:text-[#8FA4BD] block mb-4">{top1.college || "Track Leader"}</span>
                  <div className="bg-[#F8F6F0] dark:bg-[#07172A] border border-[#E5A93C]/50 py-3 px-6 rounded-2xl inline-block">
                    <span className="text-3xl font-black text-[#C88A1A] dark:text-[#E5A93C]">{top1.totalScore}</span>
                    <span className="text-xs font-bold text-[#64748B] dark:text-[#8FA4BD] ml-1.5">TOTAL PTS</span>
                  </div>
                </div>
              )}

              {/* Bronze #3 */}
              {top3 ? (
                <div className="bg-white dark:bg-[#0D1D32] border-2 border-amber-300 dark:border-amber-600/30 rounded-3xl p-6 text-center shadow-lg order-3">
                  <span className="text-3xl block mb-2">🥉</span>
                  <span className="text-[10px] font-black text-amber-600 dark:text-amber-500 uppercase tracking-widest block">
                    Rank #3
                  </span>
                  <h3 className="text-lg font-black text-[#0F172A] dark:text-[#F5F7FB] mt-1">{top3.name}</h3>
                  <span className="text-xs text-[#64748B] dark:text-[#8FA4BD] block mb-3">{top3.college || "Academy Scholar"}</span>
                  <div className="bg-[#F8F6F0] dark:bg-[#07172A] border border-[#E2D7C3] dark:border-[#1E3A5F] py-2 px-4 rounded-xl inline-block">
                    <span className="text-2xl font-black text-[#0F172A] dark:text-[#F5F7FB]">{top3.totalScore}</span>
                    <span className="text-[10px] text-[#64748B] dark:text-[#8FA4BD] ml-1">PTS</span>
                  </div>
                </div>
              ) : (
                <div className="order-3 h-32 hidden md:block" />
              )}
            </div>
          )}

          {/* Full Rankings Table */}
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl overflow-hidden shadow-xl">
            <div className="p-4 bg-[#10243C] border-b border-[#1E3A5F] flex items-center justify-between">
              <span className="text-xs font-black text-[#F5F7FB] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#E5A93C]" />
                Track Student Roster Rankings ({leaderboard.length} Students)
              </span>
              <span className="text-[10px] text-[#8FA4BD] font-mono">
                Formula: Verified Session Attendance + Graded Task Scores + Competition Bonuses
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#07172A] text-[#8FA4BD] font-black border-b border-[#1E3A5F]">
                  <tr>
                    <th className="py-3 px-4 text-center">Rank</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Faculty & Year</th>
                    <th className="py-3 px-4 text-center">Attendance Pts</th>
                    <th className="py-3 px-4 text-center">Tasks Pts</th>
                    <th className="py-3 px-4 text-center">Bonus Pts</th>
                    <th className="py-3 px-4 text-center">Total Score</th>
                    {canManageBonus && (
                      <th className="py-3 px-4 text-center">بونص / خصم (Bonus / Minus)</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3A5F]/60">
                  {loading ? (
                    <tr>
                      <td colSpan={canManageBonus ? 8 : 7} className="py-8 text-center text-[#8FA4BD]">
                        Calculating track leaderboard...
                      </td>
                    </tr>
                  ) : leaderboard.length === 0 ? (
                    <tr>
                      <td colSpan={canManageBonus ? 8 : 7} className="py-8 text-center text-[#8FA4BD]">
                        No graded records available for this track yet.
                      </td>
                    </tr>
                  ) : (
                    leaderboard.map((st) => (
                      <tr key={st.id} className="hover:bg-[#10243C]/50 transition-colors">
                        <td className="py-3 px-4 text-center font-black">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-black ${
                              st.rank === 1
                                ? "bg-[#E5A93C] text-[#07172A]"
                                : st.rank === 2
                                ? "bg-slate-300 text-[#07172A]"
                                : st.rank === 3
                                ? "bg-amber-600 text-white"
                                : "bg-[#07172A] text-[#8FA4BD] border border-[#1E3A5F]"
                            }`}
                          >
                            {st.rank === 1 ? "🥇" : st.rank === 2 ? "🥈" : st.rank === 3 ? "🥉" : `#${st.rank}`}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-black text-[#0F172A] dark:text-[#F5F7FB]">{st.name}</span>
                            {st.rank === 1 && (
                              <span title="المتصدر الأول (Track Champion)" className="inline-flex items-center text-[10px] font-black bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full text-amber-500 dark:text-amber-400">
                                👑 بطل التراك
                              </span>
                            )}
                            {st.rank > 1 && st.rank <= 3 && (
                              <span title="Top 3 Podium Elite" className="inline-flex items-center text-[10px] font-black bg-blue-500/15 border border-blue-500/30 px-2 py-0.5 rounded-full text-blue-600 dark:text-blue-400">
                                🏆 Top 3
                              </span>
                            )}
                            {st.attendanceRate >= 100 && (
                              <span title="حضور كامل لكافة الجلسات 100%" className="inline-flex items-center text-[10px] font-black bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full text-emerald-600 dark:text-emerald-400">
                                🎯 100% حضور
                              </span>
                            )}
                            {trackStats && trackStats.totalTasks > 0 && st.submittedTasksCount >= trackStats.totalTasks && (
                              <span title="تسليم وإنجاز كافة المهام والتاسكات المطلوبة" className="inline-flex items-center text-[10px] font-black bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-full text-cyan-600 dark:text-cyan-300">
                                ⚡ إنجاز المهام
                              </span>
                            )}
                            {st.bonusScore > 0 && (
                              <span title="وسام تميز وبونص تفوق إداري" className="inline-flex items-center text-[10px] font-black bg-purple-500/15 border border-purple-500/30 px-2 py-0.5 rounded-full text-purple-600 dark:text-purple-300">
                                🌟 تميز (+{st.bonusScore})
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#8FA4BD]">
                          {st.college || "-"} {st.academicYear && `(${st.academicYear})`}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-[#48D5F5]">
                          {st.attendanceScore}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-emerald-400">
                          {st.tasksScore}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => {
                              setHistoryStudent(st);
                              setShowHistoryModal(true);
                            }}
                            className="font-bold text-xs hover:underline cursor-pointer inline-flex items-center gap-1 group/bonus"
                            title="انقر لعرض سجل تفاصيل البونص والخصومات"
                          >
                            {st.bonusScore > 0 ? (
                              <span className="text-emerald-400 font-bold group-hover/bonus:scale-105 transition-transform">
                                +{st.bonusScore}
                              </span>
                            ) : st.bonusScore < 0 ? (
                              <span className="text-rose-400 font-bold group-hover/bonus:scale-105 transition-transform">
                                {st.bonusScore}
                              </span>
                            ) : (
                              <span className="text-[#8FA4BD]">0</span>
                            )}
                            {st.bonusList && st.bonusList.length > 0 && (
                              <span className="text-[9px] bg-[#07172A] px-1 py-0.5 rounded border border-[#1E3A5F] text-[#48D5F5]">
                                🔍 {st.bonusList.length}
                              </span>
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-center font-black text-sm text-[#F5F7FB]">
                          <span className="bg-[#07172A] border border-[#1E3A5F] px-3 py-1 rounded-lg">
                            {st.totalScore}
                          </span>
                        </td>
                        {canManageBonus && (
                          <td className="py-3 px-4 text-center">
                            <button
                              onClick={() => {
                                setAdjustStudent(st);
                                setAdjustMode("BONUS");
                                setAdjustPoints(5);
                                setAdjustReason("");
                                setAdjustError(null);
                                setShowAdjustModal(true);
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-[#07172A] hover:bg-[#1E3A5F] text-[#48D5F5] hover:text-white border border-[#269CF0]/40 font-bold text-xs transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-sm group mx-auto"
                              title="إضافة بونص أو خصم درجات للطالب"
                            >
                              <span className="font-mono font-black text-emerald-400 group-hover:scale-110 transition-transform">+</span>
                              <span className="font-mono text-[#8FA4BD]">/</span>
                              <span className="font-mono font-black text-rose-400 group-hover:scale-110 transition-transform">-</span>
                              <span>بونص / خصم</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
            </>
          )}

          {/* Modal: Bonus / Penalty History */}
          {showHistoryModal && historyStudent && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 max-w-lg w-full shadow-2xl relative">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1E3A5F]">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold">
                      ★
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-[#F5F7FB]">سجل البونص والخصومات (Bonus & Penalty History)</h3>
                      <span className="text-[10px] text-[#8FA4BD]">{historyStudent.name}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowHistoryModal(false)}
                    className="p-1 rounded-lg text-[#8FA4BD] hover:text-white"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
                  {(!historyStudent.bonusList || historyStudent.bonusList.length === 0) ? (
                    <p className="text-center text-[#8FA4BD] py-6">لا توجد سجلات بونص أو خصم سابقة لهذا الطالب.</p>
                  ) : (
                    historyStudent.bonusList.map((item: any) => (
                      <div
                        key={item.id}
                        className="p-3 rounded-2xl bg-[#07172A] border border-[#1E3A5F] flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-black font-mono text-sm ${
                                item.points >= 0 ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {item.points > 0 ? `+${item.points}` : item.points} PTS
                            </span>
                            <span className="text-[10px] text-[#8FA4BD] bg-[#10243C] px-2 py-0.5 rounded-full border border-[#1E3A5F]">
                              {item.awardedBy || "الإدارة"}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#F5F7FB] mt-1 font-medium">{item.reason}</p>
                          <span className="text-[9px] text-[#8FA4BD] font-mono mt-0.5 block">
                            {new Date(item.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        </div>

                        {canManageBonus && (
                          <button
                            onClick={async () => {
                              if (!confirm("حذف سجل البونص/الخصم هذا؟")) return;
                              try {
                                const res = await fetch(`/api/bonus?id=${item.id}`, { method: "DELETE" });
                                if (res.ok) {
                                  setShowHistoryModal(false);
                                  await fetchLeaderboard(selectedTrackId);
                                }
                              } catch {}
                            }}
                            className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="حذف هذا السجل"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#1E3A5F] flex justify-end">
                  <button
                    onClick={() => setShowHistoryModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-[#1E3A5F] hover:bg-[#269CF0] text-white"
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal: Bonus / Minus Score Adjustment (Head, Core Team, Chair, Admin) */}
          {showAdjustModal && adjustStudent && canManageBonus && (
            <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0D1D32] border border-[#269CF0]/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
                <div className="flex items-center gap-2 mb-2">
                  <span className="p-2 rounded-xl bg-[#269CF0]/20 text-[#48D5F5]">
                    <Sliders className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-xl font-black text-[#F5F7FB]">
                      {adjustMode === "BONUS" ? "إضافة بونص تفوق (+)" : "تطبيق خصم درجات (-)"}
                    </h3>
                    <p className="text-[11px] text-[#8FA4BD] font-bold">صلاحية معتمدة لإدارة التراك والمشرف الأكاديمي</p>
                  </div>
                </div>

                {/* Mode Switcher */}
                <div className="grid grid-cols-2 gap-2 my-4 bg-[#07172A] p-1.5 rounded-2xl border border-[#1E3A5F]">
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustMode("BONUS");
                      if (adjustPoints < 0) setAdjustPoints(Math.abs(adjustPoints));
                    }}
                    className={`py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      adjustMode === "BONUS"
                        ? "bg-emerald-600 text-white shadow-md"
                        : "text-[#8FA4BD] hover:text-white"
                    }`}
                  >
                    <span className="text-sm font-black">+</span>
                    <span>إضافة بونص (Bonus)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustMode("MINUS");
                      if (adjustPoints < 0) setAdjustPoints(Math.abs(adjustPoints));
                    }}
                    className={`py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                      adjustMode === "MINUS"
                        ? "bg-rose-600 text-white shadow-md"
                        : "text-[#8FA4BD] hover:text-white"
                    }`}
                  >
                    <span className="text-sm font-black">-</span>
                    <span>خصم درجات (Minus)</span>
                  </button>
                </div>

                <div className="my-3 p-3.5 bg-[#07172A] border border-[#1E3A5F] rounded-2xl text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#8FA4BD]">الطالب المستهدف:</span>
                    <span className="font-bold text-white">{adjustStudent.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8FA4BD]">المجموع الحالي:</span>
                    <span className="font-mono font-bold text-[#48D5F5]">{adjustStudent.totalScore} pts</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8FA4BD]">النتيجة المتوقعة بعد الإجراء:</span>
                    <span className="font-mono font-black text-white">
                      {Math.round(
                        (adjustStudent.totalScore + (adjustMode === "BONUS" ? Math.abs(adjustPoints || 0) : -Math.abs(adjustPoints || 0))) * 10
                      ) / 10}{" "}
                      pts
                    </span>
                  </div>
                </div>

                {adjustError && (
                  <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold">
                    {adjustError}
                  </div>
                )}

                <form onSubmit={handleAdminAdjust} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">
                      {adjustMode === "BONUS" ? "عدد نقاط البونص المراد إضافتها *" : "عدد درجات الخصم المراد تطبيقها *"}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      step="any"
                      required
                      value={adjustPoints}
                      onChange={(e) => setAdjustPoints(Math.abs(parseFloat(e.target.value) || 0))}
                      placeholder={adjustMode === "BONUS" ? "e.g. 5 or 10" : "e.g. 5 or 10"}
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0] font-mono text-center text-base font-black"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">سبب التعديل أو الملاحظة *</label>
                    <input
                      type="text"
                      required
                      value={adjustReason}
                      onChange={(e) => setAdjustReason(e.target.value)}
                      placeholder={
                        adjustMode === "BONUS"
                          ? "مثال: تميز استثنائي في حل التكليف / إجابة مميزة في السيشن"
                          : "مثال: تأخر عن موعد الحضور / مخالفة تعليمات السيشن"
                      }
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#1E3A5F] flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAdjustModal(false);
                        setAdjustStudent(null);
                      }}
                      className="px-4 py-2 rounded-xl text-[#8FA4BD] hover:text-white font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      disabled={submittingAdjust}
                      className={`px-5 py-2.5 rounded-xl font-black text-white shadow-md transition-all cursor-pointer ${
                        adjustMode === "BONUS"
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-rose-600 hover:bg-rose-700"
                      }`}
                    >
                      {submittingAdjust
                        ? "جاري الحفظ..."
                        : adjustMode === "BONUS"
                        ? "تأكيد إضافة البونص"
                        : "تأكيد تطبيق الخصم"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
          {/* Modal: Induct Student to Hall of Fame */}
          {showNominateModal && (
            <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="bg-[#0D1D32] border border-[#E5A93C]/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
                <div className="flex items-center gap-2 mb-2">
                  <span className="p-2 rounded-xl bg-amber-500/20 text-[#E5A93C]">
                    <Crown className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-xl font-black text-[#F5F7FB]">Induct Star to Hall of Fame</h3>
                    <p className="text-[11px] text-[#8FA4BD]">إضافة بطل متميز إلى لوحة الشرف الرسمية</p>
                  </div>
                </div>

                <form onSubmit={handleNominate} className="space-y-4 text-xs mt-4">
                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Student Full Name *</label>
                    <input
                      type="text"
                      required
                      value={nominateStudentName}
                      onChange={(e) => setNominateStudentName(e.target.value)}
                      placeholder="e.g. Youssef Mohamed"
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Track / Domain *</label>
                    <input
                      type="text"
                      disabled={user?.role === "INSTRUCTOR"}
                      value={
                        user?.role === "INSTRUCTOR"
                          ? (user.assignedTrack?.name || "Assigned Track")
                          : nominateTrackName || (tracks.find((t) => t.id === selectedTrackId)?.name || "")
                      }
                      onChange={(e) => setNominateTrackName(e.target.value)}
                      placeholder={tracks.find((t) => t.id === selectedTrackId)?.name || "Web Development"}
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#E5A93C] disabled:opacity-60"
                    />
                    {user?.role === "INSTRUCTOR" && (
                      <span className="text-[10px] text-[#8FA4BD] mt-1 block">
                        * بصفتك مدرب، يتم إضافة بطل لوحة الشرف لتراكك المخصص حصراً.
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Distinction Badge Category *</label>
                    <select
                      value={nominateBadge}
                      onChange={(e) => setNominateBadge(e.target.value)}
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#E5A93C]"
                    >
                      <option value="CHAMPION">🏆 Top Champion (بطولات ومسابقات)</option>
                      <option value="FASTEST">⚡ Fastest Submissions (أسرع تسليمات)</option>
                      <option value="STAR">🌟 Lecture Star (نجم المحاضرات والتفاعل)</option>
                      <option value="DISTINCTION">🎖️ Track Distinction (تميز أكاديمي عام)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Honors Title *</label>
                    <input
                      type="text"
                      required
                      value={nominateTitle}
                      onChange={(e) => setNominateTitle(e.target.value)}
                      placeholder="e.g. 1st Place in Hackathon or Perfect Attendance Record"
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#8FA4BD] mb-1">Citation / Recommendation Note (Optional)</label>
                    <textarea
                      rows={3}
                      value={nominateNote}
                      onChange={(e) => setNominateNote(e.target.value)}
                      placeholder="e.g. Demonstrated exceptional leadership, solved advanced challenges, and helped peers..."
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#E5A93C]"
                    />
                  </div>

                  <div className="pt-4 border-t border-[#1E3A5F] flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setShowNominateModal(false)}
                      className="px-4 py-2 rounded-xl text-[#8FA4BD] hover:text-white font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submittingNominate}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-[#07172A] font-black cursor-pointer shadow-lg disabled:opacity-50"
                    >
                      {submittingNominate ? "Inducting..." : "Confirm Induction"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
