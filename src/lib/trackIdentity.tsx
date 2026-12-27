"use client";

import React from "react";

export type TrackIconKey =
  | "ai"
  | "cyber"
  | "marketing"
  | "programming"
  | "web"
  | "data"
  | "default";

export interface TrackIdentityRecord {
  id?: string;
  name: string;
  description?: string | null;
  icon?: string | null;
  accentColor?: string | null;
  duration?: string | null;
  isActive?: boolean;
  registrationOpen?: boolean;
  displayOrder?: number;
}

export interface ResolvedTrackIdentity {
  iconKey: TrackIconKey;
  accentColor: string;
  duration: string;
  isActive: boolean;
  registrationOpen: boolean;
  displayOrder: number;
}

export const TRACK_ICON_OPTIONS: Array<{
  key: TrackIconKey;
  label: string;
  defaultColor: string;
}> = [
  { key: "ai", label: "Artificial Intelligence (Neural Brain)", defaultColor: "#8E7CFF" },
  { key: "cyber", label: "Cyber Security (Shield & Lock)", defaultColor: "#38B6FF" },
  { key: "marketing", label: "Digital Marketing (Growth Chart)", defaultColor: "#FFBE2E" },
  { key: "programming", label: "Programming (Code Brackets)", defaultColor: "#6AA4FF" },
  { key: "web", label: "Web Development (Browser & Globe)", defaultColor: "#5BA8FF" },
  { key: "data", label: "Data Analysis (Database & Analytics)", defaultColor: "#2DD4BF" },
  { key: "default", label: "General Track (Layered Emblem)", defaultColor: "#FFBE2E" },
];

export const TRACK_ACCENT_SWATCHES = [
  "#8E7CFF",
  "#38B6FF",
  "#FFBE2E",
  "#6AA4FF",
  "#5BA8FF",
  "#2DD4BF",
  "#34D399",
  "#FB7185",
];

export function inferTrackIconKey(name?: string | null): TrackIconKey {
  const lower = (name || "").toLowerCase();
  if (
    lower.includes("artificial") ||
    lower.includes("intelligence") ||
    lower.includes("machine") ||
    lower === "ai"
  ) {
    return "ai";
  }
  if (lower.includes("cyber") || lower.includes("security")) return "cyber";
  if (lower.includes("marketing") || lower.includes("media") || lower.includes("brand")) {
    return "marketing";
  }
  if (lower.includes("data") || lower.includes("sql") || lower.includes("analy")) {
    return "data";
  }
  if (lower.includes("web") || lower.includes("front") || lower.includes("full")) {
    return "web";
  }
  if (
    lower.includes("programming") ||
    lower.includes("code") ||
    lower.includes("software")
  ) {
    return "programming";
  }
  return "default";
}

export function isValidTrackIconKey(val?: string | null): val is TrackIconKey {
  return (
    val === "ai" ||
    val === "cyber" ||
    val === "marketing" ||
    val === "programming" ||
    val === "web" ||
    val === "data" ||
    val === "default"
  );
}

export function getDefaultAccentColor(iconKey: TrackIconKey): string {
  const found = TRACK_ICON_OPTIONS.find((o) => o.key === iconKey);
  return found?.defaultColor || "#FFBE2E";
}

export function resolveTrackIdentity(
  track: TrackIdentityRecord
): ResolvedTrackIdentity {
  const iconKey: TrackIconKey = isValidTrackIconKey(track.icon)
    ? track.icon
    : inferTrackIconKey(track.name);

  const accentColor =
    track.accentColor && /^#[0-9A-Fa-f]{6}$/.test(track.accentColor.trim())
      ? track.accentColor.trim()
      : getDefaultAccentColor(iconKey);

  return {
    iconKey,
    accentColor,
    duration: (track.duration || "").trim() || "8 Weeks",
    isActive: track.isActive !== false,
    registrationOpen: track.registrationOpen !== false,
    displayOrder: typeof track.displayOrder === "number" ? track.displayOrder : 0,
  };
}

/**
 * Single Official EELU Aswan Track Icon Renderer.
 * Matches the official homepage vector track identity across Homepage, Signup,
 * Dashboards, Track Selector, Sessions, Tasks, Attendance, Leaderboard,
 * Certificates, Reports, and Admin Manage Tracks.
 */
