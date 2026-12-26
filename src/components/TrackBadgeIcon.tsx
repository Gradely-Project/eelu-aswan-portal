"use client";

import {
  Code2,
  Cpu,
  ShieldCheck,
  Megaphone,
  Laptop,
  Layers,
  Database,
} from "lucide-react";

interface TrackBadgeIconProps {
  name?: string | null;
  size?: "sm" | "md";
}

/**
 * Renders a crisp, semantic track icon matching the EELU Aswan reference palette.
 */
export default function TrackBadgeIcon({
  name,
  size = "md",
}: TrackBadgeIconProps) {
  const n = (name || "").toLowerCase();
  const cls = size === "sm" ? "w-4 h-4 shrink-0" : "w-[19px] h-[19px] shrink-0";

  if (n.includes("web") || n.includes("front") || n.includes("full")) {
    return <Code2 className={cls} style={{ color: "#FFBE38" }} strokeWidth={2.1} aria-hidden="true" />;
  }
  if (n.includes("ai") || n.includes("artificial") || n.includes("machine") || n.includes("neural")) {
    return <Cpu className={cls} style={{ color: "#38BDF8" }} strokeWidth={1.95} aria-hidden="true" />;
  }
  if (n.includes("cyber") || n.includes("sec")) {
    return <ShieldCheck className={cls} style={{ color: "#34D399" }} strokeWidth={1.95} aria-hidden="true" />;
  }
  if (n.includes("market") || n.includes("media") || n.includes("brand")) {
    return <Megaphone className={cls} style={{ color: "#FB7185" }} strokeWidth={1.95} aria-hidden="true" />;
  }
  if (n.includes("program") || n.includes("software") || n.includes("cpp") || n.includes("python")) {
    return <Laptop className={cls} style={{ color: "#A78BFA" }} strokeWidth={1.95} aria-hidden="true" />;
  }
  if (n.includes("data") || n.includes("sql") || n.includes("analytics")) {
    return <Database className={cls} style={{ color: "#2DD4BF" }} strokeWidth={1.95} aria-hidden="true" />;
  }

  return <Layers className={cls} style={{ color: "#FFBE38" }} strokeWidth={1.95} aria-hidden="true" />;
}
