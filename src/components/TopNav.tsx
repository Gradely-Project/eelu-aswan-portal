"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import AswanBrand from "@/components/AswanBrand";
import {
  Search,
  RefreshCw,
  Bell,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  User,
  Shield,
  Layers,
  X,
  FileCheck2,
  Calendar,
  Users,
  Megaphone,
  CheckCircle2,
  KeyRound,
  Lock,
  AlertCircle,
  Menu,
  Phone,
  Mail,
  Settings,
  Globe,
  Home,
  BookOpen,
  ClipboardList,
  CalendarCheck,
  Trophy,
  GraduationCap,
  FileText,
} from "lucide-react";

interface UserData {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  trackTeamRole?: string | null;
  assignedTrackId?: string | null;
  assignedTrack?: { id: string; name: string } | null;
  enrollments?: Array<{ track: { id: string; name: string } }>;
  college?: string | null;
  academicYear?: string | null;
}

interface Track {
  id: string;
  name: string;
}

export default function TopNav({
  selectedTrackId,
  onTrackChange,
}: {
  selectedTrackId?: string;
  onTrackChange?: (trackId: string) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const currentPageLabel = (() => {
    if (!pathname || pathname === "/dashboard") return "Dashboard Overview";
    if (pathname.startsWith("/sessions")) return "Session Hubs";
    if (pathname.startsWith("/tasks")) return "Tasks & Assignments";
    if (pathname.startsWith("/attendance")) return "Classroom Attendance";
    if (pathname.startsWith("/halls")) return "Campus Timetables & Halls";
    if (pathname.startsWith("/leaderboard")) return "Weighted Leaderboard";
    if (pathname.startsWith("/certificates")) return "Certificates Hub";
    if (pathname.startsWith("/report")) return "Reports & Analytics";
    if (pathname.startsWith("/admin/students")) return "Student Admissions";
    if (pathname.startsWith("/admin/teams")) return "Tracks & Team Structure";
    if (pathname.startsWith("/admin/tracks")) return "Manage Tracks";
    if (pathname.startsWith("/admin/leadership")) return "Leadership Board";
    return "Branch Portal";
  })();
  const [user, setUser] = useState<UserData | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("eelu_user");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return null;
  });
  const [tracks, setTracks] = useState<Track[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Search dialog
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Notifications Popover
  const [notifOpen, setNotifOpen] = useState(false);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  // Profile Menu Popover
  const [profileOpen, setProfileOpen] = useState(false);

  // Mobile Overflow "More" Drawer
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  // Account Settings Modal (Phone & Password)
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsSuccess, setSettingsSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme === "light") {
        document.documentElement.classList.add("light-mode");
        document.documentElement.classList.remove("dark");
        setIsDark(false);
      } else {
        document.documentElement.classList.remove("light-mode");
        document.documentElement.classList.add("dark");
        setIsDark(true);
      }
    }

    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => {
        if (res.status === 403) {
          if (typeof window !== "undefined") {
            localStorage.removeItem("eelu_user");
            localStorage.removeItem("eelu_user_role");
          }
          window.location.href = "/login?suspended=1";
          return null;
        }
        if (res.ok) return res.json();
        return { user: null };
      })
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          setPhone(data.user.phone || "");
          if (typeof window !== "undefined") {
            localStorage.setItem("eelu_user", JSON.stringify(data.user));
            localStorage.setItem("eelu_user_role", data.user.role);
          }
          if (data.user.role === "INSTRUCTOR" && data.user.assignedTrackId && onTrackChange) {
            onTrackChange(data.user.assignedTrackId);
          }
        }
      })
      .catch(() => {});

    fetch("/api/tracks?summary=true")
      .then((res) => res.json())
      .then((data) => setTracks(data.tracks || []))
      .catch(() => {});

    fetch("/api/announcements", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setAnnouncements(d.announcements || []))
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("eelu_user_role");
        localStorage.removeItem("eelu_user");
        document.documentElement.classList.remove("student-mode");
      }
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSync = () => {
    setSyncing(true);
    setToastMsg("Syncing data with database...");
    setTimeout(() => {
      setSyncing(false);
      setToastMsg("Database sync complete. All metrics up to date.");
      router.refresh();
      setTimeout(() => setToastMsg(null), 3000);
    }, 700);
  };

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.add("light-mode");
      document.documentElement.classList.remove("dark");
      if (typeof window !== "undefined") localStorage.setItem("theme", "light");
      setIsDark(false);
      setToastMsg("Switched to Light Theme");
    } else {
      document.documentElement.classList.remove("light-mode");
      document.documentElement.classList.add("dark");
      if (typeof window !== "undefined") localStorage.setItem("theme", "dark");
      setIsDark(true);
      setToastMsg("Switched to Dark Navy Theme");
    }
    setTimeout(() => setToastMsg(null), 2500);
  };

  const toggleMobileSidebar = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("toggle-mobile-sidebar"));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSettingsSuccess(null);

    if (newPassword) {
      if (!currentPassword) {
        setSettingsError("Please enter your current password to confirm change.");
        return;
      }
      if (newPassword !== confirmPassword) {
        setSettingsError("New passwords do not match.");
        return;
      }
      if (newPassword.length < 6) {
        setSettingsError("New password must be at least 6 characters.");
        return;
      }
    }

    setSavingSettings(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, currentPassword, newPassword, confirmPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        setSettingsError(data.error || "Failed to update profile settings.");
      } else {
        setSettingsSuccess("Profile details updated successfully!");
        if (user) {
          setUser({ ...user, phone: data.user?.phone || phone });
        }
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setTimeout(() => {
          setSettingsModalOpen(false);
          setSettingsSuccess(null);
        }, 1800);
      }
    } catch {
      setSettingsError("Network error. Please try again.");
    } finally {
      setSavingSettings(false);
    }
  };

  const getRoleBadge = (role?: string, teamRole?: string | null) => {
    if (role === "ADMIN") return "Main Administrator";
    if (role === "CHAIR_PERSON") return "Branch Chairperson";
    if (role === "VICE_CHAIR") return "Vice Chair / Assistant";
    if (role === "INSTRUCTOR") {
      if (teamRole === "HEAD") return "Lead Instructor (Head)";
      if (teamRole === "VICE_HEAD") return "Vice Lead";
      return "Core Instructor";
    }
    return "Enrolled Student";
  };

  const isInstructor = user?.role === "INSTRUCTOR";
  const isStudent = user?.role === "STUDENT";
  const isAdmin = user?.role === "ADMIN";
  const isExec = user?.role === "ADMIN" || user?.role === "CHAIR_PERSON" || user?.role === "VICE_CHAIR";

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.add("student-mode");
    return () => {
      document.documentElement.classList.remove("student-mode");
    };
  }, []);

  const userInitials = (() => {
    if (!user?.name) return "EA";
    const parts = user.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return user.name.slice(0, 2).toUpperCase();
  })();

  const navItems = isStudent
    ? [
        {
          label: "Overview",
          shortLabel: "Home",
          href: "/dashboard",
          icon: Home,
          isActive: pathname === "/dashboard",
        },
        {
          label: "My Learning",
          shortLabel: "Learning",
          href: "/sessions",
          icon: BookOpen,
          isActive: pathname?.startsWith("/sessions") ?? false,
        },
        {
          label: "Assignments",
          shortLabel: "Tasks",
          href: "/tasks",
          icon: ClipboardList,
          isActive: pathname?.startsWith("/tasks") ?? false,
        },
        {
          label: "Attendance",
          shortLabel: "Attend",
          href: "/attendance",
          icon: CalendarCheck,
          isActive: pathname?.startsWith("/attendance") ?? false,
        },
        {
          label: "Achievements",
          shortLabel: "Awards",
          href: "/leaderboard",
          icon: Trophy,
          isActive:
            (pathname?.startsWith("/leaderboard") ||
              pathname?.startsWith("/certificates") ||
              pathname?.startsWith("/report")) ??
            false,
        },
      ]
    : [
        {
          label: "Overview",
          shortLabel: "Home",
          href: "/dashboard",
          icon: Home,
          isActive: pathname === "/dashboard",
        },
        {
          label: "Sessions",
          shortLabel: "Sessions",
          href: "/sessions",
          icon: BookOpen,
          isActive: pathname?.startsWith("/sessions") ?? false,
        },
        {
          label: "Tasks",
          shortLabel: "Tasks",
          href: "/tasks",
          icon: ClipboardList,
          isActive: pathname?.startsWith("/tasks") ?? false,
        },
        {
          label: "Attendance",
          shortLabel: "Attend",
          href: "/attendance",
          icon: CalendarCheck,
          isActive:
            (pathname?.startsWith("/attendance") ||
              pathname?.startsWith("/halls")) ??
            false,
        },
        {
          label: "Reports",
          shortLabel: "Reports",
          href: "/leaderboard",
          icon: Trophy,
          isActive:
            (pathname?.startsWith("/leaderboard") ||
              pathname?.startsWith("/certificates") ||
              pathname?.startsWith("/report")) ??
            false,
        },
        ...(isExec
          ? [
              {
                label: "Admin",
                shortLabel: "Admin",
                href: "/admin/students",
                icon: Shield,
                isActive: pathname?.startsWith("/admin") ?? false,
              },
            ]
          : []),
      ];

  const subTabs = (() => {
    if (pathname?.startsWith("/report")) {
      return [
        {
          label: "Leaderboard",
          href: "/leaderboard",
          active: false,
        },
        {
          label: "Certificates",
          href: "/certificates",
          active: false,
        },
        {
          label: isStudent ? "Academic Transcript" : "Reports & Export",
          href: "/report",
          active: pathname?.startsWith("/report"),
        },
      ];
    }
    if (
      !isStudent &&
      (pathname?.startsWith("/attendance") || pathname?.startsWith("/halls"))
    ) {
      return [
        {
          label: "Classroom Attendance",
          href: "/attendance",
          active: pathname?.startsWith("/attendance"),
        },
        {
          label: "Halls & Timetables",
          href: "/halls",
          active: pathname?.startsWith("/halls"),
        },
      ];
    }
    if (isExec && pathname?.startsWith("/admin") && !pathname?.startsWith("/admin/students")) {
      return [
        {
          label: "Admissions",
          href: "/admin/students",
          active: pathname?.startsWith("/admin/students"),
        },
        ...(isAdmin
          ? [
              {
                label: "Teams",
                href: "/admin/teams",
                active: pathname?.startsWith("/admin/teams"),
              },
              {
                label: "Manage Tracks",
                href: "/admin/tracks",
                active: pathname?.startsWith("/admin/tracks"),
              },
              {
                label: "Leadership Board",
                href: "/admin/leadership",
                active: pathname?.startsWith("/admin/leadership"),
              },
            ]
          : []),
      ];
    }
    return null;
  })();

  const searchResults = [
    { title: "Classroom Attendance & Live QR", href: "/attendance", icon: Users },
    { title: "Tasks, Projects & Submissions", href: "/tasks", icon: FileCheck2 },
    { title: "Session Hubs & Lectures", href: "/sessions", icon: Calendar },
    { title: "Branch Announcements & Broadcasts", href: "/announcements", icon: Megaphone },
    { title: "Weighted Leaderboard", href: "/leaderboard", icon: Layers },
    { title: "Accredited Certificates", href: "/certificates", icon: Shield },
  ].filter((item) =>
    item.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      
          <header className="student-topbar w-full sticky top-0 z-40 h-[76px] sm:h-[84px] no-print select-none transition-colors duration-200">
            <div className="portal-shell-container h-full flex items-center justify-between gap-3 sm:gap-4">
              {/* Brand: Official EELU Aswan Logo + Divider + Title */}
              <Link href="/dashboard" className="flex items-center gap-3.5 group shrink-0">
                <div className="w-[42px] h-[42px] sm:w-[44px] sm:h-[44px] rounded-[11px] bg-white p-1.5 shadow-sm flex items-center justify-center shrink-0">
                  <Image
                    src="/logo_icon.png"
                    alt="EELU Aswan Student Branch"
                    width={36}
                    height={36}
                    className="w-full h-full object-contain"
                    priority
                  />
                </div>
                <span className="h-9 w-px bg-[var(--sp-line)]" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="text-[17px] sm:text-[19px] font-bold tracking-[-0.02em] leading-[1.15] text-[var(--sp-ink)]">
                    EELU Aswan
                  </span>
                  <span className="text-[12.5px] sm:text-[13px] font-normal text-[var(--sp-muted)] leading-tight mt-0.5">
                    Student Branch
                  </span>
                </div>
              </Link>

              {/* Desktop Horizontal Navigation */}
              <nav
                aria-label="Portal Navigation"
                className="hidden sm:flex items-center gap-4 md:gap-6 lg:gap-8"
              >
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative py-2 text-[14.5px] lg:text-[15.5px] whitespace-nowrap transition-colors ${
                      item.isActive
                        ? "font-semibold text-[var(--sp-ink)]"
                        : "font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.isActive && (
                      <span
                        className="absolute left-0 right-0 -bottom-[8px] h-[3px] rounded-full bg-[#ffbd37]"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                ))}
              </nav>

              {/* Right Tools: Track Selector (when applicable), Theme Toggle, Notifications, Avatar Menu */}
              <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">
                {/* Role-Scoped Track Filter */}
                {isStudent && user?.enrollments && user.enrollments.length > 1 && onTrackChange && (
                  <div className="relative hidden xl:block">
                    <select
                      value={selectedTrackId || "ALL"}
                      onChange={(e) => onTrackChange(e.target.value)}
                      className="appearance-none bg-[var(--sp-panel)] border border-[var(--sp-line)] hover:border-[var(--sp-gold)] text-[var(--sp-ink)] font-medium text-xs py-1.5 pl-3 pr-7 rounded-lg focus:outline-none cursor-pointer transition-colors"
                    >
                      <option value="ALL">All My Tracks</option>
                      {user.enrollments.map((en) => (
                        <option key={en.track.id} value={en.track.id}>
                          {en.track.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--sp-muted)] absolute right-2 top-2 pointer-events-none" />
                  </div>
                )}

                {isExec && tracks.length > 0 && onTrackChange && (
                  <div className="relative hidden md:block">
                    <select
                      aria-label="Filter by track"
                      value={selectedTrackId || "ALL"}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        try {
                          sessionStorage.setItem("eelu_staff_track_filter", nextVal);
                        } catch {}
                        onTrackChange(nextVal);
                      }}
                      className="appearance-none bg-[var(--sp-panel)] border border-[var(--sp-line)] hover:border-[var(--sp-gold)] text-[var(--sp-ink)] font-medium text-[13px] min-h-[38px] py-1.5 pl-3.5 pr-8 rounded-[10px] focus:outline-none focus:border-[var(--sp-gold)] cursor-pointer transition-colors"
                    >
                      <option value="ALL">All Tracks</option>
                      {tracks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--sp-muted)] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                )}

                {/* Theme Toggle */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                  aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-gold)] hover:bg-[var(--sp-panel)] transition-colors cursor-pointer"
                >
                  {isDark ? <Sun className="w-[20px] h-[20px]" strokeWidth={1.85} /> : <Moon className="w-[20px] h-[20px]" strokeWidth={1.85} />}
                </button>

                {/* Notifications Bell */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(!notifOpen);
                      setProfileOpen(false);
                    }}
                    aria-label="Notifications"
                    title="Announcements & notifications"
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-ink)] hover:bg-[var(--sp-panel)] transition-colors relative cursor-pointer"
                  >
                    <Bell className="w-[20px] h-[20px]" strokeWidth={1.85} />
                    {announcements.length > 0 && (
                      <span className="w-[7px] h-[7px] rounded-full bg-[#ffbe3b] absolute top-[6px] right-[7px]" />
                    )}
                  </button>

                  {notifOpen && (
                    <div
                      className="absolute right-0 mt-3 w-80 max-w-[90vw] rounded-[16px] shadow-2xl p-4 z-50 border"
                      style={{
                        backgroundColor: "var(--sp-panel)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    >
                      <div
                        className="flex items-center justify-between pb-2.5 mb-2.5 border-b"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          <Megaphone className="w-3.5 h-3.5 text-[var(--sp-gold)]" />
                          Announcements ({announcements.length})
                        </span>
                        <Link
                          href="/announcements"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs font-semibold text-[var(--sp-gold)] hover:underline"
                        >
                          View all
                        </Link>
                      </div>

                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {announcements.length === 0 ? (
                          <p className="text-xs text-[var(--sp-muted)] text-center py-4">
                            No announcements yet.
                          </p>
                        ) : (
                          announcements.slice(0, 4).map((item) => (
                            <div
                              key={item.id}
                              className="p-3 rounded-xl border text-xs"
                              style={{
                                backgroundColor: "var(--sp-bg)",
                                borderColor: "var(--sp-line)",
                              }}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--sp-gold)]">
                                  {item.category || "Notice"}
                                </span>
                                <span className="text-[10px] text-[var(--sp-muted)]">
                                  {new Date(item.createdAt).toLocaleDateString()}
                                </span>
                              </div>
                              <h5 className="font-semibold text-[var(--sp-ink)] text-xs mb-0.5 line-clamp-1">
                                {(item.title || "").replace(/<[^>]*>/g, "")}
                              </h5>
                              <p className="text-[11.5px] text-[var(--sp-muted)] line-clamp-2">
                                {(item.content || "").replace(/<[^>]*>/g, "")}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <span className="h-7 w-px bg-[var(--sp-line)]" aria-hidden="true" />

                {/* Gold Circular Initials Avatar + Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(!profileOpen);
                      setNotifOpen(false);
                    }}
                    aria-label="Open student account menu"
                    className="flex items-center gap-2 cursor-pointer group"
                  >
                    <span className="w-[40px] h-[40px] sm:w-[42px] sm:h-[42px] rounded-full bg-[#ffc34b] text-[#07162a] font-bold text-[14px] sm:text-[15px] flex items-center justify-center tracking-tight shadow-sm group-hover:brightness-105 transition-all">
                      {userInitials}
                    </span>
                    <ChevronDown className="w-4 h-4 text-[var(--sp-muted)] group-hover:text-[var(--sp-ink)] transition-colors hidden sm:block" />
                  </button>

                  {profileOpen && (
                    <div
                      className="absolute right-0 mt-3 w-72 max-w-[90vw] rounded-[16px] shadow-2xl p-4 z-50 border text-sm"
                      style={{
                        backgroundColor: "var(--sp-panel)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    >
                      <div
                        className="pb-3 mb-3 border-b"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <p className="font-bold text-[15px] text-[var(--sp-ink)] truncate">
                          {user?.name}
                        </p>
                        <p className="text-xs text-[var(--sp-muted)] truncate mt-0.5">
                          {user?.email}
                        </p>
                        {(user?.college || user?.academicYear) && (
                          <p className="text-xs text-[var(--sp-muted)] mt-1">
                            {user?.college || "IT / CS"}
                            {user?.academicYear ? ` · Year ${user.academicYear}` : ""}
                          </p>
                        )}
                        {user?.enrollments && user.enrollments.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {user.enrollments.map((en) => (
                              <span
                                key={en.track.id}
                                className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold"
                                style={{
                                  backgroundColor: "var(--sp-chip)",
                                  color: "var(--sp-gold)",
                                }}
                              >
                                {en.track.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 text-[13.5px]">
                        {!isStudent && (
                          <Link
                            href="/halls"
                            onClick={() => setProfileOpen(false)}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--sp-chip)] text-[var(--sp-ink)] font-medium transition-colors"
                          >
                            <Calendar className="w-4 h-4 text-[var(--sp-gold)]" />
                            <span>Halls &amp; Timetables</span>
                          </Link>
                        )}
                        <Link
                          href="/certificates"
                          onClick={() => setProfileOpen(false)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--sp-chip)] text-[var(--sp-ink)] font-medium transition-colors"
                        >
                          <GraduationCap className="w-4 h-4 text-[var(--sp-gold)]" />
                          <span>{isStudent ? "My Certificates" : "Certificates Hub"}</span>
                        </Link>
                        <Link
                          href="/report"
                          onClick={() => setProfileOpen(false)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--sp-chip)] text-[var(--sp-ink)] font-medium transition-colors"
                        >
                          <FileText className="w-4 h-4 text-[var(--sp-gold)]" />
                          <span>{isStudent ? "Academic Transcript" : "Reports & Export"}</span>
                        </Link>
                        {isExec && (
                          <Link
                            href="/admin/students"
                            onClick={() => setProfileOpen(false)}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--sp-chip)] text-[var(--sp-ink)] font-medium transition-colors"
                          >
                            <Shield className="w-4 h-4 text-[var(--sp-gold)]" />
                            <span>Student Admissions</span>
                          </Link>
                        )}
                        <Link
                          href="/"
                          onClick={() => setProfileOpen(false)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--sp-chip)] text-[var(--sp-ink)] font-medium transition-colors"
                        >
                          <Globe className="w-4 h-4 text-[var(--sp-muted)]" />
                          <span>Main Website</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            setSettingsModalOpen(true);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--sp-chip)] text-[var(--sp-ink)] font-medium transition-colors cursor-pointer text-left"
                        >
                          <Settings className="w-4 h-4 text-[var(--sp-muted)]" />
                          <span>Account Settings</span>
                        </button>
                      </div>

                      <div
                        className="mt-3 pt-3 border-t text-[11.5px] text-[var(--sp-muted)]"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <p className="font-medium text-[var(--sp-ink)]">Eng. Abdelrahman Mahmoud</p>
                        <p>Branch Supervisor · Teaching Assistant</p>
                      </div>

                      <div
                        className="mt-3 pt-2.5 border-t"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 font-semibold text-xs transition-colors cursor-pointer"
                        >
                          <span>Sign out</span>
                          <LogOut className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>

          {/* Clean Sub-Tabs for Multi-View Sections (Reports, Attendance/Halls, Admin) */}
          {subTabs && (
            <div
              className="no-print border-b"
              style={{
                backgroundColor: "var(--sp-bg)",
                borderColor: "var(--sp-line)",
              }}
            >
              <div className="portal-shell-container py-3 flex items-center gap-2 overflow-x-auto">
                {subTabs.map((tab) => (
                  <Link
                    key={tab.href}
                    href={tab.href}
                    className={`px-4 py-1.5 rounded-full text-xs sm:text-[13.5px] font-semibold whitespace-nowrap transition-colors border ${
                      tab.active
                        ? "bg-[#ffbd38] text-[#07162a] border-[#ffbd38]"
                        : "text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-[var(--sp-line)]"
                    }`}
                  >
                    {tab.label}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Mobile Fixed Bottom Navigation Bar (4 Primary Tabs + More Sheet for overflow) */}
          <nav
            aria-label="Mobile Portal Navigation"
            className="sm:hidden fixed bottom-0 left-0 right-0 z-50 student-bottom-nav grid grid-cols-5 px-1 pt-2.5 pb-[calc(10px+env(safe-area-inset-bottom))] no-print"
          >
            {navItems.slice(0, 4).map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1 py-0.5 text-[10.5px] transition-colors ${
                    item.isActive
                      ? "text-[var(--sp-gold)] font-semibold"
                      : "text-[var(--sp-muted)] font-medium"
                  }`}
                >
                  <Icon className="w-[20px] h-[20px]" strokeWidth={item.isActive ? 2.1 : 1.75} />
                  <span className="leading-none">{item.shortLabel}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileMoreOpen(true)}
              aria-label="More destinations"
              className={`flex flex-col items-center justify-center gap-1 py-0.5 text-[10.5px] transition-colors cursor-pointer ${
                mobileMoreOpen || navItems.slice(4).some((i) => i.isActive)
                  ? "text-[var(--sp-gold)] font-semibold"
                  : "text-[var(--sp-muted)] font-medium"
              }`}
            >
              <Menu className="w-[20px] h-[20px]" strokeWidth={1.85} />
              <span className="leading-none">More</span>
            </button>
          </nav>

          {/* Mobile "More" Overflow Sheet (Preserves all role-authorized destinations) */}
          {mobileMoreOpen && (
            <div
              className="sm:hidden fixed inset-0 z-[60] bg-black/65 backdrop-blur-[2px] flex items-end"
              onClick={() => setMobileMoreOpen(false)}
            >
              <div
                className="w-full rounded-t-[22px] border-t p-5 pb-[calc(24px+env(safe-area-inset-bottom))] max-h-[82vh] overflow-y-auto"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                  color: "var(--sp-ink)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-3 mb-3 border-b" style={{ borderColor: "var(--sp-line)" }}>
                  <span className="text-base font-bold">More destinations</span>
                  <button
                    type="button"
                    onClick={() => setMobileMoreOpen(false)}
                    aria-label="Close menu"
                    className="p-1.5 rounded-lg text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-1 text-sm">
                  {navItems.slice(4).map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMoreOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                      >
                        <Icon className="w-4 h-4 text-[var(--sp-gold)]" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                  <Link
                    href="/announcements"
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                  >
                    <Megaphone className="w-4 h-4 text-[var(--sp-gold)]" />
                    <span>Announcements</span>
                  </Link>
                  <Link
                    href="/certificates"
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                  >
                    <GraduationCap className="w-4 h-4 text-[var(--sp-gold)]" />
                    <span>{isStudent ? "My Certificates" : "Certificates Hub"}</span>
                  </Link>
                  <Link
                    href="/report"
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                  >
                    <FileText className="w-4 h-4 text-[var(--sp-gold)]" />
                    <span>{isStudent ? "Academic Transcript" : "Reports & Export"}</span>
                  </Link>
                  {!isStudent && (
                    <Link
                      href="/halls"
                      onClick={() => setMobileMoreOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                    >
                      <Calendar className="w-4 h-4 text-[var(--sp-gold)]" />
                      <span>Halls &amp; Timetables</span>
                    </Link>
                  )}
                  {isExec && (
                    <Link
                      href="/admin/students"
                      onClick={() => setMobileMoreOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                    >
                      <Shield className="w-4 h-4 text-[var(--sp-gold)]" />
                      <span>Student Admissions</span>
                    </Link>
                  )}
                  {isAdmin && (
                    <>
                      <Link
                        href="/admin/teams"
                        onClick={() => setMobileMoreOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                      >
                        <Users className="w-4 h-4 text-[var(--sp-gold)]" />
                        <span>Teams Structure</span>
                      </Link>
                      <Link
                        href="/admin/tracks"
                        onClick={() => setMobileMoreOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                      >
                        <Layers className="w-4 h-4 text-[var(--sp-gold)]" />
                        <span>Manage Tracks</span>
                      </Link>
                      <Link
                        href="/admin/leadership"
                        onClick={() => setMobileMoreOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                      >
                        <Trophy className="w-4 h-4 text-[var(--sp-gold)]" />
                        <span>Leadership Board</span>
                      </Link>
                    </>
                  )}
                  <Link
                    href="/"
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)]"
                  >
                    <Globe className="w-4 h-4 text-[var(--sp-muted)]" />
                    <span>Main Website</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      setSettingsModalOpen(true);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium hover:bg-[var(--sp-chip)] cursor-pointer text-left"
                  >
                    <Settings className="w-4 h-4 text-[var(--sp-muted)]" />
                    <span>Account Settings</span>
                  </button>
                  <div className="pt-2 mt-2 border-t" style={{ borderColor: "var(--sp-line)" }}>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-rose-500 dark:text-rose-400 hover:bg-rose-500/10 font-semibold cursor-pointer"
                    >
                      <span>Sign out</span>
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        

      {/* Account Settings & Credentials Modal */}
      {settingsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-6 max-w-sm w-full shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1E3A5F]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#E5A93C]/20 border border-[#E5A93C]/30 flex items-center justify-center text-[#E5A93C]">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white">Account Settings</h3>
                  <span className="text-[10px] text-[#8FA4BD]">Update phone number & password</span>
                </div>
              </div>
              <button
                onClick={() => setSettingsModalOpen(false)}
                className="p-1 rounded-lg text-[#8FA4BD] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {settingsError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{settingsError}</span>
              </div>
            )}

            {settingsSuccess && (
              <div className="mb-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{settingsSuccess}</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} autoComplete="off" className="space-y-3.5 text-xs">
              {/* Account Email (Strictly Locked / Read-Only) */}
              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#8FA4BD]" />
                    Academic Account Email
                  </span>
                  <span className="text-[10px] text-[#E5A93C] font-semibold flex items-center gap-1">
                    🔒 Locked by Academy
                  </span>
                </label>
                <input
                  type="email"
                  readOnly
                  disabled
                  value={user?.email || ""}
                  className="w-full bg-[#07172A]/70 border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-[#8FA4BD] cursor-not-allowed select-none font-mono"
                />
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#269CF0]" />
                  Mobile Phone Number
                </label>
                <input
                  type="tel"
                  autoComplete="off"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 01012345678"
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                />
              </div>

              {/* New Password (Optional) */}
              <div>
                <label className="block text-[#8FA4BD] font-bold mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#E5A93C]" />
                  New Password (optional)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Leave empty to keep current password"
                  className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                />
              </div>

              {/* Current Password & Confirm New Password (Shown only when entering a new password) */}
              {newPassword && (
                <>
                  <div>
                    <label className="block text-[#8FA4BD] font-bold mb-1 flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#269CF0]" />
                      Current Password (كلمة المرور الحالية) *
                    </label>
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password to confirm change"
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>

                  <div>
                    <label className="block text-[#8FA4BD] font-bold mb-1">Confirm New Password *</label>
                    <input
                      type="password"
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full bg-[#07172A] border border-[#1E3A5F] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#269CF0]"
                    />
                  </div>
                </>
              )}

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#1E3A5F]">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsModalOpen(false);
                    setCurrentPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                    setSettingsError(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-[#8FA4BD] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2 rounded-xl bg-[#269CF0] hover:bg-[#1E82CB] text-white text-xs font-black shadow-md cursor-pointer disabled:opacity-50"
                >
                  {savingSettings ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating Toast Message */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0D1D32] border border-[#269CF0] text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-2xl animate-fade-in flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#269CF0] animate-ping" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Quick Search Dialog Modal */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center pt-24 p-4">
          <div className="bg-[#0D1D32] border border-[#1E3A5F] rounded-3xl p-5 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#1E3A5F]">
              <div className="flex items-center gap-2 flex-1">
                <Search className="w-4 h-4 text-[#269CF0]" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Quick find pages, tasks, attendance..."
                  className="w-full bg-transparent text-sm text-[#F5F7FB] placeholder-[#8FA4BD] focus:outline-none"
                />
              </div>
              <button
                onClick={() => setSearchOpen(false)}
                className="p-1 rounded-lg text-[#8FA4BD] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="py-6 text-center text-xs text-[#8FA4BD]">
                  No matching sections found.
                </div>
              ) : (
                searchResults.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={idx}
                      href={item.href}
                      onClick={() => setSearchOpen(false)}
                      className="p-2.5 rounded-xl bg-[#07172A] hover:bg-[#10243C] border border-[#1E3A5F] flex items-center gap-3 text-xs font-bold text-[#F5F7FB] hover:text-[#48D5F5] transition-all"
                    >
                      <Icon className="w-4 h-4 text-[#269CF0]" />
                      <span>{item.title}</span>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
