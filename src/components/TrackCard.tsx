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
  if (lower.includes("artificial") || lower.includes("intelligence") || lower === "ai") return "ai";
  if (lower.includes("cyber") || lower.includes("security")) return "cyber";
  if (lower.includes("marketing")) return "marketing";
  if (lower.includes("programming") || lower.includes("code") || lower.includes("software")) return "programming";
  return "web";
}

const TRACK_THEMES: Record<
  TrackVariant,
  {
    image: string;
    skills: string;
    cardBg: string;
    border: string;
    hoverShadow: string;
    buttonBg: string;
    imageScaleClass: string;
  }
> = {
  ai: {
    image: "/redesign/ai.png",
    skills: "Python · Machine Learning",
    cardBg:
      "bg-gradient-to-br from-[#171232] via-[#0F132D] to-[#0B172A] dark:from-[#171232] dark:via-[#0F132D] dark:to-[#0B172A]",
    border: "border-[#B477FF]/45 hover:border-[#B477FF]/85",
    hoverShadow: "hover:shadow-[0_14px_34px_-10px_rgba(180,119,255,0.28)]",
    buttonBg: "bg-[#B477FF] hover:bg-[#C696FF] active:bg-[#A05CFF] text-[#061526]",
    imageScaleClass: "w-24 h-24 sm:w-40 sm:h-40",
  },
  cyber: {
    image: "/redesign/cybersecurity.png",
    skills: "Networks · Ethical Hacking",
    cardBg:
      "bg-gradient-to-br from-[#07243A] via-[#081F34] to-[#09182B] dark:from-[#07243A] dark:via-[#081F34] dark:to-[#09182B]",
    border: "border-[#22DDF2]/45 hover:border-[#22DDF2]/85",
    hoverShadow: "hover:shadow-[0_14px_34px_-10px_rgba(34,221,242,0.26)]",
    buttonBg: "bg-[#22DDF2] hover:bg-[#52E7F7] active:bg-[#12C7DC] text-[#061526]",
    imageScaleClass: "w-24 h-24 sm:w-40 sm:h-40",
  },
  marketing: {
    image: "/redesign/marketing.png",
    skills: "SEO · Social Media",
    cardBg:
      "bg-gradient-to-br from-[#072628] via-[#071E24] to-[#081724] dark:from-[#072628] dark:via-[#071E24] dark:to-[#081724]",
    border: "border-[#35EDB4]/45 hover:border-[#35EDB4]/85",
    hoverShadow: "hover:shadow-[0_14px_34px_-10px_rgba(53,237,180,0.26)]",
    buttonBg: "bg-[#35EDB4] hover:bg-[#5DF2C4] active:bg-[#22D9A0] text-[#061526]",
    imageScaleClass: "w-24 h-24 sm:w-40 sm:h-40",
  },
  programming: {
    image: "/redesign/programming.png",
    skills: "Logic · Algorithms",
    cardBg:
      "bg-gradient-to-br from-[#2B1525] via-[#1B1325] to-[#0E1628] dark:from-[#2B1525] dark:via-[#1B1325] dark:to-[#0E1628]",
    border: "border-[#FF7075]/45 hover:border-[#FF7075]/85",
    hoverShadow: "hover:shadow-[0_14px_34px_-10px_rgba(255,112,117,0.26)]",
    buttonBg: "bg-[#FF7075] hover:bg-[#FF8C90] active:bg-[#F2555B] text-[#061526]",
    imageScaleClass: "w-24 h-24 sm:w-44 sm:h-44",
  },
  web: {
    image: "/redesign/web-development.png",
    skills: "HTML · CSS · JavaScript",
    cardBg:
      "bg-gradient-to-br from-[#0A203E] via-[#0A1A34] to-[#081529] dark:from-[#0A203E] dark:via-[#0A1A34] dark:to-[#081529]",
    border: "border-[#39B9FF]/45 hover:border-[#39B9FF]/85",
    hoverShadow: "hover:shadow-[0_14px_34px_-10px_rgba(57,185,255,0.26)]",
    buttonBg: "bg-[#39B9FF] hover:bg-[#62C8FF] active:bg-[#1FA7F2] text-[#061526]",
    imageScaleClass: "w-24 h-24 sm:w-44 sm:h-44",
  },
};

export default function TrackCard({
  name,
  description,
  duration,
  colSpanClass = "lg:col-span-2",
}: TrackCardProps) {
  const variant = resolveTrackVariant(name);
  const theme = TRACK_THEMES[variant];

  return (
    <article
      className={`dark-preserve ${colSpanClass} ${theme.cardBg} ${theme.border} ${theme.hoverShadow} group relative flex h-full flex-col justify-between overflow-hidden rounded-[26px] border p-5 sm:p-8 transition-all duration-300 hover:-translate-y-[5px] motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      {/* Top Area: Left Title & Skills + Right Transparent PNG Artwork */}
      <div className="flex items-center justify-between gap-3 sm:gap-4">
        <div className="min-w-0 flex-1">
          <h3
            title={description}
            className="text-[20px] sm:text-[clamp(26px,2.1vw,36px)] font-extrabold leading-[1.15] tracking-tight text-white mb-2 break-words"
          >
            {name}
          </h3>
          <p className="text-[13px] sm:text-[17px] font-medium text-[#D5DFEB]/90 leading-snug">
            {theme.skills}
          </p>
          {description && (
            <span className="sr-only" lang="ar" dir="rtl">
              {description}
            </span>
          )}
        </div>

        <div className={`shrink-0 flex items-center justify-center ${theme.imageScaleClass}`}>
          <img
            src={theme.image}
            alt={`${name} track illustration`}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 select-none pointer-events-none"
          />
        </div>
      </div>

      {/* Bottom Area: Divider + Duration (left) + Register Pill (right) */}
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-5">
        <span className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-white">
          <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-white/85" strokeWidth={2} aria-hidden="true" />
          <span>{duration}</span>
        </span>

        <Link
          href="/register"
          aria-label={`Register for ${name} track`}
          className={`inline-flex h-10 sm:h-11 items-center justify-center gap-2 rounded-full px-6 text-sm sm:text-[15px] font-bold shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/90 focus-visible:ring-offset-2 focus-visible:ring-offset-[#061526] motion-reduce:transition-none ${theme.buttonBg}`}
        >
          <span>Register</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
            strokeWidth={2.4}
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
