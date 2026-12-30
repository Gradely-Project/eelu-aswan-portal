"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopNav from "@/components/TopNav";
import AdminShell from "@/components/AdminShell";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";
import TrackSelector from "@/components/TrackSelector";
import {
  fetchMeCached,
  fetchTracksSummaryCached,
  getCachedUserSync,
} from "@/lib/clientCache";
import {
  GraduationCap,
  Search,
  ArrowLeft,
  CheckCircle2,
  Clock,
  PauseCircle,
  XCircle,
  MoreHorizontal,
  KeyRound,
  Trash2,
  ExternalLink,
  Calendar,
  FileCheck2,
  AlertCircle,
  RefreshCw,
  X,
  Mail,
  Phone,
  Shield,
  ChevronDown,
} from "lucide-react";

export interface StudentDirectoryItem {
  id: string;
  name: string;
  email: string;
  universityEmail?: string | null;
  universityId?: string | null;
  phone: string | null;
  college: string | null;
  academicYear: string | null;
  status: string;
  lastLoginAt?: string | null;
  createdAt: string;
  enrollments: Array<{ track: { id: string; name: string } }>;
}

interface StudentStats {
  totalCount: number;
  pendingCount: number;
  approvedCount: number;
  suspendedCount: number;
  rejectedCount: number;
}

interface ConfirmActionState {
  student: StudentDirectoryItem;
  kind: "APPROVE" | "REJECT" | "SUSPEND" | "REACTIVATE";
}

const PAGE_BATCH_SIZE = 100;

