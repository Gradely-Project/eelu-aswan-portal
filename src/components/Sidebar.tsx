"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Calendar,
  FileCheck2,
  Users,
  Award,
  FileText,
  UserCheck,
  Layers,
  Crown,
  GraduationCap,
  ShieldCheck,
  Building2,
  Edit2,
  X,
  CheckCircle2,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

interface SidebarProps {
  userRole?: string;
  mobileOpen?: boolean;
  onClose?: () => void;
}

interface SupervisorInfo {
  name: string;
  title: string;
  phone?: string;
  email?: string;
  linkedin: string;
  statusBadge: string;
}

export default function Sidebar({
  userRole,
  mobileOpen: propMobileOpen,
  onClose: propOnClose,
}: SidebarProps) {
  const pathname = usePathname();
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [effectiveRole, setEffectiveRole] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("eelu_user_role");
      if (cached) return cached;
    }
    return userRole || "STUDENT";
  });

  // Official Fixed Branch Supervisor Information (consistent for all users; editable only by Main Admin)
  const [supervisor, setSupervisor] = useState<SupervisorInfo>(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("eelu_supervisor_card");
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch {}
      }
    }
    return {
      name: "Abdelrahman Mahmoud",
      title: "Teaching Assistant",
      phone: "01126575146",
      email: "amhmooudsaber@eelu.edu.eg",
      linkedin: "https://www.linkedin.com/in/abdelrahman-mahmoud-6912801a0",
      statusBadge: "Active",
    };
  });

  // Edit Modal State for Main Admin
  const [showEditSupervisorModal, setShowEditSupervisorModal] = useState(false);
  const [editName, setEditName] = useState(supervisor.name);
  const [editTitle, setEditTitle] = useState(supervisor.title);
  const [editPhone, setEditPhone] = useState(supervisor.phone || "");
  const [editEmail, setEditEmail] = useState(supervisor.email || "");
  const [editLinkedin, setEditLinkedin] = useState(supervisor.linkedin);
  const [savingSupervisor, setSavingSupervisor] = useState(false);
  const [supervisorSavedMsg, setSupervisorSavedMsg] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedCollapsed = localStorage.getItem("eelu_sidebar_collapsed");
      if (savedCollapsed === "true") setCollapsed(true);
    }
  }, []);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("eelu_sidebar_collapsed", String(next));
      }
      return next;
    });
  };

  useEffect(() => {
    if (userRole) {
      setEffectiveRole(userRole);
      if (typeof window !== "undefined") {
        localStorage.setItem("eelu_user_role", userRole);
      }
    } else if (typeof window !== "undefined") {
      const cached = localStorage.getItem("eelu_user_role");
      if (cached) setEffectiveRole(cached);
    }
  }, [userRole]);

  // Fetch Official Branch Supervisor Info
  useEffect(() => {
    fetch("/api/admin/supervisor-info", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.info) {
          setSupervisor(data.info);
          if (typeof window !== "undefined") {
            localStorage.setItem("eelu_supervisor_card", JSON.stringify(data.info));
          }
          setEditName(data.info.name || "Abdelrahman Mahmoud");
          setEditTitle(data.info.title || "Teaching Assistant");
          setEditPhone(data.info.phone || "");
          setEditEmail(data.info.email || "");
          setEditLinkedin(
            data.info.linkedin || "https://www.linkedin.com/in/abdelrahman-mahmoud-6912801a0"
          );
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleToggle = () => setInternalMobileOpen((prev) => !prev);
    const handleClose = () => setInternalMobileOpen(false);

    window.addEventListener("toggle-mobile-sidebar", handleToggle);
    window.addEventListener("close-mobile-sidebar", handleClose);

    return () => {
      window.removeEventListener("toggle-mobile-sidebar", handleToggle);
      window.removeEventListener("close-mobile-sidebar", handleClose);
    };
  }, []);

  const isDrawerOpen = propMobileOpen !== undefined ? propMobileOpen : internalMobileOpen;
  const handleClose = () => {
    setInternalMobileOpen(false);
    if (propOnClose) propOnClose();
  };

  const isAdmin = effectiveRole === "ADMIN";
  const isExec = isAdmin || effectiveRole === "CHAIR_PERSON" || effectiveRole === "VICE_CHAIR";
  const isInstructor = effectiveRole === "INSTRUCTOR";
  const isStudent = effectiveRole === "STUDENT";

  const handleSaveSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSupervisor(true);
    try {
      const res = await fetch("/api/admin/supervisor-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          title: editTitle,
          phone: editPhone,
          email: editEmail,
          linkedin: editLinkedin,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSupervisor(data.info);
        if (typeof window !== "undefined") {
          localStorage.setItem("eelu_supervisor_card", JSON.stringify(data.info));
        }
        setSupervisorSavedMsg(true);
        setTimeout(() => {
          setSupervisorSavedMsg(false);
          setShowEditSupervisorModal(false);
        }, 800);
      } else {
        alert(data.error || "Failed to update supervisor info.");
      }
    } catch {
      alert("Network error.");
    } finally {
      setSavingSupervisor(false);
    }
  };

  // Preserves 100% of existing routes, ordering, and exact RBAC visibility rules
  const navigation = [
    {
      name: isStudent ? "Student Portal" : "Dashboard Overview",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: isStudent ? "My Lectures & Materials" : "Session Hubs",
      href: "/sessions",
      icon: Calendar,
    },
    {
      name: isStudent ? "Assignments & Submissions" : "Tasks & Assignments",
      href: "/tasks",
      icon: FileCheck2,
    },
    {
      name: isStudent ? "Attendance & Check-in" : "Classroom Attendance",
      href: "/attendance",
      icon: Users,
    },
    {
      name: "Campus Timetables & Hall Booking",
      href: "/halls",
      icon: Building2,
      show: !isStudent,
    },
    {
      name: isStudent ? "Track Leaderboard" : "Weighted Leaderboard",
      href: "/leaderboard",
      icon: Award,
    },
    {
      name: isStudent ? "My Certificates" : "Certificates Hub",
      href: "/certificates",
      icon: GraduationCap,
    },
    {
      name: isStudent
        ? "My Academic Transcript"
        : isInstructor
        ? "Track Performance Reports"
        : "Reports & Export Suite",
      href: "/report",
      icon: FileText,
      show: true,
    },
    {
      name: "Student Admissions & Suspension",
      href: "/admin/students",
      icon: UserCheck,
      show: isExec,
    },
    {
      name: "Tracks & Team Structure",
      href: "/admin/teams",
      icon: Layers,
      show: isAdmin,
    },
    {
      name: "Manage Tracks (Add/Delete)",
      href: "/admin/tracks",
      icon: Layers,
      show: isAdmin,
    },
    {
      name: "Leadership Board",
      href: "/admin/leadership",
      icon: Crown,
      show: isAdmin,
    },
  ];

  // Clean academic title (avoid duplicating "Branch Supervisor" if already shown as Official Role)
  const academicPosition = supervisor.title
    ? supervisor.title.replace(/\s*&\s*Branch Supervisor/i, "").trim() || "Teaching Assistant"
    : "Teaching Assistant";

  const supervisorInitials = supervisor.name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const isCollapsedDesktop = collapsed && !isDrawerOpen;

  return (
    <>
      {/* Mobile Backdrop */}
      {isDrawerOpen && (
        <div
          onClick={handleClose}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
        />
      )}

      <aside
        aria-label="Sidebar Navigation"
        className={`no-print select-none flex-shrink-0 flex flex-col border-r transition-[width] duration-200 ease-out
          bg-[#F7F7F3] dark:bg-[#071A2B] border-[#E2E1D9] dark:border-[#132E4A]
          text-[#071A2B] dark:text-white
          ${
            isDrawerOpen
              ? "fixed inset-y-0 left-0 top-0 h-screen w-[296px] z-50 flex shadow-2xl"
              : `hidden lg:flex sticky top-16 h-[calc(100vh-4rem)] z-30 ${
                  isCollapsedDesktop ? "w-[80px]" : "w-[296px]"
                }`
          }
        `}
      >
        {/* SECTION 1: BRANDING HEADER + COLLAPSE TOGGLE */}
        <div
          className={`shrink-0 flex items-center border-b border-[#E2E1D9] dark:border-[#132E4A] px-4 py-4 ${
            isCollapsedDesktop ? "justify-center flex-col gap-2.5" : "justify-between gap-3"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={handleClose}
            className="flex items-center gap-3 min-w-0 group"
            title="EELU Aswan Student Branch"
          >
            <div className="w-10 h-10 rounded-[10px] bg-white p-1.5 border border-[#E2E1D9] dark:border-white/15 flex items-center justify-center shrink-0">
              <img
                src="/logo_icon.png"
                alt="EELU Aswan Student Branch Logo"
                className="w-full h-full object-contain"
              />
            </div>
            {!isCollapsedDesktop && (
              <div className="min-w-0">
                <span className="block text-[15px] font-bold tracking-tight text-[#071A2B] dark:text-white leading-tight">
                  EELU Aswan
                </span>
                <span className="block text-[11px] font-medium text-[#5A6D82] dark:text-[#8FA3B8] leading-tight mt-0.5">
                  Student Branch
                </span>
              </div>
            )}
          </Link>

          {/* Mobile Close Button */}
          {isDrawerOpen ? (
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-lg text-[#5A6D82] dark:text-[#8FA3B8] hover:text-[#071A2B] dark:hover:text-white hover:bg-[#EAEAE3] dark:hover:bg-[#0D2742] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            /* Desktop Collapse / Expand Toggle */
            <button
              type="button"
              onClick={toggleCollapse}
              title={isCollapsedDesktop ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={isCollapsedDesktop ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#5A6D82] dark:text-[#8FA3B8] hover:text-[#071A2B] dark:hover:text-white hover:bg-[#EAEAE3] dark:hover:bg-[#0D2742] transition-colors cursor-pointer shrink-0"
            >
              {isCollapsedDesktop ? (
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
          )}
        </div>

        {/* SECTION 2: NAVIGATION MENU */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          {!isCollapsedDesktop && (
            <div className="px-3 mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B88214] dark:text-[#E9AD35]">
              {isAdmin
                ? "System Administration"
                : isExec
                ? "Executive Portal"
                : isInstructor
                ? "Track Management"
                : "Academic Menu"}
            </div>
          )}

          <nav className="space-y-1.5">
            {navigation
              .filter((item) => item.show !== false)
              .map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={handleClose}
                    title={isCollapsedDesktop ? item.name : undefined}
                    className={`group relative flex items-center rounded-[10px] transition-colors duration-150 ${
                      isCollapsedDesktop
                        ? "justify-center h-12 w-12 mx-auto"
                        : "min-h-[48px] px-3.5 py-2.5 gap-3"
                    } ${
                      isActive
                        ? "bg-[#E9AD35] text-[#071A2B] font-semibold"
                        : "text-[#33475B] dark:text-[#CBD5E1] font-medium hover:bg-[#EAEAE3] dark:hover:bg-[#0D2742] hover:text-[#071A2B] dark:hover:text-white"
                    }`}
                  >
                    {/* Crisp Vertical Active Indicator */}
                    {isActive && !isCollapsedDesktop && (
                      <span
                        className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#071A2B]"
                        aria-hidden="true"
                      />
                    )}

                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                        isActive
                          ? "text-[#071A2B]"
                          : "text-[#5A6D82] dark:text-[#8FA3B8] group-hover:text-[#071A2B] dark:group-hover:text-[#F5C65C]"
                      }`}
                      strokeWidth={isActive ? 2.1 : 1.75}
                      aria-hidden="true"
                    />

                    {!isCollapsedDesktop && (
                      <span className="text-[13.5px] leading-snug whitespace-normal break-words">
                        {item.name}
                      </span>
                    )}

                    {/* Hover Tooltip when Collapsed */}
                    {isCollapsedDesktop && (
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute left-full ml-3 z-50 whitespace-nowrap rounded-lg bg-[#061525] border border-[#1D3A5C] px-3 py-1.5 text-xs font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                      >
                        {item.name}
                      </span>
                    )}
                  </Link>
                );
              })}
          </nav>
        </div>

        {/* SECTION 3: OFFICIAL BRANCH SUPERVISOR INFORMATION (Fixed across all users — NOT a User Profile) */}
        <div className="shrink-0 border-t border-[#E2E1D9] dark:border-[#132E4A] p-3.5">
          {isCollapsedDesktop ? (
            <div
              title={`${supervisor.name} — Branch Supervisor (${academicPosition})`}
              className="relative mx-auto flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#ECECE5] dark:bg-[#0D2742] border border-[#DBD9CE] dark:border-[#1A395B] text-xs font-bold text-[#071A2B] dark:text-[#E9AD35]"
            >
              {supervisorInitials}
              <span
                className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[#F7F7F3] dark:ring-[#071A2B]"
                aria-label="Active"
              />
            </div>
          ) : (
            <div className="rounded-[12px] bg-[#EFEFE9] dark:bg-[#0D2742] border border-[#DFDDD4] dark:border-[#183656] p-3.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-[10px] bg-[#071A2B] dark:bg-[#061525] border border-[#183656] text-[#E9AD35] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {supervisorInitials}
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-[14px] font-bold text-[#071A2B] dark:text-white leading-snug whitespace-normal break-words">
                      {supervisor.name}
                    </h4>
                    <p className="text-[12px] font-semibold text-[#B88214] dark:text-[#E9AD35] leading-snug mt-0.5">
                      Branch Supervisor
                    </p>
                    <p className="text-[11.5px] font-medium text-[#5A6D82] dark:text-[#8FA3B8] leading-snug mt-0.5">
                      {academicPosition}
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowEditSupervisorModal(true)}
                    title="Edit Branch Supervisor Information"
                    aria-label="Edit Branch Supervisor Information"
                    className="p-1.5 rounded-lg text-[#5A6D82] dark:text-[#8FA3B8] hover:text-[#071A2B] dark:hover:text-white hover:bg-[#E2E1D9] dark:hover:bg-[#061525] transition-colors cursor-pointer shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#DFDDD4] dark:border-[#183656] flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#475569] dark:text-[#8FA3B8] leading-tight">
                  EELU Aswan Student Branch
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  Active
                </span>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Admin Supervisor Edit Modal (Preserved Intact) */}
      {showEditSupervisorModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0D2742] border border-[#E2E1D9] dark:border-[#183656] rounded-2xl p-6 max-w-md w-full shadow-xl relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E1D9] dark:border-[#183656]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#E9AD35]/15 text-[#B88214] dark:text-[#E9AD35] border border-[#E9AD35]/30 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#071A2B] dark:text-white">
                    Edit Branch Supervisor Information
                  </h3>
                  <span className="text-[11px] text-[#5A6D82] dark:text-[#8FA3B8]">
                    Updates the official supervisor card across all pages
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEditSupervisorModal(false)}
                className="p-1 rounded-lg text-[#5A6D82] dark:text-[#8FA3B8] hover:text-[#071A2B] dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {supervisorSavedMsg && (
              <div className="mb-3 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Supervisor information updated successfully.</span>
              </div>
            )}

            <form onSubmit={handleSaveSupervisor} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#475569] dark:text-[#8FA3B8] font-semibold mb-1">
                  Supervisor Name *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-[#F7F7F3] dark:bg-[#071A2B] border border-[#DFDDD4] dark:border-[#183656] rounded-lg px-3 py-2 text-xs text-[#071A2B] dark:text-white focus:outline-none focus:border-[#E9AD35]"
                />
              </div>

              <div>
                <label className="block text-[#475569] dark:text-[#8FA3B8] font-semibold mb-1">
                  Academic Position *
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-[#F7F7F3] dark:bg-[#071A2B] border border-[#DFDDD4] dark:border-[#183656] rounded-lg px-3 py-2 text-xs text-[#071A2B] dark:text-white focus:outline-none focus:border-[#E9AD35]"
                />
              </div>

              <div>
                <label className="block text-[#475569] dark:text-[#8FA3B8] font-semibold mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  placeholder="e.g. +20 100 123 4567"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full bg-[#F7F7F3] dark:bg-[#071A2B] border border-[#DFDDD4] dark:border-[#183656] rounded-lg px-3 py-2 text-xs text-[#071A2B] dark:text-white focus:outline-none focus:border-[#E9AD35]"
                />
              </div>

              <div>
                <label className="block text-[#475569] dark:text-[#8FA3B8] font-semibold mb-1">
                  Official Email Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. abdelrahman@branch.eelu.edu.eg"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full bg-[#F7F7F3] dark:bg-[#071A2B] border border-[#DFDDD4] dark:border-[#183656] rounded-lg px-3 py-2 text-xs text-[#071A2B] dark:text-white focus:outline-none focus:border-[#E9AD35]"
                />
              </div>

              <div>
                <label className="block text-[#475569] dark:text-[#8FA3B8] font-semibold mb-1">
                  LinkedIn Profile URL
                </label>
                <input
                  type="url"
                  placeholder="https://www.linkedin.com/in/..."
                  value={editLinkedin}
                  onChange={(e) => setEditLinkedin(e.target.value)}
                  className="w-full bg-[#F7F7F3] dark:bg-[#071A2B] border border-[#DFDDD4] dark:border-[#183656] rounded-lg px-3 py-2 text-xs text-[#071A2B] dark:text-white focus:outline-none focus:border-[#E9AD35]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-[#E2E1D9] dark:border-[#183656]">
                <button
                  type="button"
                  onClick={() => setShowEditSupervisorModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-[#5A6D82] dark:text-[#8FA3B8] hover:text-[#071A2B] dark:hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSupervisor}
                  className="px-5 py-2 rounded-lg bg-[#E9AD35] hover:bg-[#F5C65C] text-[#071A2B] text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingSupervisor ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
