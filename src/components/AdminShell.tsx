"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  UserCheck,
  Users,
  Layers,
  Network,
  Award,
  ChevronDown,
  Check,
  X,
} from "lucide-react";

export type AdminSectionKey =
  | "admissions"
  | "certificates"
  | "teams"
  | "tracks"
  | "leadership";

interface AdminShellProps {
  active: AdminSectionKey;
  userRole?: string | null;
  children: ReactNode;
}

/**
 * Shared Administration local navigation rail (245px desktop, bottom sheet on mobile)
 * matching Screens 07, 08, 09, 10, and 13.
 * Renders only destinations permitted for the viewer's actual role.
 */
export default function AdminShell({
  active,
  userRole,
  children,
}: AdminShellProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const isAdmin = userRole === "ADMIN";
  const isExec =
    userRole === "ADMIN" ||
    userRole === "CHAIR_PERSON" ||
    userRole === "VICE_CHAIR";

  const allItems: Array<{
    key: AdminSectionKey;
    label: string;
    href: string;
    icon: typeof UserCheck;
    show: boolean;
  }> = [
    {
      key: "admissions",
      label: "Admissions",
      href: "/admin/students",
      icon: UserCheck,
      show: isExec,
    },
    {
      key: "certificates",
      label: "Certificates",
      href: "/certificates",
      icon: Award,
      show: isExec,
    },
    {
      key: "teams",
      label: "Teams",
      href: "/admin/teams",
      icon: Users,
      show: isAdmin,
    },
    {
      key: "tracks",
      label: "Manage tracks",
      href: "/admin/tracks",
      icon: Layers,
      show: isAdmin,
    },
    {
      key: "leadership",
      label: "Leadership board",
      href: "/admin/leadership",
      icon: Network,
      show: isAdmin,
    },
  ];
  const items = allItems.filter((i) => i.show);

  const activeItem = items.find((i) => i.key === active) || items[0];
  const ActiveIcon = activeItem?.icon || UserCheck;

  // If viewer only has 1 permitted destination (e.g. Instructor subview), render cleanly without rail clutter
  if (items.length <= 1) {
    return <div className="min-w-0 w-full">{children}</div>;
  }

  return (
    <div className="w-full">
      {/* Mobile Admin Destination Switcher (Screen 13) */}
      <div className="lg:hidden mb-5">
        <button
          type="button"
          aria-expanded={sheetOpen}
          aria-haspopup="dialog"
          onClick={() => setSheetOpen(true)}
          className="w-full min-h-[46px] px-4 rounded-[12px] border flex items-center justify-between gap-3 text-[15px] font-semibold transition-colors hover:border-[#FFBE38] cursor-pointer"
          style={{
            backgroundColor: "var(--sp-panel)",
            borderColor: "var(--sp-line)",
            color: "var(--sp-ink)",
          }}
        >
          <span className="inline-flex items-center gap-2.5 min-w-0">
            <ActiveIcon className="w-[18px] h-[18px] text-[#946000] dark:text-[#FFBE38] shrink-0" />
            <span className="truncate">{activeItem?.label}</span>
          </span>
          <ChevronDown className="w-4 h-4 text-[var(--sp-muted)] shrink-0" />
        </button>

        {sheetOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Administration sections"
            className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-[2px] flex items-end"
            onClick={() => setSheetOpen(false)}
          >
            <div
              className="w-full rounded-t-[20px] border-t p-5 pb-[calc(24px+env(safe-area-inset-bottom))] space-y-2 shadow-2xl"
              style={{
                backgroundColor: "var(--sp-panel)",
                borderColor: "var(--sp-line)",
                color: "var(--sp-ink)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2">
                <h3 className="text-[18px] font-bold">Administration</h3>
                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  aria-label="Close administration switcher"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav aria-label="Administration navigation" className="space-y-1.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isCurrent = item.key === active;
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      aria-current={isCurrent ? "page" : undefined}
                      onClick={() => setSheetOpen(false)}
                      className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[11px] flex items-center justify-between gap-3 border transition-colors"
                      style={
                        isCurrent
                          ? {
                              backgroundColor: "var(--sp-chip)",
                              borderColor: "rgba(255, 190, 56, 0.45)",
                              boxShadow: "inset 3px 0 0 #FFBE38",
                            }
                          : { borderColor: "transparent" }
                      }
                    >
                      <span className="inline-flex items-center gap-3">
                        <Icon
                          className={`w-[19px] h-[19px] shrink-0 ${
                            isCurrent
                              ? "text-[#946000] dark:text-[#FFBE38]"
                              : "text-[var(--sp-muted)]"
                          }`}
                        />
                        <span
                          className={`text-[15px] ${
                            isCurrent
                              ? "font-semibold text-[#946000] dark:text-[#FFBE38]"
                              : "font-medium text-[var(--sp-ink)]"
                          }`}
                        >
                          {item.label}
                        </span>
                      </span>
                      {isCurrent && (
                        <Check className="w-4 h-4 text-[#946000] dark:text-[#FFBE38]" />
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        )}
      </div>

      {/* Desktop 245px Rail + 32px Gap + Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-[245px_minmax(0,1fr)] gap-8 items-start">
        <aside
          aria-label="Administration navigation"
          className="hidden lg:block sticky top-[104px] rounded-[15px] border p-3.5"
          style={{
            backgroundColor: "var(--sp-panel)",
            borderColor: "var(--sp-line)",
          }}
        >
          <p className="px-3 pt-1 pb-2.5 text-[11px] font-bold uppercase tracking-[1.6px] text-[var(--sp-muted)]">
            Administration
          </p>
          <nav className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              const isCurrent = item.key === active;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`min-h-[44px] px-3 py-2.5 rounded-[10px] flex items-center gap-3 text-[14.5px] transition-colors border ${
                    isCurrent
                      ? "font-semibold text-[#946000] dark:text-[#FFBE38]"
                      : "font-medium text-[var(--sp-muted)] hover:text-[var(--sp-ink)] border-transparent hover:bg-white/[0.03]"
                  }`}
                  style={
                    isCurrent
                      ? {
                          backgroundColor: "var(--sp-chip)",
                          borderColor: "rgba(255, 190, 56, 0.35)",
                          boxShadow: "inset 3px 0 0 #FFBE38",
                        }
                      : undefined
                  }
                >
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isCurrent
                        ? "text-[#946000] dark:text-[#FFBE38]"
                        : "text-[var(--sp-muted)]"
                    }`}
                    strokeWidth={1.9}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 w-full">{children}</div>
      </div>
    </div>
  );
}
