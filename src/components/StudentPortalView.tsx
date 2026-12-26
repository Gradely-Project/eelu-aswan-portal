"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { computeStudentBadges } from "@/lib/badges";
import {
  Calendar,
  FileCheck2,
  Users,
  Award,
  CheckCircle2,
  Clock,
  Sparkles,
  QrCode,
  ExternalLink,
  Star,
  Send,
  AlertCircle,
  Megaphone,
  GraduationCap,
  ArrowRight,
  Lock,
} from "lucide-react";

interface StudentPortalProps {
  user: any;
}

export default function StudentPortalView({ user }: StudentPortalProps) {
  const [sessions, setSessions] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [studentStats, setStudentStats] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  // Quick Self Check-in Code input
  const [checkInCode, setCheckInCode] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkInMsg, setCheckInMsg] = useState<{ text: string; isError: boolean } | null>(null);

  // Task Submission modal/inline
  const [submittingTaskId, setSubmittingTaskId] = useState<string | null>(null);
  const [solutionLink, setSolutionLink] = useState("");
  const [taskSubmitting, setTaskSubmitting] = useState(false);
  const [submissionAlert, setSubmissionAlert] = useState<{ title: string; message: string; type?: "error" | "info" } | null>(null);

  // Session Evaluation modal
  const [evalSession, setEvalSession] = useState<any | null>(null);
  const [selectedInstructor, setSelectedInstructor] = useState<{ name: string; role: string } | null>(null);
  const [clarityRating, setClarityRating] = useState(5);
  const [materialRating, setMaterialRating] = useState(5);
  const [overallRating, setOverallRating] = useState(5);
  const [feedbackText, setFeedbackText] = useState("");
  const [savingEval, setSavingEval] = useState(false);
  const [evalSuccess, setEvalSuccess] = useState<string | null>(null);
  const [existingEvaluations, setExistingEvaluations] = useState<Record<string, any>>({});

  const fetchStudentData = async () => {
    try {
      const [sessRes, annRes] = await Promise.all([
        fetch("/api/sessions").then((r) => r.json()).catch(() => ({ sessions: [] })),
        fetch("/api/announcements").then((r) => r.json()).catch(() => ({ announcements: [] })),
      ]);

      if (sessRes.sessions) setSessions(sessRes.sessions);
      if (annRes.announcements) setAnnouncements(annRes.announcements);

      if (user?.id) {
        fetch(`/api/reports/student/${user.id}`)
          .then((r) => r.json())
          .then((d) => {
            if (d?.stats) setStudentStats(d.stats);
          })
          .catch(() => {});
      }

      // Fetch tasks for each enrolled track
      const enrolledTracks = user?.enrollments || [];
      if (enrolledTracks.length > 0) {
        const taskPromises = enrolledTracks.map((en: any) =>
          fetch(`/api/tasks?trackId=${en.trackId}`).then((r) => r.json()).catch(() => ({ tasks: [] }))
        );
        const taskResults = await Promise.all(taskPromises);
        const allTasks = taskResults.flatMap((res) => res.tasks || []);
        setTasks(allTasks);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchStudentData();
  }, [user]);

  useEffect(() => {
    if (!evalSession) {
      setExistingEvaluations({});
      setSelectedInstructor(null);
      return;
    }
    fetch(`/api/sessions/evaluate?sessionId=${evalSession.id}&studentOnly=true`)
      .then((r) => r.json())
      .then((d) => {
        if (d.evaluations && Array.isArray(d.evaluations)) {
          const map: Record<string, any> = {};
          d.evaluations.forEach((ev: any) => {
            if (ev.instructorName) map[ev.instructorName] = ev;
          });
          setExistingEvaluations(map);
          const instList = evalSession.track?.instructors || [];
          if (instList.length > 0) {
            const firstInst = instList[0];
            const roleTitle =
              firstInst.trackTeamRole === "HEAD"
                ? "Lead Instructor (Head)"
                : firstInst.trackTeamRole === "VICE_HEAD"
                ? "Vice Lead"
                : "Core Instructor";
            setSelectedInstructor({ name: firstInst.name, role: roleTitle });
            if (map[firstInst.name]) {
              setClarityRating(map[firstInst.name].clarityRating || 5);
              setMaterialRating(map[firstInst.name].materialRating || 5);
              setOverallRating(map[firstInst.name].overallRating || 5);
              setFeedbackText(map[firstInst.name].feedbackText || "");
            }
          }
        }
      })
      .catch(() => {});
  }, [evalSession]);

  const handleQuickCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInCode.trim()) return;

    setCheckingIn(true);
    setCheckInMsg(null);

    // Look for active session in student's tracks
    if (sessions.length === 0) {
      setCheckInMsg({ text: "No active lecture found for your enrolled tracks.", isError: true });
      setCheckingIn(false);
      return;
    }

    try {
      const targetSession = sessions[0]; // Nearest or latest session
      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY",
          sessionId: targetSession.id,
          code: checkInCode.trim(),
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setCheckInMsg({ text: data.message || "Attendance recorded successfully!", isError: false });
        setCheckInCode("");
        await fetchStudentData();
      } else {
        setCheckInMsg({ text: data.error || "Invalid or expired check-in code.", isError: true });
      }
    } catch {
      setCheckInMsg({ text: "Connection error. Please try again.", isError: true });
    } finally {
      setCheckingIn(false);
    }
  };

  const handleSubmitTask = async (taskId: string) => {
    if (!solutionLink.trim()) return;
    setTaskSubmitting(true);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taskId,
          solutionLink: solutionLink.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubmittingTaskId(null);
        setSolutionLink("");
        await fetchStudentData();
      } else {
        setSubmissionAlert({
          title: "تنبيه تسليم التكليف",
          message: data.error || "Failed to submit assignment.",
          type: "error",
        });
      }
    } catch {
      setSubmissionAlert({
        title: "خطأ في الاتصال",
        message: "تعذر الاتصال بالخادم، يرجى المحاولة مرة أخرى.",
        type: "error",
      });
    } finally {
      setTaskSubmitting(false);
    }
  };

  const handleSaveEvaluation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalSession) return;

    setSavingEval(true);
    try {
      const res = await fetch("/api/sessions/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: evalSession.id,
          instructorName: selectedInstructor?.name,
          instructorRole: selectedInstructor?.role,
          clarityRating,
          materialRating,
          overallRating,
          feedbackText,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        const instName = selectedInstructor?.name || "";
        setExistingEvaluations((prev) => ({
          ...prev,
          [instName]: {
            clarityRating,
            materialRating,
            overallRating,
            feedbackText,
          },
        }));
        setEvalSuccess(`تم حفظ تقييمك بنجاح للمدرب (${instName}) ✓ يمكنك تقييم باقي المحاضرين أو إغلاق النافذة`);
        setTimeout(() => {
          setEvalSuccess(null);
        }, 3500);
      } else {
        alert(data.error || "Failed to submit evaluation.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSavingEval(false);
    }
  };

  const enrolledTracks = user?.enrollments || [];
  const [onboardingDismissed, setOnboardingDismissed] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("eelu_student_onboarding_dismissed") === "true";
    }
    return false;
  });

  const dismissOnboarding = () => {
    setOnboardingDismissed(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("eelu_student_onboarding_dismissed", "true");
    }
  };

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const attendancePct = studentStats?.attendanceRate ?? 100;
  const ringCircumference = 2 * Math.PI * 30;
  const ringOffset = ringCircumference - (Math.min(100, Math.max(0, attendancePct)) / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Athar-Style Personal Greeting + Date Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-1">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#071526] dark:text-white">
            {greeting}, {user?.name?.split(" ")[0] || user?.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            {enrolledTracks.map((en: any) => (
              <span
                key={en.track.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E9AD35]/15 border border-[#E9AD35]/35 px-3 py-0.5 text-xs font-semibold text-[#9A6B0E] dark:text-[#F5C65C]"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#E9AD35]" />
                {en.track.name}
              </span>
            ))}
          </div>
        </div>
        <span className="text-xs font-medium text-[#5C6B7D] dark:text-[#8FA3B8]">
          {todayLabel}
        </span>
      </div>

      {/* Athar-Style Dismissible 3-Step Onboarding Strip */}
      {!onboardingDismissed && (
        <div className="relative rounded-2xl border border-[#DFDBD2] dark:border-[#1B3554] bg-white dark:bg-[#0B1D32] p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E9AD35]" />
              <h2 className="text-sm sm:text-base font-bold text-[#071526] dark:text-white">
                Welcome to EELU Aswan! Here&apos;s how to get started
              </h2>
            </div>
            <button
              type="button"
              onClick={dismissOnboarding}
              aria-label="Dismiss guide"
              className="text-xs font-semibold text-[#5C6B7D] dark:text-[#8FA3B8] hover:text-[#071526] dark:hover:text-white px-2 py-1 rounded-lg hover:bg-[#F3F5F7] dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Link
              href="/sessions"
              className="group flex items-start gap-3 rounded-xl border border-[#DFDBD2] dark:border-[#183454] bg-[#F7F6F2] dark:bg-[#081627] hover:border-[#E9AD35]/60 p-3.5 transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-[#E9AD35]/15 border border-[#E9AD35]/40 text-[#B88214] dark:text-[#E9AD35] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-[#071526] dark:text-white group-hover:text-[#087BCB] dark:group-hover:text-[#E9AD35] transition-colors">
                  1. Attend &amp; Check-In
                </h3>
                <p className="text-[11.5px] text-[#5C6B7D] dark:text-[#8FA3B8] mt-0.5 leading-snug">
                  Join live sessions, access lecture files, and scan the hall QR code.
                </p>
              </div>
            </Link>

            <Link
              href="/tasks"
              className="group flex items-start gap-3 rounded-xl border border-[#DFDBD2] dark:border-[#183454] bg-[#F7F6F2] dark:bg-[#081627] hover:border-[#2EA8FF]/60 p-3.5 transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-[#2EA8FF]/15 border border-[#2EA8FF]/35 text-[#087BCB] dark:text-[#2EA8FF] flex items-center justify-center shrink-0">
                <FileCheck2 className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-[#071526] dark:text-white group-hover:text-[#087BCB] dark:group-hover:text-[#2EA8FF] transition-colors">
                  2. Practice &amp; Submit
                </h3>
                <p className="text-[11.5px] text-[#5C6B7D] dark:text-[#8FA3B8] mt-0.5 leading-snug">
                  Complete hands-on assignments before deadlines to earn track points.
                </p>
              </div>
            </Link>

            <Link
              href="/certificates"
              className="group flex items-start gap-3 rounded-xl border border-[#DFDBD2] dark:border-[#183454] bg-[#F7F6F2] dark:bg-[#081627] hover:border-emerald-500/60 p-3.5 transition-colors"
            >
              <span className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <GraduationCap className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-[#071526] dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  3. Track to Graduation
                </h3>
                <p className="text-[11.5px] text-[#5C6B7D] dark:text-[#8FA3B8] mt-0.5 leading-snug">
                  Monitor your weighted leaderboard standing and accredited certificates.
                </p>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Athar-Style Progress Goal Ring + Academic Summary Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-[#DFDBD2] dark:border-[#1B3554] bg-white dark:bg-[#0B1D32] p-5 flex items-center justify-between gap-4 shadow-sm">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#B88214] dark:text-[#E9AD35]">
              Academic Progress Goal
            </span>
            <h3 className="text-base sm:text-lg font-bold text-[#071526] dark:text-white mt-1">
              {attendancePct}% Attendance &amp; {studentStats?.submittedTasks ?? 0} Tasks Submitted
            </h3>
            <p className="text-xs text-[#5C6B7D] dark:text-[#8FA3B8] mt-1">
              Every attended lecture and graded task moves you closer to certification.
            </p>
          </div>
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 72 72">
              <circle
                cx="36"
                cy="36"
                r="30"
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-200 dark:text-[#16304D]"
              />
              <circle
                cx="36"
                cy="36"
                r="30"
                fill="none"
                stroke="#E9AD35"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute text-sm font-extrabold text-[#071526] dark:text-white">
              {attendancePct}%
            </span>
          </div>
        </div>

        {/* Compact Academic Profile Card */}
        <div className="lg:col-span-5 rounded-2xl border border-[#DFDBD2] dark:border-[#1B3554] bg-white dark:bg-[#0B1D32] p-5 text-xs shadow-sm flex flex-col justify-center">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[10.5px] uppercase font-bold tracking-wider text-[#B88214] dark:text-[#E9AD35]">
              Academic Profile
            </span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
              Active Enrolled
            </span>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-[#5C6B7D] dark:text-[#8FA3B8]">Faculty:</span>
              <span className="font-semibold text-[#071526] dark:text-white">{user?.college || "IT / CS"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5C6B7D] dark:text-[#8FA3B8]">Academic Year:</span>
              <span className="font-semibold text-[#071526] dark:text-white">{user?.academicYear || "Year 1"}</span>
            </div>
            {user?.studentIdNumber && (
              <div className="flex justify-between">
                <span className="text-[#5C6B7D] dark:text-[#8FA3B8]">University ID:</span>
                <span className="font-mono font-bold text-[#087BCB] dark:text-[#2EA8FF]">{user?.studentIdNumber}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Live Check-in Card (6-digit token) */}
      <div className="bg-[#0D1D32] border border-[#269CF0]/40 rounded-3xl p-6 shadow-lg glow-blue">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#269CF0]/20 text-[#48D5F5] border border-[#269CF0]/30 flex items-center justify-center flex-shrink-0">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#E5A93C] block mb-0.5">
                CLASSROOM LIVE PRESENCE
              </span>
              <h3 className="text-lg font-black text-[#F5F7FB]">
                Lecture Quick Check-In
              </h3>
              <p className="text-xs text-[#8FA4BD]">
                Enter the 6-digit dynamic code projected on the hall screen to confirm your attendance.
              </p>
            </div>
          </div>

          <form onSubmit={handleQuickCheckIn} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={6}
              placeholder="6-digit code..."
              value={checkInCode}
              onChange={(e) => setCheckInCode(e.target.value)}
              className="bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2 text-sm font-mono tracking-widest text-[#48D5F5] placeholder-[#8FA4BD] focus:outline-none focus:border-[#269CF0] w-36 text-center"
            />
            <button
              type="submit"
              disabled={checkingIn || checkInCode.length < 6}
              className="px-5 py-2.5 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] disabled:opacity-50 text-white font-black text-xs shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              {checkingIn ? "Verifying..." : "Check-in"}
            </button>
          </form>
        </div>

        {checkInMsg && (
          <div
            className={`mt-4 p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
              checkInMsg.isError
                ? "bg-rose-500/10 border border-rose-500/30 text-rose-400"
                : "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"
            }`}
          >
            {checkInMsg.isError ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            <span>{checkInMsg.text}</span>
          </div>
        )}
      </div>

      {/* Gamification & Academic Achievement Badges */}
      {(() => {
        const badges = computeStudentBadges(studentStats || {});
        const unlockedCount = badges.filter((b) => b.isUnlocked).length;
        return (
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-8 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#E5A93C] block">
                    ACADEMIC GAMIFICATION & ACHIEVEMENTS
                  </span>
                  <h2 className="text-xl font-black text-[#F5F7FB]">
                    Student Badges & Honors (الأوسمة والإنجازات الأكاديمية)
                  </h2>
                </div>
              </div>
              <div className="text-xs text-[#8FA4BD] font-semibold bg-[#07172A] px-3 py-1.5 rounded-xl border border-[#1E3A5F] w-fit">
                Unlocked: <span className="font-bold text-emerald-400">{unlockedCount}</span> / {badges.length} Badges
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    badge.isUnlocked
                      ? `${badge.bgColor} ${badge.color} shadow-sm shadow-blue-950/20 border-emerald-500/40`
                      : "bg-slate-50 dark:bg-[#07172A] border-slate-300/80 dark:border-[#1E3A5F] text-slate-700 dark:text-[#8FA4BD] shadow-sm"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl drop-shadow-sm">{badge.icon}</span>
                    {badge.isUnlocked ? (
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40">
                        مكتمل ✓
                      </span>
                    ) : (
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-200 dark:bg-[#10243C] text-slate-700 dark:text-[#8FA4BD] border border-slate-300 dark:border-[#1E3A5F]">
                        قيد التقدم
                      </span>
                    )}
                  </div>
                  <h4 className="font-black text-xs text-slate-900 dark:text-white mb-0.5 leading-snug">{badge.nameAr}</h4>
                  <span className="text-[10px] text-slate-500 dark:text-[#8FA4BD] block font-mono mb-2 font-semibold">{badge.name}</span>
                  <p className="text-[11px] text-slate-600 dark:text-[#8FA4BD] line-clamp-2 leading-relaxed font-medium">
                    {badge.description}
                  </p>
                  {badge.progressText && (
                    <div className="mt-3 pt-2 border-t border-slate-200 dark:border-[#1E3A5F]/40 text-[10px] font-black text-[#1D6FB8] dark:text-[#48D5F5] flex items-center justify-between">
                      <span>الإحصائية:</span>
                      <span>{badge.progressText}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* Main Content Grid: Lectures & Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Track Announcements & Live Broadcasts (Replaces Lectures per user request) */}
        <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#269CF0]" />
                <h3 className="text-lg font-black text-[#F5F7FB]">Track Broadcasts & Announcements</h3>
              </div>
              <Link
                href="/announcements"
                className="text-xs font-bold text-[#48D5F5] hover:underline flex items-center gap-1"
              >
                All Notices <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 bg-[#07172A] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : announcements.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#8FA4BD]">
                <Megaphone className="w-8 h-8 text-[#8FA4BD] mx-auto mb-2 opacity-50" />
                <p>No new broadcasts or announcements for your tracks yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {announcements.slice(0, 4).map((ann: any) => (
                  <div
                    key={ann.id}
                    className="bg-[#07172A] border border-[#1E3A5F] rounded-2xl p-4 hover:border-[#269CF0] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[9px] font-black uppercase text-[#E5A93C] bg-[#E5A93C]/10 px-2 py-0.5 rounded-md border border-[#E5A93C]/20 flex-shrink-0">
                          {ann.category || "BROADCAST"}
                        </span>
                        <h4 className="font-bold text-sm text-[#F5F7FB] truncate">{ann.title}</h4>
                      </div>
                      <span className="text-[10px] font-mono text-[#8FA4BD] bg-[#10243C] px-2 py-0.5 rounded border border-[#1E3A5F] flex-shrink-0">
                        {new Date(ann.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-xs text-[#CBD5E1] font-medium leading-relaxed mb-2 line-clamp-2">
                      {ann.content}
                    </p>

                    <div className="pt-2 border-t border-[#1E3A5F]/60 flex items-center justify-between text-[10px] text-[#8FA4BD]">
                      <span className="text-[#48D5F5] font-semibold">
                        Posted by {ann.authorName}
                      </span>
                      <span>EELU ASWAN</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Assignments to Submit */}
        <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 shadow-md flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5 text-emerald-400" />
                <h3 className="text-lg font-black text-[#F5F7FB]">Assignments & Tasks</h3>
              </div>
              <Link
                href="/tasks"
                className="text-xs font-bold text-[#48D5F5] hover:underline flex items-center gap-1"
              >
                All Tasks <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div key={i} className="h-20 bg-[#07172A] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : tasks.length === 0 ? (
              <p className="text-xs text-[#8FA4BD] text-center py-8">No assignments posted for your tracks.</p>
            ) : (
              <div className="space-y-3">
                {tasks.slice(0, 4).map((task) => {
                  const mySub = task.mySubmission;
                  const isSubmitted = !!mySub;
                  const isGraded = mySub?.score !== null && mySub?.score !== undefined;
                  const isLocked =
                    task.isSubmissionLocked ??
                    (!task.hasException && (task.isClosed || new Date(task.deadline).getTime() < Date.now()));

                  return (
                    <div
                      key={task.id}
                      className="bg-[#07172A] border border-[#1E3A5F] rounded-2xl p-4 hover:border-emerald-500/50 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <h4 className="font-bold text-sm text-[#F5F7FB]">{task.title}</h4>
                          <span className="text-[10px] text-[#8FA4BD] block">
                            Max score: {task.maxScore} pts • Deadline: {new Date(task.deadline).toLocaleDateString()}
                          </span>
                        </div>

                        {isGraded ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Grade: {mySub.score}/{task.maxScore}
                          </span>
                        ) : isSubmitted ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#269CF0]/20 text-[#48D5F5] border border-[#269CF0]/30">
                            Under Review
                          </span>
                        ) : isLocked ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                            <Lock className="w-2.5 h-2.5" />
                            Locked
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#E5A93C]/20 text-[#E5A93C] border border-[#E5A93C]/30">
                            Due Soon
                          </span>
                        )}
                      </div>

                      {/* Locked State vs Active Submission */}
                      {isLocked ? (
                        <div className="flex items-center justify-between pt-2.5 border-t border-[#1E3A5F]/60 text-xs">
                          <span className="text-[11px] font-bold text-rose-400/90 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5 text-rose-400" />
                            Submission Closed (انتهت المهلة)
                          </span>
                          <span className="text-[10px] text-[#8FA4BD] font-medium">
                            تواصل مع مدرب التراك في حال وجود عذر
                          </span>
                        </div>
                      ) : submittingTaskId === task.id ? (
                        <div className="mt-3 pt-3 border-t border-[#1E3A5F] space-y-2">
                          <input
                            type="url"
                            required
                            placeholder="Paste your Google Drive solution link..."
                            value={solutionLink}
                            onChange={(e) => setSolutionLink(e.target.value)}
                            className="w-full bg-[#0D1D32] border border-[#1E3A5F] rounded-xl px-3 py-1.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-emerald-400"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setSubmittingTaskId(null)}
                              className="px-3 py-1 rounded-lg text-[11px] text-[#8FA4BD] hover:text-white"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSubmitTask(task.id)}
                              disabled={taskSubmitting || !solutionLink}
                              className="px-4 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm"
                            >
                              {taskSubmitting ? "Submitting..." : "Submit Solution"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex justify-end pt-2 border-t border-[#1E3A5F]/60">
                          <button
                            onClick={() => {
                              setSubmittingTaskId(task.id);
                              setSolutionLink(mySub?.solutionLink || "");
                            }}
                            className="text-[11px] font-bold text-[#48D5F5] hover:text-white flex items-center gap-1"
                          >
                            <Send className="w-3 h-3" />
                            {isSubmitted ? "Update Submission Link" : "Submit Google Drive Solution"}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>



      {/* Evaluation Modal */}
      {evalSession && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-black text-[#F5F7FB] mb-1 flex items-center gap-2">
              <Star className="w-5 h-5 text-[#E5A93C] fill-current" />
              Rate Lecture & Specific Instructor
            </h3>
            <span className="text-xs font-bold text-[#48D5F5] block mb-4">
              {evalSession.title} ({evalSession.track?.name})
            </span>

            {evalSuccess ? (
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold text-center">
                {evalSuccess}
              </div>
            ) : (
              <form onSubmit={handleSaveEvaluation} className="space-y-4 text-xs">
                {/* Specific Instructor Selection */}
                <div>
                  <label className="block font-bold text-[#8FA4BD] mb-1">
                    Select Instructor / Team Member to Rate *
                  </label>
                  {evalSession.track?.instructors && evalSession.track.instructors.length > 0 ? (
                    <div className="space-y-1.5">
                      {evalSession.track.instructors.map((inst: any) => {
                        const isChosen = selectedInstructor?.name === inst.name;
                        const roleTitle = inst.trackTeamRole === "HEAD"
                          ? "Lead Instructor (Head)"
                          : inst.trackTeamRole === "VICE_HEAD"
                          ? "Vice Lead"
                          : "Core Instructor";
                        const prevEval = existingEvaluations[inst.name];
                        return (
                          <div
                            key={inst.id}
                            onClick={() => {
                              setSelectedInstructor({ name: inst.name, role: roleTitle });
                              if (prevEval) {
                                setClarityRating(prevEval.clarityRating || 5);
                                setMaterialRating(prevEval.materialRating || 5);
                                setOverallRating(prevEval.overallRating || 5);
                                setFeedbackText(prevEval.feedbackText || "");
                              } else {
                                setClarityRating(5);
                                setMaterialRating(5);
                                setOverallRating(5);
                                setFeedbackText("");
                              }
                            }}
                            className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                              isChosen
                                ? "bg-[#10243C] border-[#E5A93C] text-white"
                                : "bg-[#07172A] border-[#1E3A5F] text-[#8FA4BD] hover:border-slate-500"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className={`w-2 h-2 rounded-full ${isChosen ? "bg-[#E5A93C]" : "bg-slate-600"}`} />
                              <span className="font-bold text-xs text-white">{inst.name}</span>
                              {prevEval && (
                                <span className="text-[10px] font-black text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                                  تم التقييم ✓ ({prevEval.overallRating}★)
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] font-black text-[#E5A93C] uppercase">
                              {roleTitle}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={selectedInstructor?.name || "Assigned Track Lead & Instruction Team"}
                      disabled
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white"
                    />
                  )}
                </div>

                {/* Clarity */}
                <div>
                  <label className="block font-bold text-[#8FA4BD] mb-1">
                    Explanation Quality & Clarity (1 to 5 Stars)
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setClarityRating(star)}
                        className={`p-2 rounded-xl border text-sm font-bold transition-all ${
                          clarityRating >= star
                            ? "bg-[#E5A93C] text-[#07172A] border-[#E5A93C]"
                            : "bg-[#07172A] text-[#8FA4BD] border-[#1E3A5F]"
                        }`}
                      >
                        ★ {star}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Materials */}
                <div>
                  <label className="block font-bold text-[#8FA4BD] mb-1">
                    Lecture Materials & Resources (1 to 5 Stars)
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setMaterialRating(star)}
                        className={`p-2 rounded-xl border text-sm font-bold transition-all ${
                          materialRating >= star
                            ? "bg-[#269CF0] text-white border-[#269CF0]"
                            : "bg-[#07172A] text-[#8FA4BD] border-[#1E3A5F]"
                        }`}
                      >
                        ★ {star}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Overall */}
                <div>
                  <label className="block font-bold text-[#8FA4BD] mb-1">Overall Lecture Experience</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setOverallRating(star)}
                        className={`p-2 rounded-xl border text-sm font-bold transition-all ${
                          overallRating >= star
                            ? "bg-emerald-500 text-white border-emerald-500"
                            : "bg-[#07172A] text-[#8FA4BD] border-[#1E3A5F]"
                        }`}
                      >
                        ★ {star}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Feedback */}
                <div>
                  <label className="block font-bold text-[#8FA4BD] mb-1">
                    Constructive Feedback & Notes (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Any suggestions or questions for the instructor team..."
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-4 py-2.5 text-xs text-[#F5F7FB] focus:outline-none focus:border-[#269CF0] resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-[#1E3A5F] flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEvalSession(null)}
                    className="px-4 py-2 rounded-xl text-xs text-[#8FA4BD] hover:text-white"
                  >
                    Done / Close (إغلاق)
                  </button>
                  <button
                    type="submit"
                    disabled={savingEval}
                    className="px-6 py-2.5 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white font-black text-xs shadow-md transition-all cursor-pointer"
                  >
                    {savingEval ? "Saving..." : "Save Rating (حفظ التقييم)"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* In-App Styled Alert Modal for Task Submissions */}
      {submissionAlert && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-rose-500/40 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl text-center animate-in fade-in zoom-in-95 duration-200">
            <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4 mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-black text-[#F5F7FB] mb-2">
              {submissionAlert.title}
            </h3>
            <p className="text-xs text-[#8FA4BD] leading-relaxed mb-6 font-medium">
              {submissionAlert.message}
            </p>
            <button
              onClick={() => setSubmissionAlert(null)}
              className="w-full py-2.5 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white font-black text-xs shadow-md transition-all cursor-pointer"
            >
              حسناً / إغلاق
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
