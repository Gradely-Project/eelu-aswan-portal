"use client";

import { OfficialTrackIcon } from "@/lib/trackIdentity";

interface TrackBadgeIconProps {
  name?: string | null;
  icon?: string | null;
  accentColor?: string | null;
  size?: "sm" | "md";
}

/**
 * Shared portal track icon delegating to the centralized OfficialTrackIcon renderer.
 */
export default function TrackBadgeIcon({
  name,
  icon,
  accentColor,
  size = "md",
}: TrackBadgeIconProps) {
  const cls = size === "sm" ? "w-4 h-4 shrink-0" : "w-5 h-5 shrink-0";
  return (
    <OfficialTrackIcon
      iconKey={icon}
      name={name}
      color={accentColor}
      className={cls}
    />
  );
}
