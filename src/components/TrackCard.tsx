"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";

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
    image: string;
    defaultBadge: string;
    badgeIcon: string;
    cardBg: string;
    border: string;
    badgeClass: string;
    buttonClass: string;
  }
> = {
  ai: {
    image: "/tracks/ai-track.jpg",
    defaultBadge: "Featured",
    badgeIcon: "★",
    cardBg: "bg-gradient-to-br from-[#0B1526] via-[#131C2B] to-[#3B2A0C]",
    border: "border-amber-400/75 hover:border-amber-300",
    badgeClass: "bg-amber-400 text-[#07172A] shadow-sm",
    buttonClass: "bg-amber-400 hover:bg-amber-300 active:bg-amber-500 text-[#07172A]",
  },
  cyber: {
    image: "/tracks/cyber-track.jpg",
    defaultBadge: "Popular",
    badgeIcon: "🔥",
    cardBg: "bg-gradient-to-br from-[#081529] via-[#0B1E3D] to-[#08356B]",
    border: "border-sky-400/50 hover:border-sky-300",
    badgeClass: "bg-sky-500/25 text-sky-200 border border-sky-400/40",
    buttonClass: "bg-[#38BDF8] hover:bg-sky-300 active:bg-sky-400 text-[#07172A]",
  },
  marketing: {
    image: "/tracks/marketing-track.jpg",
    defaultBadge: "Open Now",
    badgeIcon: "⚡",
    cardBg: "bg-gradient-to-br from-[#071821] via-[#08242A] to-[#084539]",
    border: "border-emerald-400/50 hover:border-emerald-300",
    badgeClass: "bg-emerald-500/25 text-emerald-200 border border-emerald-400/40",
    buttonClass: "bg-emerald-400 hover:bg-emerald-300 active:bg-emerald-500 text-[#07172A]",
  },
  programming: {
    image: "/tracks/programming-track.jpg",
    defaultBadge: "Core Track",
    badgeIcon: "☆",
    cardBg: "bg-gradient-to-br from-[#161024] via-[#26122E] to-[#4A123E]",
    border: "border-pink-400/50 hover:border-pink-300",
    badgeClass: "bg-pink-500/25 text-pink-200 border border-pink-400/40",
    buttonClass: "bg-[#FB6580] hover:bg-rose-400 active:bg-rose-500 text-[#07172A]",
  },
  web: {
    image: "/tracks/web-track.jpg",
    defaultBadge: "Executive",
    badgeIcon: "👑",
    cardBg: "bg-gradient-to-br from-[#0B122B] via-[#131840] to-[#241B5E]",
    border: "border-indigo-400/50 hover:border-indigo-300",
    badgeClass: "bg-indigo-500/25 text-indigo-200 border border-indigo-400/40",
    buttonClass: "bg-[#8B7CFF] hover:bg-indigo-400 active:bg-indigo-500 text-[#07172A]",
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
  const arabic = isArabicText(description);
  const badgeLabel = tag || config.defaultBadge;

  return (
    <article
      className={`dark-preserve ${colSpanClass} ${config.cardBg} ${config.border} group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border p-5 sm:p-6 shadow-lg transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      {/* Top & Middle Content: Clean 2-Column Flex (Zero Overlap!) */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <span
            className={`mb-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black tracking-wide ${config.badgeClass}`}
          >
            <span>{config.badgeIcon}</span>
            <span>{badgeLabel}</span>
          </span>

          <h3 className="mb-2 text-xl sm:text-2xl font-black leading-tight tracking-tight text-white">
            {name}
          </h3>

          <p
            dir={arabic ? "rtl" : "ltr"}
            lang={arabic ? "ar" : "en"}
            className={`text-xs leading-relaxed text-slate-300 ${
              arabic ? "text-right font-medium" : "text-left"
            }`}
          >
            {description}
          </p>
        </div>

        {/* Fast, edge-optimized 3D Illustration blended cleanly with NO black box */}
        <Image
          src={config.image}
          alt={`${name} illustration`}
          width={144}
          height={144}
          sizes="(max-width: 640px) 112px, 136px"
          className="h-28 w-28 sm:h-32 sm:w-32 shrink-0 object-contain mix-blend-screen [mask-image:radial-gradient(circle_at_center,black_52%,transparent_92%)] select-none pointer-events-none"
        />
      </div>

      {/* Bottom Footer: Duration + Register Pill */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-200">
          <Clock className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
          <span>{duration}</span>
        </span>

        <Link
          href="/register"
          aria-label={`Register for ${name} track`}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-5 text-xs font-black shadow-md transition-all duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 motion-reduce:transition-none ${config.buttonClass}`}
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
