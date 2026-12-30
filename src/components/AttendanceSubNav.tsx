"use client";

import { useState } from "react";
import Link from "next/link";
import { UserCheck, CalendarRange, ChevronDown, Check, X } from "lucide-react";

interface AttendanceSubNavProps {
  active: "classroom" | "halls";
}

/**
 * Shared two-destination Attendance switcher directly below the banner
 * matching Screens 04, 06, and 14.
 */
export default function AttendanceSubNav({ active }: AttendanceSubNavProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = [
    {
      key: "classroom" as const,
      label: "Classroom attendance",
      href: "/attendance",
      icon: UserCheck,
    },
    {
      key: "halls" as const,
      label: "Halls & timetables",
      href: "/halls",
      icon: CalendarRange,
    },
  ];

  const current = items.find((i) => i.key === active) || items[0];
  const CurrentIcon = current.icon;

  return (
    <>
      {/* Desktop & Tablet High-Visibility Segmented Destination Switcher */}
      <nav
        aria-label="Attendance sections"
        className="hidden sm:inline-flex items-center p-1.5 rounded-[14px] border-2 gap-1.5 shadow-sm"
        style={{
          backgroundColor: "var(--sp-panel)",
          borderColor: "rgba(255, 190, 56, 0.35)",
        }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isCurrent = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={isCurrent ? "page" : undefined}
              className={`min-h-[42px] px-5 rounded-[10px] inline-flex items-center gap-2.5 text-[14.5px] whitespace-nowrap transition-all border ${
                isCurrent
                  ? "font-extrabold shadow-sm"
                  : "font-semibold text-[var(--sp-ink)]/80 hover:text-[var(--sp-ink)] border-transparent hover:bg-black/5 dark:hover:bg-white/5"
              }`}
              style={
                isCurrent
                  ? {
                      backgroundColor: "#FFBE38",
                      borderColor: "#FFBE38",
                      color: "#061321",
                    }
                  : undefined
              }
            >
              <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Mobile Section Switcher Trigger + Sheet (Screen 14) */}
      <div className="sm:hidden w-full">
        <button
          type="button"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="w-full min-h-[46px] px-4 rounded-[12px] border flex items-center justify-between gap-2 text-[15px] font-semibold cursor-pointer"
          style={{
            backgroundColor: "var(--sp-panel)",
            borderColor: "var(--sp-line)",
            color: "var(--sp-ink)",
          }}
        >
          <span className="inline-flex items-center gap-2.5">
            <CurrentIcon className="w-[18px] h-[18px] text-[#946000] dark:text-[#FFBE38]" />
            <span>{current.label}</span>
          </span>
          <ChevronDown className="w-4 h-4 text-[var(--sp-muted)]" />
        </button>

        {mobileOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Attendance section switcher"
            className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-[2px] flex items-end"
            onClick={() => setMobileOpen(false)}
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
                <h3 className="text-[18px] font-bold">Attendance</h3>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-muted)] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {items.map((item) => {
                const Icon = item.icon;
                const isCurrent = item.key === active;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[11px] flex items-center justify-between gap-3 border"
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
                        className={`w-[18px] h-[18px] ${
                          isCurrent ? "text-[#946000] dark:text-[#FFBE38]" : "text-[var(--sp-muted)]"
                        }`}
                      />
                      <span
                        className={`text-[15px] ${
                          isCurrent
                            ? "font-semibold text-[#946000] dark:text-[#FFBE38]"
                            : "font-medium"
                        }`}
                      >
                        {item.label}
                      </span>
                    </span>
                    {isCurrent && <Check className="w-4 h-4 text-[#946000] dark:text-[#FFBE38]" />}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
