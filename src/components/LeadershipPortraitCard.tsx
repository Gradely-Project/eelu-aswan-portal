"use client";

import React from "react";

export interface LeadershipMember {
  id: string;
  name: string;
  roleTitle: string;
  affiliation: string | null;
  contactLink?: string | null;
  displayOrder: number;
  category?: string;
  isVisible?: boolean;
  academicSeason?: string | null;
  photoDataUrl?: string | null;
}

export function getLeaderInitials(name?: string | null): string {
  const clean = (name || "")
    .replace(/^(Prof\.|Dr\.|Eng\.|TA\.|Mr\.|Ms\.)\s*/gi, "")
    .trim();
  if (!clean) return "EA";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export default function LeadershipPortraitCard({
  member,
  className = "",
}: {
  member: LeadershipMember;
  className?: string;
}) {
  const safeContact =
    member.contactLink &&
    /^(https?:\/\/|mailto:)/i.test(member.contactLink.trim())
      ? member.contactLink.trim()
      : null;

  const isLinkedIn =
    safeContact && safeContact.toLowerCase().includes("linkedin.com");

  return (
    <article
      className={`group flex flex-col items-center text-center rounded-[20px] border border-[#E2D7C3] dark:border-slate-400/20 bg-white dark:bg-[#0A1A2F] px-6 py-7 transition-all duration-300 hover:-translate-y-1 hover:border-[#C88A1A]/60 dark:hover:border-[#FFBB35]/60 hover:shadow-lg motion-reduce:transition-none ${className}`}
    >
      {/* Head-and-Shoulders Portrait Frame with Subtle Gold Border */}
      <div className="relative mb-5">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full p-[3px] bg-gradient-to-br from-[#E6B84C] via-[#C88A1A] to-[#F3D179] shadow-sm transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none">
          <div className="w-full h-full rounded-full overflow-hidden bg-[#0D213B] flex items-center justify-center">
            {member.photoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={member.photoDataUrl}
                alt={`${member.name} — ${member.roleTitle}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <span className="text-2xl sm:text-3xl font-bold tracking-tight text-[#FFBB35] select-none">
                {getLeaderInitials(member.name)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Name, Gold Position, Muted Department */}
      <div className="flex-1 flex flex-col items-center w-full min-w-0">
        <h3 className="text-[18.5px] sm:text-[19.5px] font-bold tracking-tight text-[#061526] dark:text-white leading-snug">
          {member.name}
        </h3>

        <p className="mt-1.5 text-[13.5px] sm:text-[14px] font-semibold text-[#B37812] dark:text-[#FFBB35] leading-snug">
          {member.roleTitle}
        </p>

        {member.affiliation && (
          <p className="mt-2 text-[12.5px] sm:text-[13px] text-slate-600 dark:text-slate-300/75 leading-relaxed max-w-[240px]">
            {member.affiliation}
          </p>
        )}

        {member.academicSeason && (
          <span className="mt-2.5 inline-block text-[11px] font-medium tracking-wide text-slate-500 dark:text-slate-400">
            {member.academicSeason}
          </span>
        )}
      </div>

      {/* Optional LinkedIn / Contact Icon */}
      {safeContact && (
        <div className="mt-4 pt-3.5 w-full border-t border-[#ECE4D5] dark:border-slate-400/15 flex items-center justify-center">
          <a
            href={safeContact}
            target={safeContact.startsWith("http") ? "_blank" : undefined}
            rel={
              safeContact.startsWith("http")
                ? "noopener noreferrer"
                : undefined
            }
            aria-label={
              isLinkedIn
                ? `${member.name} on LinkedIn`
                : `Contact ${member.name}`
            }
            title={isLinkedIn ? "LinkedIn Profile" : "Connect"}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E2D7C3] dark:border-slate-400/25 text-[#0A66C2] dark:text-slate-300 hover:border-[#0A66C2] dark:hover:border-[#FFBB35] hover:text-[#0A66C2] dark:hover:text-[#FFBB35] hover:bg-[#0A66C2]/5 dark:hover:bg-[#FFBB35]/10 transition-colors"
          >
            {isLinkedIn ? (
              <svg
                className="w-4 h-4 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            ) : (
              <svg
                className="w-4 h-4 stroke-current"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
            )}
          </a>
        </div>
      )}
    </article>
  );
}
