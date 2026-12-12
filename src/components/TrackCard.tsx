"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";

export interface TrackCardProps {
  id?: string;
  name: string;
  description: string;
  duration: string;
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

const VARIANT_STYLES: Record<
  TrackVariant,
  {
    border: string;
    topAccent: string;
    surfaceTint: string;
    illustrationBg: string;
    button: string;
    focusRing: string;
  }
> = {
  ai: {
    border: "border-[#E2D7C3] hover:border-amber-400/70 dark:border-[#1E3A5F]/80 dark:hover:border-amber-400/50",
    topAccent: "bg-amber-400",
    surfaceTint: "bg-gradient-to-br from-white via-white to-amber-50/40 dark:from-[#0C1B2E] dark:via-[#0B192B] dark:to-[#17191F]",
    illustrationBg: "bg-amber-500/10 border-amber-500/20 dark:bg-amber-400/10 dark:border-amber-400/20",
    button:
      "bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-[#07172A] dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-amber-400",
  },
  cyber: {
    border: "border-[#E2D7C3] hover:border-sky-400/70 dark:border-[#1E3A5F]/80 dark:hover:border-sky-400/50",
    topAccent: "bg-sky-400",
    surfaceTint: "bg-gradient-to-br from-white via-white to-sky-50/40 dark:from-[#0C1B2E] dark:via-[#0B192B] dark:to-[#0A223A]",
    illustrationBg: "bg-sky-500/10 border-sky-500/20 dark:bg-sky-400/10 dark:border-sky-400/20",
    button:
      "bg-[#1D6FB8] hover:bg-[#1961A3] active:bg-[#15548D] text-white dark:bg-[#38BDF8] dark:hover:bg-sky-300 dark:active:bg-sky-400 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-sky-400",
  },
  marketing: {
    border: "border-[#E2D7C3] hover:border-emerald-400/70 dark:border-[#1E3A5F]/80 dark:hover:border-emerald-400/50",
    topAccent: "bg-emerald-400",
    surfaceTint: "bg-gradient-to-br from-white via-white to-emerald-50/40 dark:from-[#0C1B2E] dark:via-[#0B192B] dark:to-[#092425]",
    illustrationBg: "bg-emerald-500/10 border-emerald-500/20 dark:bg-emerald-400/10 dark:border-emerald-400/20",
    button:
      "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:active:bg-emerald-500 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-emerald-400",
  },
  programming: {
    border: "border-[#E2D7C3] hover:border-rose-400/70 dark:border-[#1E3A5F]/80 dark:hover:border-rose-400/50",
    topAccent: "bg-rose-400",
    surfaceTint: "bg-gradient-to-br from-white via-white to-rose-50/40 dark:from-[#0C1B2E] dark:via-[#0B192B] dark:to-[#1E1426]",
    illustrationBg: "bg-rose-500/10 border-rose-500/20 dark:bg-rose-400/10 dark:border-rose-400/20",
    button:
      "bg-rose-600 hover:bg-rose-500 active:bg-rose-700 text-white dark:bg-rose-400 dark:hover:bg-rose-300 dark:active:bg-rose-500 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-rose-400",
  },
  web: {
    border: "border-[#E2D7C3] hover:border-indigo-400/70 dark:border-[#1E3A5F]/80 dark:hover:border-indigo-400/50",
    topAccent: "bg-indigo-400",
    surfaceTint: "bg-gradient-to-br from-white via-white to-indigo-50/40 dark:from-[#0C1B2E] dark:via-[#0B192B] dark:to-[#151833]",
    illustrationBg: "bg-indigo-500/10 border-indigo-500/20 dark:bg-indigo-400/10 dark:border-indigo-400/20",
    button:
      "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white dark:bg-indigo-400 dark:hover:bg-indigo-300 dark:active:bg-indigo-500 dark:text-[#07172A]",
    focusRing: "focus-visible:ring-indigo-400",
  },
};

function TrackIllustration({ variant }: { variant: TrackVariant }) {
  switch (variant) {
    case "ai":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" aria-hidden="true">
          {/* Unified geometric AI / Neural Robot */}
          <rect x="24" y="24" width="48" height="38" rx="14" className="fill-amber-400/15 stroke-amber-500 dark:stroke-amber-400" strokeWidth="2" />
          <rect x="33" y="36" width="30" height="14" rx="7" className="fill-[#0B192B] stroke-amber-400/60" strokeWidth="1.5" />
          <circle cx="42" cy="43" r="3" className="fill-amber-400" />
          <circle cx="54" cy="43" r="3" className="fill-amber-400" />
          <path d="M48 14V24" className="stroke-amber-500 dark:stroke-amber-400" strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="12" r="3" className="fill-amber-400" />
          <path d="M36 62V72C36 74.2091 37.7909 76 40 76H56C58.2091 76 60 74.2091 60 72V62" className="stroke-amber-500/80 dark:stroke-amber-300/80" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 43H24M72 43H78" className="stroke-amber-500/60 dark:stroke-amber-400/60" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "cyber":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" aria-hidden="true">
          {/* Unified geometric Shield & Lock */}
          <path
            d="M48 16L74 26V48C74 64.5 62.5 76.5 48 82C33.5 76.5 22 64.5 22 48V26L48 16Z"
            className="fill-sky-400/15 stroke-sky-500 dark:stroke-sky-400"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="37" y="45" width="22" height="17" rx="4" className="fill-[#0B192B] stroke-sky-400" strokeWidth="1.75" />
          <path d="M42 45V39C42 35.6863 44.6863 33 48 33C51.3137 33 54 35.6863 54 39V45" className="stroke-sky-500 dark:stroke-sky-300" strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="53" r="2.25" className="fill-sky-400" />
        </svg>
      );
    case "marketing":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" aria-hidden="true">
          {/* Unified geometric Growth Analytics */}
          <rect x="20" y="56" width="11" height="20" rx="2.5" className="fill-emerald-400/20 stroke-emerald-500 dark:stroke-emerald-400" strokeWidth="1.75" />
          <rect x="36" y="46" width="11" height="30" rx="2.5" className="fill-emerald-400/30 stroke-emerald-500 dark:stroke-emerald-400" strokeWidth="1.75" />
          <rect x="52" y="36" width="11" height="40" rx="2.5" className="fill-emerald-400/40 stroke-emerald-500 dark:stroke-emerald-400" strokeWidth="1.75" />
          <rect x="68" y="26" width="11" height="50" rx="2.5" className="fill-emerald-500/40 stroke-emerald-500 dark:stroke-emerald-300" strokeWidth="1.75" />
          <path d="M22 44L42 32L56 35L74 18M74 18H65M74 18V27" className="stroke-emerald-500 dark:stroke-emerald-300" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "programming":
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" aria-hidden="true">
          {/* Unified geometric Coding Laptop */}
          <rect x="20" y="24" width="56" height="38" rx="6" className="fill-rose-400/15 stroke-rose-500 dark:stroke-rose-400" strokeWidth="2" />
          <path d="M39 38L32 43L39 48M57 38L64 43L57 48M51 35L45 51" className="stroke-rose-500 dark:stroke-rose-300" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 66H82L76 74H20L14 66Z" className="fill-rose-400/20 stroke-rose-500 dark:stroke-rose-400" strokeWidth="1.75" strokeLinejoin="round" />
        </svg>
      );
    case "web":
    default:
      return (
        <svg viewBox="0 0 96 96" className="w-16 h-16 sm:w-20 sm:h-20" fill="none" aria-hidden="true">
          {/* Unified geometric Browser & Web Globe */}
          <rect x="16" y="22" width="56" height="42" rx="6" className="fill-indigo-400/15 stroke-indigo-500 dark:stroke-indigo-400" strokeWidth="2" />
          <path d="M16 32H72" className="stroke-indigo-500/60 dark:stroke-indigo-400/60" strokeWidth="1.75" />
          <circle cx="23" cy="27" r="1.75" className="fill-indigo-400" />
          <circle cx="29" cy="27" r="1.75" className="fill-indigo-400/70" />
          <circle cx="35" cy="27" r="1.75" className="fill-indigo-400/40" />
          <path d="M36 44L30 49L36 54M52 44L58 49L52 54M46 42L42 56" className="stroke-indigo-500 dark:stroke-indigo-300" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="68" cy="64" r="14" className="fill-[#0B192B] stroke-indigo-400" strokeWidth="1.75" />
          <ellipse cx="68" cy="64" rx="6" ry="14" className="stroke-indigo-400/80" strokeWidth="1.5" />
          <path d="M54 64H82" className="stroke-indigo-400/80" strokeWidth="1.5" />
        </svg>
      );
  }
}

