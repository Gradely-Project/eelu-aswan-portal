"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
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
  Search,
  ChevronLeft,
  ChevronRight,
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

interface NavItem {
  name: string;
  href: string;
  icon: typeof LayoutDashboard;
  group: string;
  show?: boolean;
}

export default function Sidebar({
  userRole,
  mobileOpen: propMobileOpen,
  onClose: propOnClose,
}: SidebarProps) {
  const pathname = usePathname();
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menuQuery, setMenuQuery] = useState("");

  const [effectiveRole, setEffectiveRole] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("eelu_user_role");
      if (cached) return cached;
    }
    return userRole || "STUDENT";
  });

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

  const navigation: NavItem[] = useMemo(
    () => [
      {
        name: isStudent ? "Student Portal" : "Dashboard Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
        group: isStudent ? "Learning" : "Workspace",
      },
      {
        name: isStudent ? "My Lectures & Materials" : "Session Hubs",
        href: "/sessions",
        icon: Calendar,
        group: isStudent ? "Learning" : "Workspace",
      },
      {
        name: isStudent ? "Assignments & Submissions" : "Tasks & Assignments",
        href: "/tasks",
        icon: FileCheck2,
        group: isStudent ? "Learning" : "Workspace",
      },
      {
        name: isStudent ? "Attendance & Check-in" : "Classroom Attendance",
        href: "/attendance",
        icon: Users,
        group: isStudent ? "Learning" : "Workspace",
      },
      {
        name: "Campus Timetables & Hall Booking",
        href: "/halls",
        icon: Building2,
        group: "Workspace",
        show: !isStudent,
      },
      {
        name: isStudent ? "Track Leaderboard" : "Weighted Leaderboard",
        href: "/leaderboard",
        icon: Award,
        group: isStudent ? "Achievements" : "Performance",
      },
      {
        name: isStudent ? "My Certificates" : "Certificates Hub",
        href: "/certificates",
        icon: GraduationCap,
        group: isStudent ? "Achievements" : "Performance",
      },
      {
        name: isStudent
          ? "My Academic Transcript"
          : isInstructor
          ? "Track Performance Reports"
          : "Reports & Export Suite",
        href: "/report",
        icon: FileText,
        group: isStudent ? "Achievements" : "Performance",
        show: true,
      },
      {
        name: "Student Admissions & Suspension",
        href: "/admin/students",
        icon: UserCheck,
        group: "Administration",
        show: isExec,
      },
      {
        name: "Tracks & Team Structure",
        href: "/admin/teams",
        icon: Layers,
        group: "Administration",
        show: isAdmin,
      },
      {
        name: "Manage Tracks (Add/Delete)",
        href: "/admin/tracks",
        icon: Layers,
        group: "Administration",
        show: isAdmin,
      },
      {
        name: "Leadership Board",
        href: "/admin/leadership",
        icon: Crown,
        group: "Administration",
        show: isAdmin,
      },
    ],
    [isStudent, isInstructor, isExec, isAdmin]
  );

  const visibleNav = useMemo(() => {
    const q = menuQuery.trim().toLowerCase();
    return navigation.filter(
      (item) => item.show !== false && (!q || item.name.toLowerCase().includes(q))
    );
  }, [navigation, menuQuery]);

  const groupedNav = useMemo(() => {
    const groups: Array<{ label: string; items: NavItem[] }> = [];
    for (const item of visibleNav) {
      let existing = groups.find((g) => g.label === item.group);
      if (!existing) {
        existing = { label: item.group, items: [] };
        groups.push(existing);
      }
      existing.items.push(item);
    }
    return groups;
  }, [visibleNav]);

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

  // Students use the clean horizontal TopNav + mobile bottom navigation bar across all portal pages
  if (isStudent) {
    return null;
  }

  return (
    <>
      {isDrawerOpen && (
        <div
          onClick={handleClose}
          className="fixed inset-0 bg-black/65 backdrop-blur-[2px] z-40 lg:hidden"
        />
      )}

      <aside
        aria-label="Sidebar Navigation"
        className={`no-print select-none relative flex-shrink-0 flex flex-col border-r transition-[width] duration-200 ease-out
          bg-[#FFFFFF] dark:bg-[#071628] border-[#E4E7EB] dark:border-[#152D48]
          text-[#142B42] dark:text-[#F4F6F8]
          ${
            isDrawerOpen
              ? "fixed inset-y-0 left-0 top-0 h-screen w-[272px] max-w-[84vw] z-50 flex shadow-2xl"
              : `hidden lg:flex sticky top-16 h-[calc(100vh-4rem)] z-30 ${
                  isCollapsedDesktop ? "w-[78px]" : "w-[268px]"
                }`
          }
        `}
      >
        {/* Athar-Style Floating Circular Edge Collapse Handle (Desktop) */}
        {!isDrawerOpen && (
          <button
            type="button"
            onClick={toggleCollapse}
            title={isCollapsedDesktop ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={isCollapsedDesktop ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:flex items-center justify-center absolute top-1/2 -translate-y-1/2 -right-3.5 z-40 w-7 h-7 rounded-full bg-white dark:bg-[#0C1F38] border border-[#DCE3EC] dark:border-[#234163] text-[#5C6B7D] dark:text-[#9AABBC] hover:text-[#071628] dark:hover:text-[#E9AD35] hover:border-[#E9AD35] shadow-md transition-colors cursor-pointer"
          >
            {isCollapsedDesktop ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5" />
            )}
          </button>
        )}

        {/* Mobile Drawer Header */}
        {isDrawerOpen && (
          <div className="lg:hidden shrink-0 flex items-center justify-between border-b border-[#E4E7EB] dark:border-[#152D48] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo_icon.png"
                alt="EELU Aswan"
                className="w-8 h-8 rounded-lg bg-white p-1 border border-[#E4E7EB] object-contain"
              />
              <div>
                <span className="block text-sm font-bold text-[#142B42] dark:text-white leading-tight">
                  EELU Aswan
                </span>
                <span className="block text-[10px] font-medium text-[#B88214] dark:text-[#E9AD35]">
                  Student Branch
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-[#68798A] dark:text-[#9AABBC] hover:text-[#142B42] dark:hover:text-white hover:bg-[#F3F4F6] dark:hover:bg-[#0D2742] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Athar-Style Live Menu Search Box (Expanded Only) */}
        {!isCollapsedDesktop && (
          <div className="shrink-0 px-3 pt-3.5 pb-1">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[#68798A] dark:text-[#7F95AE] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder="Search menu..."
                className="w-full h-9 rounded-xl bg-[#F4F6F9] dark:bg-[#0B1E34] border border-[#E4E7EB] dark:border-[#183454] pl-8 pr-3 text-xs text-[#142B42] dark:text-white placeholder:text-[#68798A] dark:placeholder:text-[#7F95AE] focus:outline-none focus:border-[#E9AD35] transition-colors"
              />
            </div>
          </div>
        )}

        {/* GROUPED NAVIGATION MENU (Athar Pill + Circular Icon Badge Style) */}
        <div className="flex-1 min-h-0 overflow-y-auto sidebar-scroll-hidden px-3 py-3 space-y-4">
          {groupedNav.map((group) => (
            <div key={group.label}>
              {!isCollapsedDesktop && (
                <div className="px-3 mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#68798A] dark:text-[#7F95AE]">
                  {group.label}
                </div>
              )}

              <nav className="space-y-1">
                {group.items.map((item) => {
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
                      className={`group relative flex items-center transition-all duration-150 ${
                        isCollapsedDesktop
                          ? "justify-center h-11 w-11 mx-auto rounded-full"
                          : "min-h-[44px] px-2.5 py-2 gap-3 rounded-full"
                      } ${
                        isActive
                          ? "bg-[#E9AD35]/15 dark:bg-[#E9AD35]/14 border border-[#E9AD35]/40 text-[#9A6B0E] dark:text-[#F5C65C] font-semibold"
                          : "border border-transparent text-[#33475B] dark:text-[#CBD5E1] font-medium hover:bg-[#F3F5F7] dark:hover:bg-[#0C2139] hover:text-[#071628] dark:hover:text-white"
                      }`}
                    >
                      <span
                        className={`flex items-center justify-center shrink-0 rounded-full transition-colors ${
                          isActive
                            ? "w-7 h-7 bg-[#E9AD35] text-[#071628] shadow-sm"
                            : "w-7 h-7 text-[#68798A] dark:text-[#8FA3B8] group-hover:text-[#071628] dark:group-hover:text-white"
                        }`}
                      >
                        <Icon
                          className="w-[16px] h-[16px]"
                          strokeWidth={isActive ? 2.2 : 1.75}
                          aria-hidden="true"
                        />
                      </span>

                      {!isCollapsedDesktop && (
                        <span className="text-[13px] leading-tight whitespace-normal break-words pr-1">
                          {item.name}
                        </span>
                      )}

                      {isCollapsedDesktop && (
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-full ml-3 z-50 whitespace-nowrap rounded-lg bg-[#061525] border border-[#1D3A5C] px-2.5 py-1.5 text-xs font-medium text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          {item.name}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* OFFICIAL BRANCH SUPERVISOR CARD (Fixed at bottom) */}
        <div className="shrink-0 border-t border-[#E4E7EB] dark:border-[#152D48] p-2.5">
          {isCollapsedDesktop ? (
            <div
              title={`${supervisor.name} — Branch Supervisor (${academicPosition})`}
              className="relative mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#071A2B] border border-[#E9AD35]/45 text-[11px] font-bold text-[#E9AD35]"
            >
              {supervisorInitials}
              <span
                className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#071628]"
                aria-label="Active"
              />
            </div>
          ) : (
            <div className="dark-preserve relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B223B] via-[#081A2E] to-[#061322] border border-[#E9AD35]/30 p-3">
              <span
                className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-[#E9AD35] via-[#F5C65C] to-transparent"
                aria-hidden="true"
              />
              <img
                src="/redesign/aswan-skyline.png"
                alt=""
                aria-hidden="true"
                className="pointer-events-none select-none absolute -bottom-1 right-0 w-32 opacity-15 object-contain"
              />

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-block text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#E9AD35] mb-0.5">
                    Branch Supervisor
                  </span>
                  <h4 className="text-[13.5px] font-bold text-white leading-snug whitespace-normal break-words">
                    {supervisor.name}
                  </h4>
                  <p className="text-[11px] font-medium text-[#A8BDD4] leading-snug mt-0.5">
                    {academicPosition}
                  </p>
                </div>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowEditSupervisorModal(true)}
                    title="Edit Branch Supervisor Information"
                    aria-label="Edit Branch Supervisor Information"
                    className="p-1.5 rounded-lg text-[#9AABBC] hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="relative z-10 mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium text-[#9AABBC] leading-tight">
                  EELU Aswan Student Branch
                </span>
                <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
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
