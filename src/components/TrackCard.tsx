"use client";

import Link from "next/link";
import { ArrowRight, Clock, Cpu, Shield, Megaphone, Code, Globe } from "lucide-react";

export interface TrackCardProps {
  id?: string;
  name: string;
  description: string;
  duration: string;
  tag?: string;
  colSpanClass?: string;
}

type TrackVariant = "ai" | "cyber" | "marketing" | "programming" | "web";

function resolveTrackVariant(name: string): TrackVariant {
  const lower = name.toLowerCase();
  if (lower.includes("artificial") || lower.includes("ai") || lower.includes("intelligence")) return "ai";
  if (lower.includes("cyber") || lower.includes("security")) return "cyber";
  if (lower.includes("marketing")) return "marketing";
  if (lower.includes("programming") || lower.includes("code") || lower.includes("software")) return "programming";
  return "web";
}

function isArabicText(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

const VARIANT_CONFIG: Record<
  TrackVariant,
  {
    Icon: typeof Cpu;
    defaultBadge: string;
    cardHover: string;
    iconBox: string;
    title: string;
    badge: string;
    button: string;
    focusRing: string;
  }
> = {
  ai: {
    Icon: Cpu,
    defaultBadge: "Featured",
    cardHover: "hover:border-amber-400/50 hover:shadow-amber-500/5",
    iconBox:
      "bg-amber-500/10 border-amber-500/25 text-amber-600 dark:bg-amber-400/10 dark:border-amber-400/25 dark:text-amber-400",
    title: "text-amber-700 dark:text-amber-400",
    badge:
      "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:bg-amber-400/10 dark:border-amber-400/30 dark:text-amber-300",
    button:
      "bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-[#07172A] dark:bg-amber-400 dark:hover:bg-amber-300 dark:active:bg-amber-500 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-amber-400",
  },
  cyber: {
    Icon: Shield,
    defaultBadge: "Popular",
    cardHover: "hover:border-sky-400/50 hover:shadow-sky-500/5",
    iconBox:
      "bg-sky-500/10 border-sky-500/25 text-sky-600 dark:bg-sky-400/10 dark:border-sky-400/25 dark:text-sky-400",
    title: "text-sky-700 dark:text-sky-400",
    badge:
      "bg-sky-500/10 border-sky-500/30 text-sky-700 dark:bg-sky-400/10 dark:border-sky-400/30 dark:text-sky-300",
    button:
      "bg-[#1D6FB8] hover:bg-[#1961A3] active:bg-[#15548D] text-white dark:bg-[#38BDF8] dark:hover:bg-sky-300 dark:active:bg-sky-400 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-sky-400",
  },
  marketing: {
    Icon: Megaphone,
    defaultBadge: "Open Now",
    cardHover: "hover:border-emerald-400/50 hover:shadow-emerald-500/5",
    iconBox:
      "bg-emerald-500/10 border-emerald-500/25 text-emerald-600 dark:bg-emerald-400/10 dark:border-emerald-400/25 dark:text-emerald-400",
    title: "text-emerald-700 dark:text-emerald-400",
    badge:
      "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:bg-emerald-400/10 dark:border-emerald-400/30 dark:text-emerald-300",
    button:
      "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:active:bg-emerald-500 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-emerald-400",
  },
  programming: {
    Icon: Code,
    defaultBadge: "Core Track",
    cardHover: "hover:border-rose-400/50 hover:shadow-rose-500/5",
    iconBox:
      "bg-rose-500/10 border-rose-500/25 text-rose-600 dark:bg-rose-400/10 dark:border-rose-400/25 dark:text-rose-400",
    title: "text-rose-700 dark:text-rose-400",
    badge:
      "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:bg-rose-400/10 dark:border-rose-400/30 dark:text-rose-300",
    button:
      "bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white dark:bg-rose-400 dark:hover:bg-rose-300 dark:active:bg-rose-500 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-rose-400",
  },
  web: {
    Icon: Globe,
    defaultBadge: "Executive",
    cardHover: "hover:border-indigo-400/50 hover:shadow-indigo-500/5",
    iconBox:
      "bg-indigo-500/10 border-indigo-500/25 text-indigo-600 dark:bg-indigo-400/10 dark:border-indigo-400/25 dark:text-indigo-400",
    title: "text-indigo-700 dark:text-indigo-400",
    badge:
      "bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:bg-indigo-400/10 dark:border-indigo-400/30 dark:text-indigo-300",
    button:
      "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white dark:bg-indigo-400 dark:hover:bg-indigo-300 dark:active:bg-indigo-500 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-indigo-400",
  },
};

export default function TrackCard({
  name,
  description,
  duration,
  tag,
  colSpanClass = "lg:col-span-2",
}: TrackCardProps) {
  const variant = resolveTrackVariant(name);
  const config = VARIANT_CONFIG[variant];
  const { Icon } = config;
  const arabic = isArabicText(description);
  const badgeLabel = tag || config.defaultBadge;

  return (
    <article
      className={`${colSpanClass} ${config.cardHover} group flex h-full flex-col justify-between rounded-2xl border border-[#E2D7C3] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-[#1E3A5F] dark:bg-[#0D1D32] motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      <div>
        {/* A. Top Section: Compact Icon Container (left) + Subtle Pill Badge (right) */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${config.iconBox}`}
          >
            <Icon className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
          </div>

          {badgeLabel && (
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${config.badge}`}
            >
              {badgeLabel}
            </span>
          )}
        </div>

        {/* B. Track Title */}
        <h3 className={`mb-2.5 text-xl font-bold tracking-tight leading-snug ${config.title}`}>
          {name}
        </h3>

        {/* C. Track Description */}
        <p
          dir={arabic ? "rtl" : "ltr"}
          lang={arabic ? "ar" : "en"}
          className={`min-h-[2.75rem] text-xs sm:text-[13px] leading-relaxed text-[#475569] dark:text-[#9FB3C8] ${
            arabic ? "text-right font-medium" : "text-left"
          }`}
        >
          {description}
        </p>
      </div>

      {/* D & E. Subtle Divider + Consistent Footer */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#E2D7C3]/70 pt-4 dark:border-[#1E3A5F]/60">
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2D7C3] bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-[#334155] dark:border-[#1E3A5F] dark:bg-[#07172A]/80 dark:text-[#C5D4E6]">
          <Clock className="h-3.5 w-3.5 text-[#64748B] dark:text-[#8FA4BD]" aria-hidden="true" />
          <span>{duration}</span>
        </span>

        <Link
          href="/register"
          aria-label={`Register for ${name} track`}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-xs transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0D1D32] motion-reduce:transition-none ${config.button} ${config.focusRing}`}
        >
          <span>Register</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