export function OfficialTrackIcon({
  iconKey,
  name,
  color,
  className = "w-6 h-6",
}: {
  iconKey?: string | null;
  name?: string | null;
  color?: string | null;
  className?: string;
}) {
  const resolvedKey: TrackIconKey = isValidTrackIconKey(iconKey)
    ? iconKey
    : inferTrackIconKey(name);
  const stroke =
    color && /^#[0-9A-Fa-f]{6}$/.test(color.trim())
      ? color.trim()
      : getDefaultAccentColor(resolvedKey);

  switch (resolvedKey) {
    case "ai":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M58 24C48 24 41 30 40 38C32 39 27 46 28 54C23 58 22 66 26 72C26 81 33 88 42 88C45 94 52 97 58 95V24Z"
            stroke={stroke}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M62 24C72 24 79 30 80 38C88 39 93 46 92 54C97 58 98 66 94 72C94 81 87 88 78 88C75 94 68 97 62 95V24Z"
            stroke={stroke}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M44 45H51V55H39" stroke={stroke} strokeOpacity="0.8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 70H50V79" stroke={stroke} strokeOpacity="0.8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M76 45H69V55H81" stroke={stroke} strokeOpacity="0.8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M80 70H70V79" stroke={stroke} strokeOpacity="0.8" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="43" cy="45" r="3.4" fill={stroke} />
          <circle cx="38" cy="55" r="3.4" fill={stroke} />
          <circle cx="39" cy="70" r="3.4" fill={stroke} />
          <circle cx="77" cy="45" r="3.4" fill={stroke} />
          <circle cx="82" cy="55" r="3.4" fill={stroke} />
          <circle cx="81" cy="70" r="3.4" fill={stroke} />
        </svg>
      );

    case "cyber":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M60 16L94 30V58C94 81 79 98 60 105C41 98 26 81 26 58V30L60 16Z"
            fill={stroke}
            fillOpacity="0.14"
            stroke={stroke}
            strokeWidth="4.2"
            strokeLinejoin="round"
          />
          <path
            d="M49 56V47C49 41 53.9 36 60 36C66.1 36 71 41 71 47V56"
            stroke={stroke}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="43" y="55" width="34" height="27" rx="6" fill={stroke} fillOpacity="0.9" />
          <circle cx="60" cy="66" r="3.6" fill="#071A30" />
          <path d="M60 69V75" stroke="#071A30" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );

    case "marketing":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect x="24" y="76" width="12" height="24" rx="3" fill={stroke} fillOpacity="0.72" />
          <rect x="42" y="64" width="12" height="36" rx="3" fill={stroke} fillOpacity="0.82" />
          <rect x="60" y="54" width="12" height="46" rx="3" fill={stroke} fillOpacity="0.9" />
          <rect x="78" y="42" width="12" height="58" rx="3" fill={stroke} />
          <path d="M24 62C42 54 62 42 86 24" stroke={stroke} strokeWidth="4.6" strokeLinecap="round" />
          <path d="M73 23H87V37" stroke={stroke} strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "programming":
      return (
        <svg viewBox="0 0 132 110" fill="none" className={className} aria-hidden="true">
          <path d="M44 30L18 55L44 80" stroke={stroke} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M88 30L114 55L88 80" stroke={stroke} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M74 22L58 88" stroke={stroke} strokeOpacity="0.85" strokeWidth="6.8" strokeLinecap="round" />
        </svg>
      );

    case "web":
      return (
        <svg viewBox="0 0 140 112" fill="none" className={className} aria-hidden="true">
          <rect
            x="12"
            y="16"
            width="98"
            height="72"
            rx="10"
            fill={stroke}
            fillOpacity="0.12"
            stroke={stroke}
            strokeWidth="4"
          />
          <line x1="12" y1="34" x2="110" y2="34" stroke={stroke} strokeWidth="3.2" />
          <circle cx="24" cy="25" r="3" fill={stroke} />
          <circle cx="34" cy="25" r="3" fill={stroke} />
          <circle cx="44" cy="25" r="3" fill={stroke} />
          <line x1="25" y1="48" x2="58" y2="48" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="25" y1="60" x2="50" y2="60" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="25" y1="72" x2="44" y2="72" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="96" cy="74" r="24" fill="#0B1E38" stroke={stroke} strokeWidth="4" />
          <ellipse cx="96" cy="74" rx="11" ry="24" stroke={stroke} strokeWidth="2.8" />
          <line x1="72" y1="74" x2="120" y2="74" stroke={stroke} strokeWidth="2.8" />
        </svg>
      );

    case "data":
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <ellipse cx="60" cy="30" rx="34" ry="13" fill={stroke} fillOpacity="0.16" stroke={stroke} strokeWidth="4.2" />
          <path d="M26 30V88C26 95.2 41.2 101 60 101C78.8 101 94 95.2 94 88V30" stroke={stroke} strokeWidth="4.2" />
          <path d="M26 50C26 57.2 41.2 63 60 63C78.8 63 94 57.2 94 50" stroke={stroke} strokeWidth="3.6" />
          <path d="M26 70C26 77.2 41.2 83 60 83C78.8 83 94 77.2 94 70" stroke={stroke} strokeWidth="3.6" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M60 22L100 42L60 62L20 42L60 22Z"
            fill={stroke}
            fillOpacity="0.16"
            stroke={stroke}
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path d="M20 60L60 80L100 60" stroke={stroke} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 78L60 98L100 78" stroke={stroke} strokeOpacity="0.85" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