function getInitials(name?: string | null): string {
  const clean = (name || "").trim();
  if (!clean) return "ST";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function StudentManagementView({
  initialStatus = "ALL",
  initialTrackId,
  backHref = "/dashboard",
}: {
  initialStatus?: string;
  initialTrackId?: string;
  backHref?: string;
}) {
  const router = useRouter();
  const [user, setUser] = useState<any>(() => getCachedUserSync());
  const [authChecked, setAuthChecked] = useState(false);

  const [tracks, setTracks] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(() => {
    if (initialTrackId) return initialTrackId;
    if (typeof window !== "undefined") {
      try {
        const saved = sessionStorage.getItem("eelu_staff_track_filter");
        if (saved) return saved;
      } catch {}
    }
    return "ALL";
  });

  const [statusFilter, setStatusFilter] = useState<string>(() => {
    const up = (initialStatus || "ALL").toUpperCase();
    return ["ALL", "PENDING", "APPROVED", "SUSPENDED", "REJECTED"].includes(up)
      ? up
      : "ALL";
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [students, setStudents] = useState<StudentDirectoryItem[]>([]);
  const [stats, setStats] = useState<StudentStats>({
    totalCount: 0,
    pendingCount: 0,
    approvedCount: 0,
    suspendedCount: 0,
    rejectedCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [feedback, setFeedback] = useState<{ text: string; isError?: boolean } | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Open row overflow menu ID & expanded "+N tracks" popover ID
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [expandedTracksId, setExpandedTracksId] = useState<string | null>(null);

  // Explicit Confirmation Dialog for status mutations (Approve / Reject / Suspend / Reactivate)
  const [confirmState, setConfirmState] = useState<ConfirmActionState | null>(null);

  // Pending Application Review Drawer (Screen 07b — opens with NO decision pre-selected)
  const [reviewStudent, setReviewStudent] = useState<StudentDirectoryItem | null>(null);
  const [reviewDecision, setReviewDecision] = useState<"APPROVE" | "REJECT" | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Details & Activity Drawer ("View")
  const [drawerStudent, setDrawerStudent] = useState<StudentDirectoryItem | null>(null);
  const [auditData, setAuditData] = useState<any | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  // Admin Password Reset Modal
  const [passwordModalStudent, setPasswordModalStudent] = useState<StudentDirectoryItem | null>(null);
  const [newPasswordVal, setNewPasswordVal] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Permanent Delete Modal
  const [deleteStudentTarget, setDeleteStudentTarget] = useState<StudentDirectoryItem | null>(null);
  const [deletingStudent, setDeletingStudent] = useState(false);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Close menus on outside click or Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenuId(null);
        setExpandedTracksId(null);
        if (reviewStudent && !submittingReview) setReviewStudent(null);
        else if (confirmState && !actionBusyId) setConfirmState(null);
        else if (passwordModalStudent && !savingPassword) setPasswordModalStudent(null);
        else if (deleteStudentTarget && !deletingStudent) setDeleteStudentTarget(null);
        else if (drawerStudent) setDrawerStudent(null);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-row-menu]")) {
        setOpenMenuId(null);
      }
      if (!target?.closest("[data-tracks-popover]")) {
        setExpandedTracksId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, [reviewStudent, submittingReview, confirmState, actionBusyId, passwordModalStudent, savingPassword, deleteStudentTarget, deletingStudent, drawerStudent]);

  // Verify auth & load track list using shared deduplicated cache
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [meRes, tracksList] = await Promise.all([
          fetchMeCached(),
          fetchTracksSummaryCached(),
        ]);
        if (meRes.status === 401) {
          window.location.href = "/login";
          return;
        }
        const me = meRes.user;
        if (!me || me.role === "STUDENT") {
          router.replace("/dashboard");
          return;
        }
        if (cancelled) return;
        setUser(me);
        setTracks(tracksList);
        if (me.role === "INSTRUCTOR" && me.assignedTrackId) {
          setSelectedTrackId(me.assignedTrackId);
        }
        setAuthChecked(true);
      } catch {
        if (!cancelled) {
          setLoadError("Unable to verify session. Please retry.");
          setAuthChecked(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  const effectiveTrackId =
    user?.role === "INSTRUCTOR"
      ? user?.assignedTrackId || "NONE"
      : selectedTrackId;

  const handleTrackChange = (nextTrackId: string) => {
    if (user?.role === "INSTRUCTOR") return;
    setSelectedTrackId(nextTrackId);
    try {
      sessionStorage.setItem("eelu_staff_track_filter", nextTrackId);
    } catch {}
  };

  const loadStudentsBatch = useCallback(
    async (targetPage: number, append: boolean) => {
      if (!authChecked || !user) return;
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setLoadError(null);
      }

      try {
        const params = new URLSearchParams({
          status: statusFilter,
          trackId: effectiveTrackId,
          page: String(targetPage),
          limit: String(PAGE_BATCH_SIZE),
        });
        const res = await fetch(`/api/admin/pending-students?${params.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          throw new Error(errJson.error || "Failed to load student records.");
        }
        const data = await res.json();
        const incoming: StudentDirectoryItem[] = data.students || [];
        const nextStats: StudentStats = data.stats || {
          totalCount: incoming.length,
          pendingCount: 0,
          approvedCount: 0,
          suspendedCount: 0,
          rejectedCount: 0,
        };

        setStats(nextStats);
        setPage(targetPage);

        setStudents((prev) => {
          if (!append) return incoming;
          const seen = new Set(prev.map((s) => s.id));
          const merged = [...prev];
          for (const item of incoming) {
            if (!seen.has(item.id)) {
              seen.add(item.id);
              merged.push(item);
            }
          }
          return merged;
        });

        const expectedForStatus =
          statusFilter === "PENDING"
            ? nextStats.pendingCount
            : statusFilter === "APPROVED"
            ? nextStats.approvedCount
            : statusFilter === "SUSPENDED"
            ? nextStats.suspendedCount
            : statusFilter === "REJECTED"
            ? nextStats.rejectedCount
            : nextStats.totalCount;

        const loadedSoFar = (targetPage - 1) * PAGE_BATCH_SIZE + incoming.length;
        setHasMore(incoming.length === PAGE_BATCH_SIZE && loadedSoFar < expectedForStatus);
        setLoadError(null);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        setLoadError(err?.message || "Network error while loading students.");
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [authChecked, user, statusFilter, effectiveTrackId]
  );

  useEffect(() => {
    if (!authChecked || !user) return;
    loadStudentsBatch(1, false);
  }, [authChecked, user, statusFilter, effectiveTrackId, loadStudentsBatch]);

  // Continuous scrolling observer (no page numbers or Load More buttons needed)
  useEffect(() => {
    if (!hasMore || loading || loadingMore || loadError) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasMore && !loading && !loadingMore) {
          loadStudentsBatch(page + 1, true);
        }
      },
      { rootMargin: "320px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, loadError, page, loadStudentsBatch]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const hitName = s.name?.toLowerCase().includes(q);
      const hitEmail = s.email?.toLowerCase().includes(q);
      const hitUniEmail = s.universityEmail?.toLowerCase().includes(q);
      const hitUniId = s.universityId?.toLowerCase().includes(q);
      const hitCollege = s.college?.toLowerCase().includes(q);
      const hitYear = s.academicYear?.toLowerCase().includes(q);
      const hitTrack = s.enrollments?.some((en) =>
        en.track?.name?.toLowerCase().includes(q)
      );
      return (
        hitName ||
        hitEmail ||
        hitUniEmail ||
        hitUniId ||
        hitCollege ||
        hitYear ||
        hitTrack
      );
    });
  }, [students, searchTerm]);

  const openDetailsDrawer = async (student: StudentDirectoryItem) => {
    setDrawerStudent(student);
    setAuditData(null);
    setAuditError(null);
    setAuditLoading(true);
    try {
      const trackParam =
        effectiveTrackId && effectiveTrackId !== "ALL"
          ? `?trackId=${encodeURIComponent(effectiveTrackId)}`
          : "";
      const res = await fetch(`/api/reports/student/${student.id}${trackParam}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        setAuditError(data.error || "Unable to load activity timeline.");
      } else {
        setAuditData(data);
      }
    } catch {
      setAuditError("Network error while loading activity timeline.");
    } finally {
      setAuditLoading(false);
    }
  };

  const handleCommitReviewDecision = async () => {
    if (!reviewStudent || !reviewDecision || submittingReview) return;
    setSubmittingReview(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/approve-student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: reviewStudent.id,
          action: reviewDecision,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          text: data.error || "Unable to submit admission decision.",
          isError: true,
        });
      } else {
        setFeedback({
          text: data.message || `Updated admission decision for ${reviewStudent.name}.`,
        });
        setReviewStudent(null);
        setReviewDecision(null);
        await loadStudentsBatch(1, false);
      }
    } catch {
      setFeedback({ text: "Network error while saving decision.", isError: true });
    } finally {
      setSubmittingReview(false);
    }
  };

  const executeConfirmedStatusAction = async () => {
    if (!confirmState || actionBusyId) return;
    const { student, kind } = confirmState;
    setActionBusyId(student.id);
    setFeedback(null);

    try {
      const isApprovalEndpoint = kind === "APPROVE" || kind === "REJECT";
      const endpoint = isApprovalEndpoint
        ? "/api/admin/approve-student"
        : "/api/admin/suspend-student";

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, action: kind }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          text: data.error || "Action could not be completed.",
          isError: true,
        });
      } else {
        setFeedback({
          text: data.message || `Updated status for ${student.name}.`,
          isError: false,
        });
        setConfirmState(null);
        await loadStudentsBatch(1, false);
      }
    } catch {
      setFeedback({
        text: "Network error while communicating with server.",
        isError: true,
      });
    } finally {
      setActionBusyId(null);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalStudent || !newPasswordVal.trim() || savingPassword) return;
    setSavingPassword(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: passwordModalStudent.id,
          newPassword: newPasswordVal.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          text: data.message || `Password updated for ${passwordModalStudent.name}.`,
        });
        setPasswordModalStudent(null);
        setNewPasswordVal("");
      } else {
        setFeedback({
          text: data.error || "Failed to reset password.",
          isError: true,
        });
      }
    } catch {
      setFeedback({ text: "Network error.", isError: true });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteStudent = async () => {
    if (!deleteStudentTarget || deletingStudent) return;
    setDeletingStudent(true);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/admin/pending-students?studentId=${encodeURIComponent(deleteStudentTarget.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          text: data.message || `Account for "${deleteStudentTarget.name}" permanently deleted.`,
        });
        setDeleteStudentTarget(null);
        await loadStudentsBatch(1, false);
      } else {
        setFeedback({
          text: data.error || "Failed to delete student.",
          isError: true,
        });
      }
    } catch {
      setFeedback({ text: "Network error.", isError: true });
    } finally {
      setDeletingStudent(false);
    }
  };

  const isAdmin = user?.role === "ADMIN";
  const isExec =
    user?.role === "ADMIN" ||
    user?.role === "CHAIR_PERSON" ||
    user?.role === "VICE_CHAIR";
  const isInstructor = user?.role === "INSTRUCTOR";

  const portalEyebrow = isAdmin
    ? "ADMIN PORTAL"
    : isExec
    ? "EXECUTIVE PORTAL"
    : "INSTRUCTOR PORTAL";

  const selectedTrackName = useMemo(() => {
    if (!effectiveTrackId || effectiveTrackId === "ALL") return null;
    return (
      tracks.find((t) => t.id === effectiveTrackId)?.name ||
      user?.assignedTrack?.name ||
      null
    );
  }, [effectiveTrackId, tracks, user]);

  const filterTabs = useMemo(() => {
    const base = [
      { id: "ALL", label: "All", count: stats.totalCount },
      { id: "PENDING", label: "Pending", count: stats.pendingCount },
      { id: "APPROVED", label: "Approved", count: stats.approvedCount },
      { id: "SUSPENDED", label: "Suspended", count: stats.suspendedCount },
    ];
    if (stats.rejectedCount > 0 || statusFilter === "REJECTED") {
      base.push({ id: "REJECTED", label: "Rejected", count: stats.rejectedCount });
    }
    return base;
  }, [stats, statusFilter]);

  const renderStatusIndicator = (status: string) => {
    if (status === "APPROVED") {
      return (
        <span className="inline-flex items-center gap-2 text-[14px] font-medium text-emerald-600 dark:text-[#34D399]">
          <CheckCircle2 className="w-[18px] h-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="text-[var(--sp-ink)]">Approved</span>
        </span>
      );
    }
    if (status === "SUSPENDED") {
      return (
        <span className="inline-flex items-center gap-2 text-[14px] font-medium text-amber-600 dark:text-[#FFBE38]">
          <PauseCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="text-[var(--sp-ink)]">Suspended</span>
        </span>
      );
    }
    if (status === "PENDING") {
      return (
        <span className="inline-flex items-center gap-2 text-[14px] font-medium text-amber-600 dark:text-[#FBBF24]">
          <Clock className="w-[18px] h-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="text-[var(--sp-ink)]">Pending</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-2 text-[14px] font-medium text-rose-600 dark:text-[#FB7185]">
        <XCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="text-[var(--sp-ink)]">Rejected</span>
      </span>
    );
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
        selectedTrackId={effectiveTrackId}
        onTrackChange={isExec ? handleTrackChange : undefined}
      />

      <main className="flex-1 w-full min-w-0">
        {/* Compact Shared Aswan Panorama Banner */}
        <section
          className="att-banner w-full border-b no-print"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-7 min-h-[148px] sm:min-h-[172px] flex flex-col justify-center">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] sm:text-[12.5px] font-bold uppercase tracking-[2px]">
              <GraduationCap className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>{portalEyebrow}</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.3vw,2.75rem)] font-extrabold leading-[1.08] tracking-[-0.028em]">
              Student{" "}
              <span
                className="att-banner-accent"
                style={{ color: "#FFBE38" }}
              >
                {isInstructor ? "management" : "admissions"}
              </span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container pt-6 pb-16">
          <AdminShell active="admissions" userRole={user?.role}>
          <div className="space-y-5">
          {/* Top Heading Row + Back to Overview */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em] text-[var(--sp-ink)]">
                {isInstructor ? "Track roster & enrollment" : "Applications & students"}
              </h2>
              {selectedTrackName && (
                <div className="mt-1 flex items-center gap-2 text-[13px] text-[var(--sp-muted)]">
                  <span>Scoped to:</span>
                  <span className="font-semibold text-[var(--sp-ink)]">
                    {selectedTrackName}
                  </span>
                  {isExec && effectiveTrackId !== "ALL" && (
                    <button
                      type="button"
                      onClick={() => handleTrackChange("ALL")}
                      className="text-xs font-semibold text-[var(--sp-gold)] hover:underline cursor-pointer"
                    >
                      Show all tracks
                    </button>
                  )}
                </div>
              )}
            </div>

            <Link
              href={backHref}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-[10px] border text-[13.5px] font-medium transition-colors hover:border-[#FFBE38]"
              style={{
                borderColor: "var(--sp-line)",
                backgroundColor: "var(--sp-panel)",
                color: "var(--sp-ink)",
              }}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back to overview</span>
            </Link>
          </div>

          {/* Mobile Track Selector (< 768px for Exec roles — Screen 16) */}
          {isExec && tracks.length > 0 && (
            <div className="md:hidden">
              <TrackSelector
                tracks={tracks}
                selectedTrackId={effectiveTrackId}
                onTrackChange={handleTrackChange}
                allowAll
                allLabel="All tracks"
                compactMobileTrigger
              />
            </div>
          )}

          {/* Feedback Alert */}
          {feedback && (
            <div
              role="status"
              className={`rounded-[12px] border px-4 py-3 text-[13.5px] font-medium flex items-center justify-between gap-3 ${
                feedback.isError
                  ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300"
                  : "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {feedback.isError ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss notification"
                className="p-1 rounded hover:bg-black/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Status Filter Tabs + Search Input Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filter students by account status"
              className="flex items-center flex-wrap gap-y-1 overflow-x-auto"
            >
              {filterTabs.map((tab, idx) => {
                const isActive = statusFilter === tab.id;
                return (
                  <div key={tab.id} className="flex items-center">
                    {idx > 0 && (
                      <span
                        className="mx-3 sm:mx-4 h-4 w-px shrink-0"
                        style={{ backgroundColor: "var(--sp-line)" }}
                        aria-hidden="true"
                      />
                    )}
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`relative min-h-[44px] px-1 py-2 text-[14.5px] sm:text-[15px] whitespace-nowrap transition-colors cursor-pointer ${
                        isActive
                          ? "font-bold text-[#946000] dark:text-[#FFBE38]"
                          : "font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                      }`}
                    >
                      <span>
                        {tab.label}{" "}
                        <span className={isActive ? "font-extrabold" : "font-semibold"}>
                          {tab.count}
                        </span>
                      </span>
                      {isActive && (
                        <span
                          className="absolute left-0 right-0 bottom-0 h-[3px] rounded-full bg-[#FFBE38]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="relative w-full lg:w-[340px] shrink-0">
              <Search
                className="w-[17px] h-[17px] text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.9}
              />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search students"
                aria-label="Search students by name, faculty, track, or authorized email"
                className="w-full min-h-[44px] rounded-[11px] border pl-10 pr-4 py-2 text-[14px] focus:outline-none focus:border-[#FFBE38] transition-colors"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              />
            </div>
          </div>

          {/* Error State with Retry */}
          {loadError && (
            <div
              className="rounded-[14px] border p-5 flex flex-wrap items-center justify-between gap-4"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
              }}
            >
              <div className="flex items-center gap-3 text-rose-500">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span className="text-[14px] font-medium text-[var(--sp-ink)]">
                  {loadError}
                </span>
              </div>
              <button
                type="button"
                onClick={() => loadStudentsBatch(1, false)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] border text-[13.5px] font-semibold hover:border-[#FFBE38] cursor-pointer"
                style={{ borderColor: "var(--sp-line)", color: "var(--sp-ink)" }}
              >
                <RefreshCw className="w-4 h-4" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Desktop Full-Width Student Table */}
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
                  className="border-b text-[13.5px] font-semibold"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  <th className="py-3.5 pl-6 pr-4 rounded-tl-[14px]">Student</th>
                  <th className="py-3.5 px-4">Faculty &amp; year</th>
                  <th className="py-3.5 px-4">Tracks</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 pl-4 pr-6 text-right rounded-tr-[14px]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-14 text-center text-[14.5px] text-[var(--sp-muted)]"
                    >
                      Loading student records...
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-14 text-center text-[14.5px] text-[var(--sp-muted)]"
                    >
                      No student records match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st, rowIdx) => {
                    const firstTrack = st.enrollments?.[0]?.track?.name || null;
                    const extraTracks = Math.max(0, (st.enrollments?.length || 0) - 1);
                    const facultyYear = [st.college, st.academicYear]
                      .filter(Boolean)
                      .join(" · ");
                    const isMenuOpen = openMenuId === st.id;
                    const isTracksOpen = expandedTracksId === st.id;
                    const isLastRow = rowIdx === filteredStudents.length - 1;

                    return (
                      <tr
                        key={st.id}
                        className={`transition-colors hover:bg-white/[0.025] ${
                          !isLastRow ? "border-b" : ""
                        }`}
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        {/* Student Initials + Name (Private email/phone kept out of summary row) */}
                        <td className="py-3.5 pl-6 pr-4">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span
                              className="w-[38px] h-[38px] rounded-full border flex items-center justify-center text-[13px] font-bold shrink-0 select-none"
                              style={{
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "var(--sp-line)",
                                color: "var(--sp-ink)",
                              }}
                              aria-hidden="true"
                            >
                              {getInitials(st.name)}
                            </span>
                            <span
                              dir="auto"
                              className="text-[15px] font-semibold text-[var(--sp-ink)] leading-snug break-words"
                            >
                              {st.name}
                            </span>
                          </div>
                        </td>

                        {/* Faculty & Year */}
                        <td className="py-3.5 px-4 text-[14.5px] text-[var(--sp-muted)]">
                          <span dir="auto" className="text-[var(--sp-ink)] opacity-90">
                            {facultyYear || "—"}
                          </span>
                        </td>

                        {/* Enrolled Tracks with Accessible +N Disclosure */}
                        <td className="py-3.5 px-4">
                          {firstTrack ? (
                            <div className="relative inline-flex items-center gap-2" data-tracks-popover>
                              <TrackBadgeIcon name={firstTrack} />
                              <span className="text-[14.5px] font-medium text-[var(--sp-ink)]">
                                {firstTrack}
                              </span>
                              {extraTracks > 0 && (
                                <button
                                  type="button"
                                  aria-expanded={isTracksOpen}
                                  aria-label={`Show all ${st.enrollments.length} enrolled tracks for ${st.name}`}
                                  onClick={() =>
                                    setExpandedTracksId(isTracksOpen ? null : st.id)
                                  }
                                  className="px-2 py-0.5 rounded-md border text-[12.5px] font-semibold hover:border-[#FFBE38] transition-colors cursor-pointer"
                                  style={{
                                    backgroundColor: "var(--sp-chip)",
                                    borderColor: "var(--sp-line)",
                                    color: "var(--sp-ink)",
                                  }}
                                >
                                  +{extraTracks}
                                </button>
                              )}

                              {isTracksOpen && extraTracks > 0 && (
                                <div
                                  role="region"
                                  aria-label={`Enrolled tracks for ${st.name}`}
                                  className="absolute left-0 top-full mt-2 z-30 min-w-[220px] rounded-[12px] border p-3 shadow-xl space-y-2"
                                  style={{
                                    backgroundColor: "var(--sp-panel)",
                                    borderColor: "var(--sp-line)",
                                  }}
                                >
                                  <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--sp-muted)]">
                                    Enrolled tracks ({st.enrollments.length})
                                  </p>
                                  {st.enrollments.map((en) => (
                                    <div
                                      key={en.track.id}
                                      className="flex items-center gap-2 text-[13.5px] font-medium text-[var(--sp-ink)]"
                                    >
                                      <TrackBadgeIcon name={en.track.name} size="sm" />
                                      <span>{en.track.name}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[14px] text-[var(--sp-muted)]">
                              No track assigned
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          {renderStatusIndicator(st.status)}
                        </td>

                        {/* Actions: Review (Pending + Admin) or View Drawer + Authorized Admin Overflow Menu */}
                        <td className="py-3.5 pl-4 pr-6 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {isAdmin && st.status === "PENDING" ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setReviewStudent(st);
                                  setReviewDecision(null);
                                }}
                                className="min-h-[38px] px-4 rounded-[9px] border border-[#FFBE38]/45 bg-[#FFBE38]/12 text-[#946000] dark:text-[#FFBE38] text-[13.5px] font-semibold hover:bg-[#FFBE38]/20 transition-colors cursor-pointer"
                              >
                                Review
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openDetailsDrawer(st)}
                                className="min-h-[38px] px-4 rounded-[9px] border text-[13.5px] font-medium hover:border-[#FFBE38] transition-colors cursor-pointer"
                                style={{
                                  backgroundColor: "transparent",
                                  borderColor: "var(--sp-line)",
                                  color: "var(--sp-ink)",
                                }}
                              >
                                View
                              </button>
                            )}

                            {isAdmin && (
                              <div className="relative" data-row-menu>
                                <button
                                  type="button"
                                  aria-haspopup="menu"
                                  aria-expanded={isMenuOpen}
                                  aria-label={`Administrative actions for ${st.name}`}
                                  onClick={() =>
                                    setOpenMenuId(isMenuOpen ? null : st.id)
                                  }
                                  className="w-[38px] h-[38px] rounded-[9px] flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] hover:bg-white/5 transition-colors cursor-pointer"
                                >
                                  <MoreHorizontal className="w-5 h-5" />
                                </button>

                                {isMenuOpen && (
                                  <div
                                    role="menu"
                                    className="absolute right-0 top-full mt-1.5 z-40 w-52 rounded-[12px] border py-1.5 shadow-2xl text-left text-[13.5px]"
                                    style={{
                                      backgroundColor: "var(--sp-panel)",
                                      borderColor: "var(--sp-line)",
                                      color: "var(--sp-ink)",
                                    }}
                                  >
                                    {st.status === "PENDING" && (
                                      <>
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            setOpenMenuId(null);
                                            setConfirmState({ student: st, kind: "APPROVE" });
                                          }}
                                          className="w-full px-3.5 py-2.5 text-left font-medium text-emerald-500 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                        >
                                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                                          <span>Approve admission</span>
                                        </button>
                                        <button
                                          type="button"
                                          role="menuitem"
                                          onClick={() => {
                                            setOpenMenuId(null);
                                            setConfirmState({ student: st, kind: "REJECT" });
                                          }}
                                          className="w-full px-3.5 py-2.5 text-left font-medium text-rose-400 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                        >
                                          <XCircle className="w-4 h-4 shrink-0" />
                                          <span>Reject application</span>
                                        </button>
                                      </>
                                    )}

                                    {st.status === "APPROVED" && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setConfirmState({ student: st, kind: "SUSPEND" });
                                        }}
                                        className="w-full px-3.5 py-2.5 text-left font-medium text-amber-400 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                      >
                                        <PauseCircle className="w-4 h-4 shrink-0" />
                                        <span>Suspend account</span>
                                      </button>
                                    )}

                                    {st.status === "SUSPENDED" && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setConfirmState({ student: st, kind: "REACTIVATE" });
                                        }}
                                        className="w-full px-3.5 py-2.5 text-left font-medium text-emerald-500 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                      >
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>Reactivate account</span>
                                      </button>
                                    )}

                                    {st.status === "REJECTED" && (
                                      <button
                                        type="button"
                                        role="menuitem"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setConfirmState({ student: st, kind: "APPROVE" });
                                        }}
                                        className="w-full px-3.5 py-2.5 text-left font-medium text-emerald-500 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                      >
                                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                                        <span>Approve admission</span>
                                      </button>
                                    )}

                                    <div
                                      className="my-1 border-t"
                                      style={{ borderColor: "var(--sp-line)" }}
                                    />

                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setPasswordModalStudent(st);
                                        setNewPasswordVal("");
                                      }}
                                      className="w-full px-3.5 py-2.5 text-left font-medium hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                    >
                                      <KeyRound className="w-4 h-4 shrink-0 text-[var(--sp-gold)]" />
                                      <span>Reset password</span>
                                    </button>

                                    <button
                                      type="button"
                                      role="menuitem"
                                      onClick={() => {
                                        setOpenMenuId(null);
                                        setDeleteStudentTarget(st);
                                      }}
                                      className="w-full px-3.5 py-2.5 text-left font-medium text-rose-500 hover:bg-rose-500/10 flex items-center gap-2.5 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4 shrink-0" />
                                      <span>Delete account</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Labeled Cards (< 768px) */}
          <div className="md:hidden space-y-3">
            {loading ? (
              <div
                className="rounded-[14px] border p-8 text-center text-[14px] text-[var(--sp-muted)]"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                Loading student records...
              </div>
            ) : filteredStudents.length === 0 ? (
              <div
                className="rounded-[14px] border p-8 text-center text-[14px] text-[var(--sp-muted)]"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                No student records match the current filter.
              </div>
            ) : (
              filteredStudents.map((st) => {
                const facultyYear = [st.college, st.academicYear]
                  .filter(Boolean)
                  .join(" · ");
                const isMenuOpen = openMenuId === st.id;

                return (
                  <div
                    key={st.id}
                    className="rounded-[14px] border p-4 space-y-3"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-10 h-10 rounded-full border flex items-center justify-center text-[13px] font-bold shrink-0"
                          style={{
                            backgroundColor: "var(--sp-chip)",
                            borderColor: "var(--sp-line)",
                            color: "var(--sp-ink)",
                          }}
                        >
                          {getInitials(st.name)}
                        </span>
                        <div className="min-w-0">
                          <p
                            dir="auto"
                            className="text-[15px] font-bold text-[var(--sp-ink)] break-words"
                          >
                            {st.name}
                          </p>
                          <p className="text-[13px] text-[var(--sp-muted)] mt-0.5">
                            {facultyYear || "—"}
                          </p>
                        </div>
                      </div>
                      {renderStatusIndicator(st.status)}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {st.enrollments.length === 0 ? (
                        <span className="text-[13px] text-[var(--sp-muted)]">
                          No track assigned
                        </span>
                      ) : (
                        st.enrollments.map((en) => (
                          <span
                            key={en.track.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12.5px] font-medium"
                            style={{
                              backgroundColor: "var(--sp-bg)",
                              borderColor: "var(--sp-line)",
                              color: "var(--sp-ink)",
                            }}
                          >
                            <TrackBadgeIcon name={en.track.name} size="sm" />
                            <span>{en.track.name}</span>
                          </span>
                        ))
                      )}
                    </div>

                    <div
                      className="pt-3 border-t flex items-center justify-between gap-2"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <button
                        type="button"
                        onClick={() => openDetailsDrawer(st)}
                        className="flex-1 min-h-[44px] px-4 rounded-[10px] border text-[14px] font-semibold hover:border-[#FFBE38] transition-colors cursor-pointer"
                        style={{
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      >
                        View details
                      </button>

                      {isAdmin && (
                        <div className="relative" data-row-menu>
                          <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={isMenuOpen}
                            aria-label={`Actions for ${st.name}`}
                            onClick={() =>
                              setOpenMenuId(isMenuOpen ? null : st.id)
                            }
                            className="min-w-[44px] min-h-[44px] rounded-[10px] border flex items-center justify-center cursor-pointer"
                            style={{
                              borderColor: "var(--sp-line)",
                              color: "var(--sp-ink)",
                            }}
                          >
                            <MoreHorizontal className="w-5 h-5" />
                          </button>

                          {isMenuOpen && (
                            <div
                              role="menu"
                              className="absolute right-0 bottom-full mb-1.5 z-40 w-52 rounded-[12px] border py-1.5 shadow-2xl text-left text-[13.5px]"
                              style={{
                                backgroundColor: "var(--sp-panel)",
                                borderColor: "var(--sp-line)",
                                color: "var(--sp-ink)",
                              }}
                            >
                              {st.status === "PENDING" && (
                                <>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setConfirmState({ student: st, kind: "APPROVE" });
                                    }}
                                    className="w-full px-3.5 py-2.5 text-left font-medium text-emerald-500 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                    <span>Approve admission</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setConfirmState({ student: st, kind: "REJECT" });
                                    }}
                                    className="w-full px-3.5 py-2.5 text-left font-medium text-rose-400 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                  >
                                    <XCircle className="w-4 h-4 shrink-0" />
                                    <span>Reject application</span>
                                  </button>
                                </>
                              )}
                              {st.status === "APPROVED" && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setConfirmState({ student: st, kind: "SUSPEND" });
                                  }}
                                  className="w-full px-3.5 py-2.5 text-left font-medium text-amber-400 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                >
                                  <PauseCircle className="w-4 h-4 shrink-0" />
                                  <span>Suspend account</span>
                                </button>
                              )}
                              {st.status === "SUSPENDED" && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setConfirmState({ student: st, kind: "REACTIVATE" });
                                  }}
                                  className="w-full px-3.5 py-2.5 text-left font-medium text-emerald-500 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                                  <span>Reactivate account</span>
                                </button>
                              )}
                              {st.status === "REJECTED" && (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    setConfirmState({ student: st, kind: "APPROVE" });
                                  }}
                                  className="w-full px-3.5 py-2.5 text-left font-medium text-emerald-500 hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                                  <span>Approve admission</span>
                                </button>
                              )}
                              <div
                                className="my-1 border-t"
                                style={{ borderColor: "var(--sp-line)" }}
                              />
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setPasswordModalStudent(st);
                                  setNewPasswordVal("");
                                }}
                                className="w-full px-3.5 py-2.5 text-left font-medium hover:bg-white/5 flex items-center gap-2.5 cursor-pointer"
                              >
                                <KeyRound className="w-4 h-4 shrink-0 text-[var(--sp-gold)]" />
                                <span>Reset password</span>
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteStudentTarget(st);
                                }}
                                className="w-full px-3.5 py-2.5 text-left font-medium text-rose-500 hover:bg-rose-500/10 flex items-center gap-2.5 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4 shrink-0" />
                                <span>Delete account</span>
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Continuous Scroll Sentinel */}
          <div ref={sentinelRef} className="h-2 w-full" aria-hidden="true" />
          {loadingMore && (
            <p className="text-center text-[13.5px] text-[var(--sp-muted)] py-2">
              Loading additional records...
            </p>
          )}
          </div>
          </AdminShell>
        </div>
      </main>

      {/* Review Pending Application Slide-Over Drawer (Screen 07b — opens with NO decision selected) */}
      {reviewStudent && isAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-app-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => !submittingReview && setReviewStudent(null)}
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
            <div className="space-y-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] block">
                    Student admissions
                  </span>
                  <h3 id="review-app-title" className="text-[22px] font-bold mt-1">
                    Review application
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setReviewStudent(null)}
                  aria-label="Close review drawer"
                  className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pb-4 border-b" style={{ borderColor: "var(--sp-line)" }}>
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-11 h-11 rounded-full border flex items-center justify-center text-[14px] font-bold shrink-0"
                    style={{ backgroundColor: "var(--sp-chip)", borderColor: "var(--sp-line)" }}
                  >
                    {getInitials(reviewStudent.name)}
                  </span>
                  <div className="min-w-0">
                    <p dir="auto" className="text-[17px] font-bold truncate">
                      {reviewStudent.name}
                    </p>
                    <p className="text-[12.5px] text-[var(--sp-muted)]">
                      {reviewStudent.universityId ? `ID ${reviewStudent.universityId}` : "Applicant"}
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full border border-[#FFBE38]/40 bg-[#FFBE38]/10 text-[#946000] dark:text-[#FFBE38] text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                  Pending
                </span>
              </div>

              <div className="space-y-2.5 text-[14px]">
                <h4 className="font-bold text-[15px]">Application</h4>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--sp-muted)]">Tracks</span>
                  <span className="font-semibold text-right">
                    {reviewStudent.enrollments.map((e) => e.track.name).join(", ") || "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--sp-muted)]">Applied</span>
                  <span className="font-semibold">
                    {new Date(reviewStudent.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--sp-muted)]">Faculty</span>
                  <span className="font-semibold">{reviewStudent.college || "—"}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--sp-muted)]">Academic year</span>
                  <span className="font-semibold">{reviewStudent.academicYear || "—"}</span>
                </div>
              </div>

              <div className="space-y-2.5 text-[14px] pt-3 border-t" style={{ borderColor: "var(--sp-line)" }}>
                <h4 className="font-bold text-[15px]">Contact details</h4>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--sp-muted)]">Email</span>
                  <span className="font-mono text-[13px] truncate">{reviewStudent.email}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-[var(--sp-muted)]">Phone</span>
                  <span className="font-mono text-[13px]">{reviewStudent.phone || "—"}</span>
                </div>
              </div>

              {/* Explicit Manual Decision Radios (No default selection) */}
              <div className="space-y-2.5 pt-3 border-t" style={{ borderColor: "var(--sp-line)" }}>
                <h4 className="font-bold text-[15px]">Review decision</h4>

                <button
                  type="button"
                  onClick={() => setReviewDecision("APPROVE")}
                  className="w-full min-h-[48px] px-4 rounded-[11px] border flex items-center gap-3 text-left text-[14.5px] font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: reviewDecision === "APPROVE" ? "#FFBE38" : "var(--sp-line)",
                  }}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      reviewDecision === "APPROVE" ? "border-[#FFBE38]" : "border-[var(--sp-muted)]"
                    }`}
                  >
                    {reviewDecision === "APPROVE" && (
                      <span className="w-2 h-2 rounded-full bg-[#FFBE38]" />
                    )}
                  </span>
                  <span>Approve application</span>
                </button>

                <button
                  type="button"
                  onClick={() => setReviewDecision("REJECT")}
                  className="w-full min-h-[48px] px-4 rounded-[11px] border flex items-center gap-3 text-left text-[14.5px] font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: reviewDecision === "REJECT" ? "#FB7185" : "var(--sp-line)",
                  }}
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      reviewDecision === "REJECT" ? "border-rose-400" : "border-[var(--sp-muted)]"
                    }`}
                  >
                    {reviewDecision === "REJECT" && (
                      <span className="w-2 h-2 rounded-full bg-rose-400" />
                    )}
                  </span>
                  <span>Reject application</span>
                </button>
              </div>
            </div>

            <div
              className="pt-5 mt-6 border-t flex items-center justify-between gap-3"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <button
                type="button"
                disabled={submittingReview}
                onClick={() => setReviewStudent(null)}
                className="min-h-[44px] px-4 text-[14px] font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!reviewDecision || submittingReview}
                onClick={handleCommitReviewDecision}
                className={`min-h-[44px] px-5 rounded-[10px] text-[14px] font-bold transition-colors cursor-pointer disabled:opacity-45 ${
                  reviewDecision === "REJECT"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-[#FFBE38] hover:bg-[#FFD068]"
                }`}
                style={{ color: reviewDecision === "REJECT" ? "#FFFFFF" : "#061321" }}
              >
                {submittingReview
                  ? "Saving..."
                  : reviewDecision === "REJECT"
                  ? "Confirm rejection"
                  : "Confirm approval"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Dialog for Approve / Reject / Suspend / Reactivate */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <h3 id="confirm-action-title" className="text-[19px] font-bold">
              {confirmState.kind === "SUSPEND" && "Suspend student account?"}
              {confirmState.kind === "REACTIVATE" && "Reactivate student account?"}
              {confirmState.kind === "APPROVE" && "Approve admission application?"}
              {confirmState.kind === "REJECT" && "Reject admission application?"}
            </h3>

            <p className="text-[14px] text-[var(--sp-muted)] leading-relaxed">
              {confirmState.kind === "SUSPEND" && (
                <>
                  Confirm suspending access for{" "}
                  <strong className="text-[var(--sp-ink)]">{confirmState.student.name}</strong>.
                  They will not be able to sign in until reactivated.
                </>
              )}
              {confirmState.kind === "REACTIVATE" && (
                <>
                  Confirm restoring portal access for{" "}
                  <strong className="text-[var(--sp-ink)]">{confirmState.student.name}</strong>.
                </>
              )}
              {confirmState.kind === "APPROVE" && (
                <>
                  Confirm approving{" "}
                  <strong className="text-[var(--sp-ink)]">{confirmState.student.name}</strong>{" "}
                  for portal enrollment.
                </>
              )}
              {confirmState.kind === "REJECT" && (
                <>
                  Confirm rejecting the admission application for{" "}
                  <strong className="text-[var(--sp-ink)]">{confirmState.student.name}</strong>.
                </>
              )}
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={Boolean(actionBusyId)}
                onClick={() => setConfirmState(null)}
                className="min-h-[44px] px-4 rounded-[10px] border text-[14px] font-medium hover:border-[#FFBE38] cursor-pointer disabled:opacity-50"
                style={{
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(actionBusyId)}
                onClick={executeConfirmedStatusAction}
                className={`min-h-[44px] px-5 rounded-[10px] text-[14px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  confirmState.kind === "SUSPEND" || confirmState.kind === "REJECT"
                    ? "bg-rose-600 hover:bg-rose-700 text-white"
                    : "bg-[#FFBE38] hover:bg-[#FFD068]"
                }`}
                style={
                  confirmState.kind === "APPROVE" || confirmState.kind === "REACTIVATE"
                    ? { color: "#061321" }
                    : { color: "#FFFFFF" }
                }
              >
                {actionBusyId
                  ? "Confirming..."
                  : confirmState.kind === "SUSPEND"
                  ? "Suspend account"
                  : confirmState.kind === "REACTIVATE"
                  ? "Reactivate account"
                  : confirmState.kind === "APPROVE"
                  ? "Approve admission"
                  : "Reject application"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Student Details & Activity Drawer ("View") */}
      {drawerStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-drawer-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex justify-end"
          onClick={() => setDrawerStudent(null)}
        >
          <div
            className="w-full max-w-2xl h-full overflow-y-auto border-l p-5 sm:p-7 space-y-6 shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div
              className="flex items-start justify-between gap-4 pb-4 border-b"
              style={{ borderColor: "var(--sp-line)" }}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span
                  className="w-12 h-12 rounded-full border flex items-center justify-center text-[15px] font-bold shrink-0"
                  style={{
                    backgroundColor: "var(--sp-chip)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  {getInitials(drawerStudent.name)}
                </span>
                <div className="min-w-0">
                  <h3
                    id="student-drawer-title"
                    dir="auto"
                    className="text-[20px] font-bold leading-snug break-words"
                  >
                    {drawerStudent.name}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[13px] text-[var(--sp-muted)]">
                    <span>
                      {[drawerStudent.college, drawerStudent.academicYear]
                        .filter(Boolean)
                        .join(" · ") || "Faculty not specified"}
                    </span>
                    <span>•</span>
                    {renderStatusIndicator(drawerStudent.status)}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDrawerStudent(null)}
                aria-label="Close student details"
                className="w-10 h-10 rounded-[10px] border flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer shrink-0"
                style={{ borderColor: "var(--sp-line)" }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Authorized Contact & Identity Information */}
            <section
              className="rounded-[13px] border p-4 space-y-3"
              style={{
                backgroundColor: "var(--sp-bg)",
                borderColor: "var(--sp-line)",
              }}
            >
              <h4 className="text-[12.5px] font-bold uppercase tracking-wider text-[var(--sp-muted)]">
                Enrollment &amp; authorized contact details
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13.5px]">
                {isExec ? (
                  <>
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-4 h-4 text-[var(--sp-gold)] shrink-0" />
                      <span className="truncate font-mono text-[13px]">
                        {drawerStudent.email}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 min-w-0">
                      <Phone className="w-4 h-4 text-[var(--sp-gold)] shrink-0" />
                      <span className="font-mono text-[13px]">
                        {drawerStudent.phone || "No phone on file"}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="sm:col-span-2 flex items-center gap-2 text-[13px] text-[var(--sp-muted)]">
                    <Shield className="w-4 h-4 text-[var(--sp-gold)] shrink-0" />
                    <span>
                      Personal email &amp; phone are restricted to executive administration.
                      {drawerStudent.universityEmail
                        ? ` University email: ${drawerStudent.universityEmail}`
                        : ""}
                    </span>
                  </div>
                )}

                {(drawerStudent.universityEmail || drawerStudent.universityId) && (
                  <div className="sm:col-span-2 text-[13px] text-[var(--sp-muted)]">
                    University ID:{" "}
                    <span className="font-mono text-[var(--sp-ink)]">
                      {drawerStudent.universityId || "—"}
                    </span>
                    {drawerStudent.universityEmail && isExec && (
                      <>
                        {" "}
                        · Uni Email:{" "}
                        <span className="font-mono text-[var(--sp-ink)]">
                          {drawerStudent.universityEmail}
                        </span>
                      </>
                    )}
                  </div>
                )}

                <div className="text-[13px] text-[var(--sp-muted)]">
                  Joined:{" "}
                  <span className="text-[var(--sp-ink)]">
                    {new Date(drawerStudent.createdAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>

                <div className="text-[13px] text-[var(--sp-muted)]">
                  Last login:{" "}
                  <span className="text-[var(--sp-ink)]">
                    {drawerStudent.lastLoginAt
                      ? new Date(drawerStudent.lastLoginAt).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })
                      : "Never signed in"}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                {drawerStudent.enrollments.map((en) => (
                  <span
                    key={en.track.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-[13px] font-medium"
                    style={{
                      backgroundColor: "var(--sp-panel)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <TrackBadgeIcon name={en.track.name} size="sm" />
                    <span>{en.track.name}</span>
                  </span>
                ))}
              </div>
            </section>

            {/* Activity Audit Summary & History — Hidden for PENDING/REJECTED applicants who haven't joined yet */}
            {drawerStudent.status === "PENDING" || drawerStudent.status === "REJECTED" ? (
              <div
                className="rounded-[14px] border p-5 space-y-4"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <div className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#FFBE38] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-[15px] font-bold">
                      {drawerStudent.status === "PENDING"
                        ? "Admission Application Pending Review"
                        : "Admission Application Rejected"}
                    </h4>
                    <p className="text-[13px] text-[var(--sp-muted)] mt-1 leading-relaxed">
                      {drawerStudent.status === "PENDING"
                        ? isAdmin
                          ? "This applicant has not been activated yet. Review their academic details above and approve or reject their admission."
                          : "This applicant is awaiting Main Administrator approval (read-only view for Track Heads and Executive roles). Attendance and assignment records will appear once approved."
                        : "This application was rejected and does not have portal access."}
                    </p>
                  </div>
                </div>

                {isAdmin && drawerStudent.status === "PENDING" && (
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const target = drawerStudent;
                        setDrawerStudent(null);
                        setConfirmState({ student: target, kind: "APPROVE" });
                      }}
                      className="min-h-[42px] px-4 rounded-[10px] bg-emerald-600 hover:bg-emerald-500 text-white text-[13.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Approve student</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = drawerStudent;
                        setDrawerStudent(null);
                        setConfirmState({ student: target, kind: "REJECT" });
                      }}
                      className="min-h-[42px] px-4 rounded-[10px] border border-rose-500/45 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[13.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>Reject application</span>
                    </button>
                  </div>
                )}
              </div>
            ) : auditLoading ? (
              <div className="py-10 text-center text-[14px] text-[var(--sp-muted)]">
                Loading academic activity timeline...
              </div>
            ) : auditError ? (
              <div className="rounded-[12px] border border-rose-500/35 bg-rose-500/10 p-4 text-[13.5px] text-rose-400">
                {auditError}
              </div>
            ) : auditData ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div
                    className="rounded-[12px] border p-3.5"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <span className="text-[12px] text-[var(--sp-muted)] block">
                      Attendance
                    </span>
                    <span className="text-[19px] font-bold mt-0.5 block">
                      {auditData.stats.attendanceRate}%
                    </span>
                    <span className="text-[11.5px] text-[var(--sp-muted)]">
                      {auditData.stats.presentCount}/{auditData.stats.totalSessions} present
                    </span>
                  </div>

                  <div
                    className="rounded-[12px] border p-3.5"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <span className="text-[12px] text-[var(--sp-muted)] block">
                      Late / Excused
                    </span>
                    <span className="text-[19px] font-bold mt-0.5 block">
                      {auditData.stats.lateCount} / {auditData.stats.excusedCount}
                    </span>
                    <span className="text-[11.5px] text-[var(--sp-muted)]">
                      Sessions
                    </span>
                  </div>

                  <div
                    className="rounded-[12px] border p-3.5"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <span className="text-[12px] text-[var(--sp-muted)] block">
                      Submissions
                    </span>
                    <span className="text-[19px] font-bold mt-0.5 block">
                      {auditData.stats.submittedTasks}/{auditData.stats.totalTasks}
                    </span>
                    <span className="text-[11.5px] text-[var(--sp-muted)]">
                      Tasks turned in
                    </span>
                  </div>

                  <div
                    className="rounded-[12px] border p-3.5"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <span className="text-[12px] text-[var(--sp-muted)] block">
                      Task &amp; Bonus
                    </span>
                    <span className="text-[19px] font-bold text-[var(--sp-gold)] mt-0.5 block">
                      {auditData.stats.tasksScore + auditData.stats.bonusScore} pts
                    </span>
                    <span className="text-[11.5px] text-[var(--sp-muted)]">
                      Earned score
                    </span>
                  </div>
                </div>

                {/* Attendance History */}
                <div>
                  <h4 className="text-[14.5px] font-bold mb-2.5 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[var(--sp-gold)]" />
                    <span>Session attendance</span>
                  </h4>
                  {auditData.attendanceHistory?.length === 0 ? (
                    <p className="text-[13.5px] text-[var(--sp-muted)]">
                      No sessions recorded in enrolled tracks yet.
                    </p>
                  ) : (
                    <div
                      className="rounded-[12px] border overflow-x-auto"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <table className="w-full text-left text-[13px]">
                        <thead className="att-thead">
                          <tr>
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5 px-3">Session</th>
                            <th className="py-2.5 px-3">Track</th>
                            <th className="py-2.5 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditData.attendanceHistory.map((a: any, idx: number) => (
                            <tr
                              key={idx}
                              className="border-t"
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <td className="py-2.5 px-3 text-[var(--sp-muted)] whitespace-nowrap">
                                {a.date}
                              </td>
                              <td className="py-2.5 px-3 font-medium">{a.sessionTitle}</td>
                              <td className="py-2.5 px-3 text-[var(--sp-muted)]">
                                {a.trackName}
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold">
                                {a.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Task Submissions History */}
                <div>
                  <h4 className="text-[14.5px] font-bold mb-2.5 flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-[var(--sp-gold)]" />
                    <span>Task submissions</span>
                  </h4>
                  {auditData.taskSubmissions?.length === 0 ? (
                    <p className="text-[13.5px] text-[var(--sp-muted)]">
                      No assignments assigned yet.
                    </p>
                  ) : (
                    <div
                      className="rounded-[12px] border overflow-x-auto"
                      style={{ borderColor: "var(--sp-line)" }}
                    >
                      <table className="w-full text-left text-[13px]">
                        <thead className="att-thead">
                          <tr>
                            <th className="py-2.5 px-3">Task</th>
                            <th className="py-2.5 px-3">Submission</th>
                            <th className="py-2.5 px-3 text-center">Score</th>
                            <th className="py-2.5 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditData.taskSubmissions.map((t: any, idx: number) => (
                            <tr
                              key={idx}
                              className="border-t"
                              style={{ borderColor: "var(--sp-line)" }}
                            >
                              <td className="py-2.5 px-3 font-medium">{t.taskTitle}</td>
                              <td className="py-2.5 px-3">
                                {t.solutionLink ? (
                                  <a
                                    href={t.solutionLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[var(--sp-gold)] hover:underline font-medium"
                                  >
                                    <span>Open link</span>
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                ) : (
                                  <span className="text-[var(--sp-muted)]">—</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center font-semibold">
                                {t.score !== null ? `${t.score}/${t.maxScore}` : "—"}
                              </td>
                              <td className="py-2.5 px-3 text-right font-semibold">
                                {t.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Admin Password Reset Modal */}
      {passwordModalStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-pw-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <div className="flex items-center justify-between">
              <h3 id="reset-pw-title" className="text-[18px] font-bold">
                Reset student password
              </h3>
              <button
                type="button"
                onClick={() => setPasswordModalStudent(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-[13.5px] text-[var(--sp-muted)]">
              Set a new password for{" "}
              <strong className="text-[var(--sp-ink)]">
                {passwordModalStudent.name}
              </strong>{" "}
              ({passwordModalStudent.email}).
            </p>

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">
                  New password (minimum 6 characters)
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={newPasswordVal}
                  onChange={(e) => setNewPasswordVal(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full min-h-[44px] rounded-[10px] border px-3.5 text-[14px] font-mono focus:outline-none focus:border-[#FFBE38]"
                  style={{
                    backgroundColor: "var(--sp-bg)",
                    borderColor: "var(--sp-line)",
                    color: "var(--sp-ink)",
                  }}
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModalStudent(null);
                    setNewPasswordVal("");
                  }}
                  className="min-h-[44px] px-4 rounded-[10px] border text-[14px] font-medium cursor-pointer"
                  style={{ borderColor: "var(--sp-line)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="min-h-[44px] px-5 rounded-[10px] bg-[#FFBE38] hover:bg-[#FFD068] text-[14px] font-bold cursor-pointer disabled:opacity-50"
                  style={{ color: "#061321" }}
                >
                  {savingPassword ? "Updating..." : "Update password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Explicit Destructive Account Deletion Confirmation Modal */}
      {deleteStudentTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-student-title"
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            className="w-full max-w-md rounded-[16px] border p-6 shadow-2xl space-y-4"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
          >
            <h3 id="delete-student-title" className="text-[19px] font-bold text-rose-500">
              Permanently delete student account?
            </h3>
            <p className="text-[14px] text-[var(--sp-muted)] leading-relaxed">
              This will permanently delete{" "}
              <strong className="text-[var(--sp-ink)]">
                {deleteStudentTarget.name}
              </strong>{" "}
              ({deleteStudentTarget.email}) along with all attendance records,
              task submissions, bonus points, and enrollments. This action cannot
              be undone.
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deletingStudent}
                onClick={() => setDeleteStudentTarget(null)}
                className="min-h-[44px] px-4 rounded-[10px] border text-[14px] font-medium cursor-pointer disabled:opacity-50"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingStudent}
                onClick={handleDeleteStudent}
                className="min-h-[44px] px-5 rounded-[10px] bg-rose-600 hover:bg-rose-700 text-[14px] font-bold cursor-pointer disabled:opacity-50"
                style={{ color: "#FFFFFF" }}
              >
                {deletingStudent ? "Deleting..." : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
