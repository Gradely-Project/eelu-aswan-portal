"use client";

import Link from "next/link";
import {
  ArrowRight,
  Brain,
  Clock,
  Globe,
  Layers,
  ShieldCheck,
  Terminal,
  TrendingUp,
} from "lucide-react";

export interface TrackCardProps {
  id?: string;
  name: string;
  description: string;
  duration: string;
  colSpanClass?: string;
}

type TrackVariant = "ai" | "cyber" | "marketing" | "programming" | "web" | "default";

function resolveTrackVariant(name: string): TrackVariant {
  const lower = name.toLowerCase();
  if (lower.includes("artificial") || lower.includes("intelligence") || lower === "ai") return "ai";
  if (lower.includes("cyber") || lower.includes("security")) return "cyber";
  if (lower.includes("marketing")) return "marketing";
  if (lower.includes("programming") || lower.includes("code") || lower.includes("software")) return "programming";
  if (lower.includes("web")) return "web";
  return "default";
}

const TRACK_ACCENTS: Record<
  TrackVariant,
  {
    Icon: typeof Brain;
    barColor: string;
    iconBox: string;
    iconColor: string;
    hoverBorder: string;
  }
> = {
  ai: {
    Icon: Brain,
    barColor: "bg-indigo-400/80 dark:bg-indigo-400/75",
    iconBox:
      "bg-indigo-500/10 border-indigo-500/20 dark:bg-indigo-400/10 dark:border-indigo-400/20",
    iconColor: "text-indigo-600 dark:text-indigo-300",
    hoverBorder: "hover:border-indigo-400/50 dark:hover:border-indigo-400/45",
  },
  cyber: {
    Icon: ShieldCheck,
    barColor: "bg-sky-500/80 dark:bg-sky-400/75",
    iconBox: "bg-sky-500/10 border-sky-500/20 dark:bg-sky-400/10 dark:border-sky-400/20",
    iconColor: "text-sky-600 dark:text-sky-300",
    hoverBorder: "hover:border-sky-400/50 dark:hover:border-sky-400/45",
  },
  marketing: {
    Icon: TrendingUp,
    barColor: "bg-[#FFBE2E]",
    iconBox:
      "bg-[#FFBE2E]/12 border-[#FFBE2E]/30 dark:bg-[#FFBE2E]/10 dark:border-[#FFBE2E]/25",
    iconColor: "text-[#B87D0E] dark:text-[#FFBE2E]",
    hoverBorder: "hover:border-[#FFBE2E]/60 dark:hover:border-[#FFBE2E]/50",
  },
  programming: {
    Icon: Terminal,
    barColor: "bg-blue-500/80 dark:bg-blue-400/75",
    iconBox: "bg-blue-500/10 border-blue-500/20 dark:bg-blue-400/10 dark:border-blue-400/20",
    iconColor: "text-blue-600 dark:text-blue-300",
    hoverBorder: "hover:border-blue-400/50 dark:hover:border-blue-400/45",
  },
  web: {
    Icon: Globe,
    barColor: "bg-cyan-500/80 dark:bg-cyan-400/75",
    iconBox: "bg-cyan-500/10 border-cyan-500/20 dark:bg-cyan-400/10 dark:border-cyan-400/20",
    iconColor: "text-cyan-700 dark:text-cyan-300",
    hoverBorder: "hover:border-cyan-400/50 dark:hover:border-cyan-400/45",
  },
  default: {
    Icon: Layers,
    barColor: "bg-[#FFBE2E]",
    iconBox:
      "bg-[#FFBE2E]/12 border-[#FFBE2E]/30 dark:bg-[#FFBE2E]/10 dark:border-[#FFBE2E]/25",
    iconColor: "text-[#B87D0E] dark:text-[#FFBE2E]",
    hoverBorder: "hover:border-[#FFBE2E]/60 dark:hover:border-[#FFBE2E]/50",
  },
};

export default function TrackCard({
  name,
  description,
  duration,
  colSpanClass = "lg:col-span-2",
}: TrackCardProps) {
  const variant = resolveTrackVariant(name);
  const { Icon, barColor, iconBox, iconColor, hoverBorder } = TRACK_ACCENTS[variant];

  return (
    <article
      className={`${colSpanClass} ${hoverBorder} group relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E2D7C3] dark:border-slate-700/65 bg-white dark:bg-[#0D2035] p-6 sm:p-7 shadow-sm hover:shadow-md dark:shadow-none transition-all duration-200 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      {/* Subtle Restrained Left Accent Edge */}
      <span
        className={`absolute inset-y-4 left-0 w-1 rounded-r-full ${barColor}`}
        aria-hidden="true"
      />

      {/* Top Content: Title + Admin-Managed Description (left) + Clean Line Icon (right) */}
      <div className="flex items-start justify-between gap-4 pl-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-xl sm:text-2xl font-bold leading-snug tracking-tight text-[#071629] dark:text-[#F5F7FA] mb-2.5 break-words">
            {name}
          </h3>
          {description && (
            <p
              dir="auto"
              className="text-sm sm:text-[15px] leading-relaxed text-[#475569] dark:text-[#AEBBCC] line-clamp-3"
            >
              {description}
            </p>
          )}
        </div>

        <div
          className={`shrink-0 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl border ${iconBox} transition-colors duration-200`}
        >
          <Icon
            className={`h-6 w-6 sm:h-7 sm:w-7 ${iconColor}`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Bottom Footer: Divider + Duration (left) + EELU Gold Register Button (right) */}
      <div className="mt-6 pl-2 flex items-center justify-between gap-3 border-t border-slate-200/80 dark:border-slate-700/60 pt-4">
        <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#475569] dark:text-[#AEBBCC]">
          <Clock
            className="h-4 w-4 text-[#0875C9] dark:text-[#FFBE2E]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>{duration}</span>
        </span>

        <Link
          href="/register"
          aria-label={`Register for ${name} track`}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#FFBE2E] hover:bg-[#FFD166] active:scale-[0.98] px-5 text-sm font-bold text-[#071629] shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE2E] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0D2035] motion-reduce:transition-none"
        >
          <span>Register</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
            strokeWidth={2.25}
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
