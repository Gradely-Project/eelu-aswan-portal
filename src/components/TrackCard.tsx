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

function TrackIllustration({ variant }: { variant: TrackVariant }) {
  switch (variant) {
    case "ai":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="h-24 w-24 sm:h-[116px] sm:w-[116px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          {/* Left Brain Hemisphere */}
          <path
            d="M58 24C48 24 41 30 40 38C32 39 27 46 28 54C23 58 22 66 26 72C26 81 33 88 42 88C45 94 52 97 58 95V24Z"
            stroke="#8E7CFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Right Brain Hemisphere */}
          <path
            d="M62 24C72 24 79 30 80 38C88 39 93 46 92 54C97 58 98 66 94 72C94 81 87 88 78 88C75 94 68 97 62 95V24Z"
            stroke="#8E7CFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Neural Circuit Lines & Nodes */}
          <path d="M44 45H51V55H39" stroke="#B2A6FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 70H50V79" stroke="#B2A6FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M76 45H69V55H81" stroke="#B2A6FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M80 70H70V79" stroke="#B2A6FF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="43" cy="45" r="3" fill="#B2A6FF" />
          <circle cx="38" cy="55" r="3" fill="#B2A6FF" />
          <circle cx="39" cy="70" r="3" fill="#B2A6FF" />
          <circle cx="77" cy="45" r="3" fill="#B2A6FF" />
          <circle cx="82" cy="55" r="3" fill="#B2A6FF" />
          <circle cx="81" cy="70" r="3" fill="#B2A6FF" />
        </svg>
      );

    case "cyber":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="h-24 w-24 sm:h-[116px] sm:w-[116px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          {/* Outer Shield */}
          <path
            d="M60 16L94 30V58C94 81 79 98 60 105C41 98 26 81 26 58V30L60 16Z"
            fill="#38A8FF"
            fillOpacity="0.14"
            stroke="#38B6FF"
            strokeWidth="3.4"
            strokeLinejoin="round"
          />
          {/* Padlock Shackle */}
          <path
            d="M49 56V47C49 41 53.9 36 60 36C66.1 36 71 41 71 47V56"
            stroke="#7DD3FC"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          {/* Padlock Body */}
          <rect
            x="43"
            y="55"
            width="34"
            height="27"
            rx="6"
            fill="#38B6FF"
            fillOpacity="0.88"
          />
          {/* Keyhole */}
          <circle cx="60" cy="66" r="3.5" fill="#071A30" />
          <path d="M60 69V75" stroke="#071A30" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case "marketing":
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="h-24 w-24 sm:h-[116px] sm:w-[116px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          {/* Rising Bars */}
          <rect x="24" y="76" width="12" height="24" rx="3" fill="#E5A21E" fillOpacity="0.82" />
          <rect x="42" y="64" width="12" height="36" rx="3" fill="#F0B125" fillOpacity="0.88" />
          <rect x="60" y="54" width="12" height="46" rx="3" fill="#F8BD2C" fillOpacity="0.94" />
          <rect x="78" y="42" width="12" height="58" rx="3" fill="#FFCB3B" />
          {/* Curved Growth Arrow */}
          <path
            d="M24 62C42 54 62 42 86 24"
            stroke="#FFCB3B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M73 23H87V37"
            stroke="#FFCB3B"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "programming":
      return (
        <svg
          viewBox="0 0 132 110"
          fill="none"
          className="h-24 w-28 sm:h-[110px] sm:w-[132px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          <path
            d="M44 30L18 55L44 80"
            stroke="#6AA4FF"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M88 30L114 55L88 80"
            stroke="#6AA4FF"
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M74 22L58 88"
            stroke="#93C5FD"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </svg>
      );

    case "web":
      return (
        <svg
          viewBox="0 0 140 112"
          fill="none"
          className="h-24 w-28 sm:h-[112px] sm:w-[136px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          {/* Browser Frame */}
          <rect
            x="12"
            y="16"
            width="98"
            height="72"
            rx="10"
            fill="#3B82F6"
            fillOpacity="0.1"
            stroke="#5BA8FF"
            strokeWidth="3.2"
          />
          <line x1="12" y1="34" x2="110" y2="34" stroke="#5BA8FF" strokeWidth="2.8" />
          <circle cx="24" cy="25" r="2.8" fill="#7DD3FC" />
          <circle cx="34" cy="25" r="2.8" fill="#7DD3FC" />
          <circle cx="44" cy="25" r="2.8" fill="#7DD3FC" />
          {/* Code Lines Inside Browser */}
          <line x1="25" y1="48" x2="58" y2="48" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          <line x1="25" y1="60" x2="50" y2="60" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          <line x1="25" y1="72" x2="44" y2="72" stroke="#60A5FA" strokeWidth="3" strokeLinecap="round" />
          {/* Overlapping Globe */}
          <circle cx="96" cy="74" r="24" fill="#0B1E38" stroke="#5BA8FF" strokeWidth="3.2" />
          <ellipse cx="96" cy="74" rx="11" ry="24" stroke="#5BA8FF" strokeWidth="2.4" />
          <line x1="72" y1="74" x2="120" y2="74" stroke="#5BA8FF" strokeWidth="2.4" />
          <path d="M77 62C84 65 108 65 115 62" stroke="#5BA8FF" strokeWidth="2" />
          <path d="M77 86C84 83 108 83 115 86" stroke="#5BA8FF" strokeWidth="2" />
        </svg>
      );

    default:
      return (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          className="h-24 w-24 sm:h-[110px] sm:w-[110px] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          aria-hidden="true"
        >
          <path
            d="M60 22L100 42L60 62L20 42L60 22Z"
            fill="#FFBE2E"
            fillOpacity="0.14"
            stroke="#FFBE2E"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M20 60L60 80L100 60"
            stroke="#FFBE2E"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 78L60 98L100 78"
            stroke="#FFD166"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

const TRACK_STYLES: Record<
  TrackVariant,
  {
    cardBg: string;
    leftBar: string;
    border: string;
    waveFill: string;
  }
> = {
  ai: {
    cardBg: "bg-gradient-to-br from-[#1B1745] via-[#131738] to-[#0B162C]",
    leftBar: "bg-[#8E7CFF]",
    border: "border-[#8E7CFF]/35 hover:border-[#8E7CFF]/70",
    waveFill: "#8E7CFF",
  },
  cyber: {
    cardBg: "bg-gradient-to-br from-[#0A2544] via-[#0B1F3A] to-[#09172C]",
    leftBar: "bg-[#38B6FF]",
    border: "border-[#38B6FF]/35 hover:border-[#38B6FF]/70",
    waveFill: "#38B6FF",
  },
  marketing: {
    cardBg: "bg-gradient-to-br from-[#27201A] via-[#171A25] to-[#0B1629]",
    leftBar: "bg-[#FFBE2E]",
    border: "border-[#FFBE2E]/35 hover:border-[#FFBE2E]/70",
    waveFill: "#FFBE2E",
  },
  programming: {
    cardBg: "bg-gradient-to-br from-[#0C2346] via-[#0A1C37] to-[#08152A]",
    leftBar: "bg-[#6AA4FF]",
    border: "border-[#6AA4FF]/35 hover:border-[#6AA4FF]/70",
    waveFill: "#6AA4FF",
  },
  web: {
    cardBg: "bg-gradient-to-br from-[#092446] via-[#0A1C37] to-[#081529]",
    leftBar: "bg-[#5BA8FF]",
    border: "border-[#5BA8FF]/35 hover:border-[#5BA8FF]/70",
    waveFill: "#5BA8FF",
  },
  default: {
    cardBg: "bg-gradient-to-br from-[#0E2240] via-[#0B1B33] to-[#081529]",
    leftBar: "bg-[#FFBE2E]",
    border: "border-[#FFBE2E]/35 hover:border-[#FFBE2E]/70",
    waveFill: "#FFBE2E",
  },
};

export default function TrackCard({
  name,
  description,
  duration,
  colSpanClass = "lg:col-span-2",
}: TrackCardProps) {
  const variant = resolveTrackVariant(name);
  const style = TRACK_STYLES[variant];

  return (
    <article
      className={`dark-preserve ${colSpanClass} ${style.cardBg} ${style.border} group relative flex h-full min-h-[250px] sm:min-h-[270px] flex-col justify-between overflow-hidden rounded-[22px] border p-6 sm:p-8 shadow-lg shadow-black/20 transition-all duration-250 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
    >
      {/* Colored Left Edge Accent (matches Image 2) */}
      <span
        className={`absolute inset-y-0 left-0 w-[4px] ${style.leftBar}`}
        aria-hidden="true"
      />

      {/* Subtle Sweeping Background Curves (matches Image 2) */}
      <svg
        viewBox="0 0 400 260"
        fill="none"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14]"
        aria-hidden="true"
      >
        <path
          d="M230 260C250 175 315 110 400 95V260H230Z"
          fill={style.waveFill}
        />
        <circle cx="330" cy="70" r="120" fill={style.waveFill} fillOpacity="0.35" />
      </svg>

      {/* Main Content Row: Title + Admin Description (left) & Large Clean Vector Icon (right) */}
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
          <TrackIllustration variant={variant} />
        </div>
      </div>

      {/* Bottom Footer: Duration (left) + Crisp White Pill Register Button (right) */}
      <div className="relative z-10 mt-6 flex items-center justify-between gap-3 pt-4 border-t border-white/10">
        <span className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-semibold text-white/90">
          <Clock className="h-4 w-4 text-white/75" strokeWidth={2} aria-hidden="true" />
          <span>{duration}</span>
        </span>

        <Link
          href="/register"
          aria-label={`Register for ${name} track`}
          className="inline-flex h-10 sm:h-11 items-center justify-center gap-2 rounded-full bg-white hover:bg-[#FFBE2E] active:scale-[0.98] px-6 text-sm sm:text-[15px] font-bold text-[#071629] shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE2E] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071629] motion-reduce:transition-none"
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