export default function TrackCard({
  name,
  description,
  duration,
  colSpanClass = "lg:col-span-2",
}: TrackCardProps) {
  const variant = resolveTrackVariant(name);
  const style = VARIANT_STYLES[variant];
  const arabic = isArabicText(description);

  return (
    <article
      className={`${colSpanClass} ${style.surfaceTint} ${style.border} group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      {/* Subtle Top Accent Line */}
      <div className={`absolute inset-x-0 top-0 h-[2px] ${style.topAccent} opacity-75`} />

      {/* Main Content Area: Structured 2-column layout so text NEVER overlaps illustration */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="min-w-0 flex-1 space-y-2.5">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F5F7FB] leading-snug">
            {name}
          </h3>

          <p
            dir={arabic ? "rtl" : "ltr"}
            lang={arabic ? "ar" : "en"}
            className={`text-xs sm:text-[13px] leading-relaxed text-[#475569] dark:text-[#9FB3C8] min-h-[2.75rem] ${
              arabic ? "text-right font-medium" : "text-left"
            }`}
          >
            {description}
          </p>
        </div>

        {/* Unified Geometric Vector Illustration */}
        <div
          className={`shrink-0 flex items-center justify-center rounded-2xl border p-2 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${style.illustrationBg}`}
        >
          <TrackIllustration variant={variant} />
        </div>
      </div>

      {/* Consistent Card Footer */}
      <div className="mt-auto pt-4 border-t border-[#E2D7C3]/80 dark:border-[#1E3A5F]/70 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-[#07172A]/80 border border-[#E2D7C3] dark:border-[#1E3A5F]/80 px-2.5 py-1.5 text-xs font-semibold text-[#334155] dark:text-[#C5D4E6]">
          <Clock className="w-3.5 h-3.5 text-[#64748B] dark:text-[#8FA4BD]" aria-hidden="true" />
          <span>{duration}</span>
        </span>

        <Link
          href="/register"
          aria-label={`Register for ${name} track`}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold shadow-xs transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B192B] motion-reduce:transition-none ${style.button} ${style.focusRing}`}
        >
          <span>Register</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
