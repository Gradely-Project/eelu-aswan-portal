"use client";

import { GraduationCap } from "lucide-react";

interface BranchSupervisorCardProps {
  roleLabel?: string;
  name?: string;
  title?: string;
  className?: string;
}

/**
 * Premium responsive Branch Supervisor card built with real HTML, CSS, and editable text.
 * Features deep navy base (#051629), circular golden graduation-cap icon, gold uppercase label,
 * bold white name, light-blue academic title, and smoothly blended Aswan Nile artwork on the right.
 */
export default function BranchSupervisorCard({
  roleLabel = "BRANCH SUPERVISOR",
  name = "Eng. Abdelrahman Mahmoud",
  title = "Teaching Assistant",
  className = "",
}: BranchSupervisorCardProps) {
  return (
    <div
      className={`dark-preserve relative overflow-hidden rounded-[16px] border border-slate-400/20 shadow-[0_14px_36px_-14px_rgba(3,12,24,0.55)] min-h-[144px] sm:h-[156px] flex items-center ${className}`}
      style={{
        backgroundColor: "#051629",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      {/* Aswan Nile artwork positioned on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0"
        style={{
          backgroundImage: "url('/redesign/nile.webp')",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 56%",
          backgroundSize: "auto 142%",
        }}
      />

      {/* Smooth horizontal blending gradient (Desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden sm:block"
        style={{
          background:
            "linear-gradient(90deg, #051629 0%, #051629 45%, rgba(5, 22, 41, 0.8) 57%, rgba(5, 22, 41, 0.16) 76%, rgba(5, 22, 41, 0) 100%)",
        }}
      />

      {/* Stronger blending gradient on Mobile for text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sm:hidden"
        style={{
          background:
            "linear-gradient(90deg, #051629 0%, rgba(5, 22, 41, 0.92) 56%, rgba(5, 22, 41, 0.55) 100%)",
        }}
      />

      {/* Foreground real editable HTML content */}
      <div className="relative z-10 flex items-center gap-4 sm:gap-6 px-5 py-5 sm:px-9">
        <div
          aria-hidden="true"
          className="w-14 h-14 sm:w-[76px] sm:h-[76px] rounded-full border-2 border-[#FFBE38] flex items-center justify-center text-[#FFBE38] shrink-0 bg-[#051629]/45"
        >
          <GraduationCap className="w-7 h-7 sm:w-9 sm:h-9" strokeWidth={1.7} />
        </div>

        <div className="min-w-0">
          <span
            className="block text-[11px] sm:text-[12.5px] font-bold uppercase tracking-[0.18em]"
            style={{ color: "#FFBE38" }}
          >
            {roleLabel}
          </span>
          <h3
            className="mt-1 text-lg sm:text-[26px] lg:text-[30px] font-extrabold tracking-tight leading-tight"
            style={{ color: "#FFFFFF" }}
          >
            {name}
          </h3>
          <p
            className="mt-0.5 text-sm sm:text-[17px] font-medium"
            style={{ color: "#9CC0E6" }}
          >
            {title}
          </p>
        </div>
      </div>
    </div>
  );
}
