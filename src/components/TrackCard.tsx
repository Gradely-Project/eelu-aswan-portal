"use client";

import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import {
  OfficialTrackIcon,
  resolveTrackIdentity,
} from "@/lib/trackIdentity";

export interface TrackCardProps {
  id?: string;
  name: string;
  description: string;
  duration?: string;
  icon?: string | null;
  accentColor?: string | null;
  colSpanClass?: string;
}

export default function TrackCard({
  name,
  description,
  duration,
  icon,
  accentColor,
  colSpanClass = "lg:col-span-2",
}: TrackCardProps) {
  const identity = resolveTrackIdentity({
    name,
    icon,
    accentColor,
    duration,
  });
  const accent = identity.accentColor;

  return (
    <article
      className={`dark-preserve ${colSpanClass} group relative flex h-full min-h-[250px] sm:min-h-[270px] flex-col justify-between overflow-hidden rounded-[22px] border bg-gradient-to-br from-[#0D213B] via-[#0A1A30] to-[#071426] p-6 sm:p-8 shadow-lg shadow-black/20 transition-all duration-250 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
      style={{ borderColor: `${accent}55` }}
    >
      {/* Colored Left Edge Accent */}
      <span
        className="absolute inset-y-0 left-0 w-[4px]"
        style={{ backgroundColor: accent }}
        aria-hidden="true"
      />

      {/* Subtle Sweeping Background Curves */}
      <svg
        viewBox="0 0 400 260"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
        aria-hidden="true"
      >
        <path
          d="M230 260C250 175 315 110 400 95V260H230Z"
          fill={accent}
        />
        <circle cx="330" cy="70" r="120" fill={accent} fillOpacity="0.35" />
      </svg>

      {/* Main Content Row: Title + Description (left) & Official Vector Icon (right) */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-[24px] sm:text-[30px] font-extrabold leading-[1.15] tracking-tight text-white mb-3 break-words">
            {name}
          </h3>
          {description && (
            <p
              dir="auto"
              className="text-sm sm:text-[15px] font-medium leading-relaxed text-[#C7D6E8] line-clamp-3"
            >
              {description}
            </p>
          )}
        </div>

        <div className="shrink-0 flex items-center justify-center">
          <OfficialTrackIcon
            iconKey={identity.iconKey}
            name={name}
            color={accent}
            className="h-24 w-24 sm:h-[112px] sm:w-[112px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          />
        </div>
      </div>

      {/* Bottom Footer: Duration (left) + Register Button (right) */}
      <div className="relative z-10 mt-6 flex items-center justify-between gap-3 pt-4 border-t border-white/10">
        <span className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-semibold text-white/90">
          <Clock className="h-4 w-4 text-white/75" strokeWidth={2} aria-hidden="true" />
          <span>{duration || identity.duration}</span>
        </span>

        <Link
          href="/register"
          aria-label={`Register for ${name} track`}
          style={{ color: "#071629" }}
          className="inline-flex h-10 sm:h-11 items-center justify-center gap-2 rounded-full bg-white hover:bg-[#FFBE2E] active:scale-[0.98] px-6 text-sm sm:text-[15px] font-bold !text-[#071629] shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE2E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071629] motion-reduce:transition-none"
        >
          <span style={{ color: "#071629" }}>Register</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
            style={{ color: "#071629" }}
            strokeWidth={2.4}
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
