"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Crown,
  ExternalLink,
  LayoutGrid,
  Menu,
  Moon,
  Sun,
  User,
  Users,
  X,
} from "lucide-react";
import { OfficialTrackIcon, resolveTrackIdentity } from "@/lib/trackIdentity";

interface PublicTeamMember {
  id: string;
  name: string;
  trackTeamRole: "HEAD" | "VICE_HEAD" | "CORE_TEAM" | string;
  photoDataUrl: string | null;
  linkedinUrl: string | null;
}

interface PublicTrackTeam {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  accentColor: string | null;
  duration: string | null;
  members: PublicTeamMember[];
}

function getInitials(name: string): string {
  const clean = name.trim();
  if (!clean) return "TM";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function roleLabel(role: string): string {
  if (role === "HEAD") return "TRACK HEAD";
  if (role === "VICE_HEAD") return "VICE HEAD";
  return "CORE TEAM";
}

function RoleMemberCard({ member }: { member: PublicTeamMember }) {
  const isHead = member.trackTeamRole === "HEAD";
  const isVice = member.trackTeamRole === "VICE_HEAD";

  const theme = isHead
    ? {
        border: "#F5B82E",
        ring: "#FFBB35",
        badgeBg: "#FFBB35",
        badgeText: "#061526",
        cornerStrong: "rgba(255, 187, 53, 0.55)",
        cornerSoft: "rgba(255, 187, 53, 0.14)",
        glow: "rgba(255, 187, 53, 0.12)",
      }
    : isVice
    ? {
        border: "#3B82F6",
        ring: "#3B82F6",
        badgeBg: "#2563EB",
        badgeText: "#FFFFFF",
        cornerStrong: "rgba(59, 130, 246, 0.55)",
        cornerSoft: "rgba(59, 130, 246, 0.14)",
        glow: "rgba(59, 130, 246, 0.12)",
      }
    : {
        border: "#22C55E",
        ring: "#22C55E",
        badgeBg: "#22C55E",
        badgeText: "#042412",
        cornerStrong: "rgba(34, 197, 94, 0.55)",
        cornerSoft: "rgba(34, 197, 94, 0.14)",
        glow: "rgba(34, 197, 94, 0.12)",
      };

  return (
    <article
      className="group relative overflow-hidden rounded-[16px] px-4 py-5 flex flex-col items-center text-center transition-transform duration-200 hover:-translate-y-1 bg-white dark:bg-[#081A30]"
      style={{
        border: `1.5px solid ${theme.border}`,
        boxShadow: `0 10px 26px ${theme.glow}`,
      }}
    >
      {/* Top-Left Diagonal Corner Sheen (Reference Signature) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-9 -left-9 w-28 h-28 rotate-45 opacity-80 dark:opacity-100"
        style={{
          background: `linear-gradient(135deg, ${theme.cornerStrong} 0%, ${theme.cornerSoft} 45%, transparent 72%)`,
        }}
      />
      {/* Bottom-Right Diagonal Corner Sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-9 -right-9 w-28 h-28 rotate-45 opacity-80 dark:opacity-100"
        style={{
          background: `linear-gradient(315deg, ${theme.cornerStrong} 0%, ${theme.cornerSoft} 45%, transparent 72%)`,
        }}
      />

      {/* Circular Portrait Avatar with Role-Colored Ring */}
      <div
        className="relative z-10 w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-full overflow-hidden flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03] bg-[#061426]"
        style={{
          border: `3px solid ${theme.ring}`,
          boxShadow: `0 0 0 3px ${theme.cornerSoft}`,
        }}
      >
        {member.photoDataUrl ? (
          <img
            src={member.photoDataUrl}
            alt={member.name}
            loading="lazy"
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#0E2440] to-[#061426]">
            <span
              className="text-xl font-extrabold tracking-tight select-none"
              style={{ color: theme.ring }}
            >
              {getInitials(member.name)}
            </span>
          </div>
        )}
      </div>

      {/* Solid Role Pill Badge */}
      <span
        className="relative z-10 mt-3.5 inline-flex items-center justify-center px-3.5 py-0.5 rounded-full text-[10.5px] font-extrabold uppercase tracking-[1.1px] shadow-sm"
        style={{
          backgroundColor: theme.badgeBg,
          color: theme.badgeText,
        }}
      >
        {roleLabel(member.trackTeamRole)}
      </span>

      {/* Member Name */}
      <h4
        dir="auto"
        className="relative z-10 mt-2.5 inline-flex items-center justify-center gap-1.5 text-[15px] sm:text-[16px] font-bold leading-snug text-[#061526] dark:text-white"
      >
        <User className="w-3.5 h-3.5 shrink-0 text-[#64748B] dark:text-[#CBD5E1]" aria-hidden="true" />
        <span className="line-clamp-2">{member.name}</span>
      </h4>

      {/* LinkedIn CTA Button (Active when URL is set, subtle placeholder slot when not added yet) */}
      {member.linkedinUrl ? (
        <a
          href={member.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.name} on LinkedIn`}
          className="relative z-10 mt-3 inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-lg bg-[#1D63B8] hover:bg-[#0A66C2] text-white text-[12px] font-semibold shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35]"
        >
          <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] bg-white text-[#0A66C2] text-[9.5px] font-black leading-none">
            in
          </span>
          <span>LinkedIn</span>
          <ExternalLink className="w-3 h-3 opacity-90" aria-hidden="true" />
        </a>
      ) : (
        <span
          title="LinkedIn profile not added yet"
          className="relative z-10 mt-3 inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-lg border border-slate-300/60 dark:border-white/15 bg-slate-100/70 dark:bg-white/[0.04] text-slate-400 dark:text-slate-400/75 text-[12px] font-semibold select-none"
        >
          <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] bg-slate-400/40 dark:bg-white/20 text-white text-[9.5px] font-black leading-none">
            in
          </span>
          <span>LinkedIn</span>
        </span>
      )}
    </article>
  );
}

function PublicTeamsContent() {
  const searchParams = useSearchParams();
  const initialTrack = searchParams.get("track") || "ALL";

  const [tracks, setTracks] = useState<PublicTrackTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(initialTrack);
  const [isDark, setIsDark] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("theme") : null;
    if (saved === "light") {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light-mode");
      setIsDark(false);
    } else {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light-mode");
      setIsDark(true);
    }

    fetch("/api/teams/public", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setTracks(Array.isArray(d.tracks) ? d.tracks : []);
      })
      .catch(() => setTracks([]))
      .finally(() => setLoading(false));
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light-mode");
      localStorage.setItem("theme", "light");
      setIsDark(false);
    } else {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light-mode");
      localStorage.setItem("theme", "dark");
      setIsDark(true);
    }
  };

  const visibleTracks = useMemo(() => {
    return tracks.filter((t) => selectedTrackId === "ALL" || t.id === selectedTrackId);
  }, [tracks, selectedTrackId]);

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F7F5EE] dark:bg-[#051222] text-[#061526] dark:text-white transition-colors duration-200"
      style={{ fontFamily: "'Outfit', 'Inter', system-ui, sans-serif" }}
    >
      {/* Sticky Public Header — Pixel-Identical to Homepage */}
      <header className="sticky top-0 z-50 h-[72px] sm:h-[92px] w-full bg-white/95 dark:bg-[#071522]/95 backdrop-blur-md border-b border-[#E2D7C3] dark:border-slate-400/20 transition-colors duration-200">
        <div className="mx-auto flex h-full w-full max-w-[1760px] items-center justify-between gap-2 px-3.5 sm:px-[4.5%]">
          <Link href="/" className="flex items-center gap-2.5 sm:gap-4 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] rounded-lg">
            <div className="flex h-9 w-9 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1 sm:p-1.5 shadow-sm border border-[#E2D7C3] dark:border-transparent">
              <Image
                src="/logo_icon.png"
                alt="EELU Aswan Student Branch Official Logo"
                width={44}
                height={44}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <span className="hidden sm:block h-9 w-px bg-[#CBD5E1] dark:bg-slate-400/30" aria-hidden="true" />
            <div className="flex flex-col min-w-0">
              <span className="text-[15px] sm:text-[22px] font-bold tracking-tight text-[#061526] dark:text-white leading-tight truncate">
                EELU Aswan
              </span>
              <span className="text-[10.5px] sm:text-[14px] font-medium text-[#475569] dark:text-[#D5DFEB] leading-tight truncate">
                Student Branch
              </span>
            </div>
          </Link>

          <nav aria-label="Public navigation" className="hidden md:flex items-center gap-8">
            <Link
              href="/"
              className="py-2 text-[15px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#061526] dark:hover:text-white transition-colors"
            >
              Home
            </Link>
            <Link
              href="/#tracks-section"
              className="py-2 text-[15px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#061526] dark:hover:text-white transition-colors"
            >
              Tracks
            </Link>
            <Link
              href="/#governance-section"
              className="py-2 text-[15px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#061526] dark:hover:text-white transition-colors"
            >
              Our Team
            </Link>
            <span className="relative py-2 text-[15px] font-bold text-[#061526] dark:text-white">
              Track Teams
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full bg-[#FFBB35]"
              />
            </span>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg text-[#C88A1A] dark:text-[#FFBB35] hover:bg-[#FFBB35]/10 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="h-[19px] w-[19px] sm:h-5 sm:w-5" /> : <Moon className="h-[19px] w-[19px] sm:h-5 sm:w-5" />}
            </button>

            <span className="hidden sm:block h-6 w-px bg-[#CBD5E1] dark:bg-slate-400/25" aria-hidden="true" />

            <Link
              href="/login"
              className="inline-flex h-9 sm:h-11 items-center justify-center rounded-xl border border-[#061526]/70 dark:border-white/85 px-3 sm:px-5 text-xs sm:text-[15px] font-semibold whitespace-nowrap text-[#061526] dark:text-white hover:bg-[#061526]/5 dark:hover:bg-white/10 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="hidden sm:inline-flex h-9 sm:h-11 items-center justify-center rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] px-4 sm:px-5 text-xs sm:text-[15px] font-bold whitespace-nowrap text-[#061526] shadow-sm transition-colors"
            >
              Sign Up
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#CBD5E1] dark:border-slate-400/30 text-[#061526] dark:text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#E2D7C3] dark:border-slate-400/20 bg-white dark:bg-[#071522] px-5 py-4 space-y-1 shadow-xl">
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-2 rounded-lg text-[15px] font-semibold"
            >
              Home
            </Link>
            <Link
              href="/#tracks-section"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-2 rounded-lg text-[15px] font-semibold"
            >
              Tracks
            </Link>
            <Link
              href="/#governance-section"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2.5 px-2 rounded-lg text-[15px] font-semibold"
            >
              Our Team
            </Link>
            <span className="block py-2.5 px-2 rounded-lg text-[15px] font-bold text-[#A87112] dark:text-[#FFBB35]">
              Track Teams
            </span>
            <div className="pt-2 border-t border-[#E2D7C3] dark:border-slate-400/20">
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="flex h-11 w-full items-center justify-center rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] text-[15px] font-bold text-[#061526] shadow-sm transition-colors"
              >
                Sign Up
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section with Aswan Nile Panorama, Sweeping Gold Arc & Integrated Track Pills */}
      <section className="dark-preserve relative w-full overflow-hidden bg-[#051222]">
        {/* Right-side Aswan Nile Panorama */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-right opacity-85"
          style={{ backgroundImage: "url('/redesign/nile.webp')" }}
        />
        {/* Smooth Left-to-Right Navy Gradient + Bottom Fade */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #051222 0%, #051222 36%, rgba(5,18,34,0.82) 55%, rgba(5,18,34,0.22) 82%, rgba(5,18,34,0.35) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-28"
          style={{
            background: "linear-gradient(180deg, transparent 0%, #051222 100%)",
          }}
        />
        {/* Sweeping Golden Decorative Arc (Reference Detail) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 340"
          preserveAspectRatio="none"
          className="pointer-events-none hidden lg:block absolute inset-0 w-full h-full opacity-80"
        >
          <path
            d="M 920 -20 Q 720 120 755 360"
            fill="none"
            stroke="url(#heroGoldArc)"
            strokeWidth="2.5"
          />
          <defs>
            <linearGradient id="heroGoldArc" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFBB35" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#FFBB35" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFBB35" stopOpacity="0" />
            </linearGradient>
          </defs>
        </svg>

        <div className="relative z-10 mx-auto w-full max-w-[1440px] px-5 sm:px-8 pt-8 pb-7 sm:pt-11 sm:pb-9">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-[#D5DFEB] hover:text-[#FFBB35] transition-colors mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <div className="max-w-2xl">
            <p className="text-[11.5px] sm:text-xs font-bold uppercase tracking-[2.4px] text-[#FFBB35]">
              EELU ASWAN STUDENT BRANCH · TECHNICAL TEAMS
            </p>
            <h1 className="mt-2.5 text-[clamp(32px,4.2vw,54px)] font-extrabold tracking-tight leading-[1.06] text-white">
              Track <span className="text-[#FFBB35]">Teams</span> Directory
            </h1>
            <p className="mt-3 text-sm sm:text-[15.5px] leading-relaxed text-[#CBD5E1] max-w-xl">
              Meet the Track Heads, Vice Heads, and Core Team members mentoring students and leading technical workshops across every training track.
            </p>
          </div>

          {/* Integrated Track Filter Pills Row (Reference Style) */}
          <div className="mt-7 flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedTrackId("ALL")}
              className={`shrink-0 h-10 px-4 rounded-full text-xs sm:text-[13.5px] font-bold border transition-all cursor-pointer inline-flex items-center gap-2 ${
                selectedTrackId === "ALL"
                  ? "bg-[#FFBB35] text-[#061526] border-[#FFBB35] shadow-[0_4px_18px_rgba(255,187,53,0.35)]"
                  : "bg-[#081A30]/85 text-[#D5DFEB] border-white/20 hover:border-[#FFBB35]/70"
              }`}
            >
              <LayoutGrid className="w-4 h-4 shrink-0" />
              <span>All Tracks ({tracks.length})</span>
            </button>

            {tracks.map((t) => {
              const active = selectedTrackId === t.id;
              const identity = resolveTrackIdentity(t);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTrackId(t.id)}
                  className={`shrink-0 h-10 px-3.5 rounded-full text-xs sm:text-[13.5px] font-semibold border transition-all cursor-pointer inline-flex items-center gap-2 ${
                    active
                      ? "bg-[#FFBB35] text-[#061526] border-[#FFBB35] shadow-[0_4px_18px_rgba(255,187,53,0.35)]"
                      : "bg-[#081A30]/85 text-[#D5DFEB] border-white/20 hover:border-[#FFBB35]/70"
                  }`}
                >
                  <OfficialTrackIcon
                    iconKey={identity.iconKey}
                    color={active ? "#061526" : "#CBD5E1"}
                    className="w-4 h-4 shrink-0"
                  />
                  <span>{t.name}</span>
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded-full inline-flex items-center justify-center text-[11px] font-bold ${
                      active
                        ? "bg-[#061526]/15 text-[#061526]"
                        : "bg-white/10 text-[#CBD5E1]"
                    }`}
                  >
                    {t.members.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Directory */}
      <main className="flex-1 mx-auto w-full max-w-[1440px] px-5 sm:px-8 py-8 sm:py-12">
        {loading ? (
          <div className="rounded-[24px] border border-[#E2D7C3] dark:border-white/10 bg-white/70 dark:bg-[#07172C]/70 p-8 animate-pulse space-y-6">
            <div className="h-12 w-64 rounded-xl bg-slate-300/30 dark:bg-white/10" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-72 rounded-[18px] bg-slate-300/20 dark:bg-white/5" />
              ))}
            </div>
          </div>
        ) : visibleTracks.length === 0 ? (
          <div className="rounded-[24px] border border-[#E2D7C3] dark:border-white/10 bg-white dark:bg-[#07172C] py-16 px-6 text-center max-w-xl mx-auto">
            <Users className="w-10 h-10 text-[#C88A1A] dark:text-[#FFBB35] mx-auto mb-3 opacity-80" />
            <h2 className="text-lg font-bold">No tracks available</h2>
            <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#9CB0C9]">
              Select another track filter to view team members.
            </p>
            <button
              type="button"
              onClick={() => setSelectedTrackId("ALL")}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#FFBB35] px-5 text-sm font-bold text-[#061526] cursor-pointer"
            >
              Show All Tracks
            </button>
          </div>
        ) : (
          <div className="space-y-10 sm:space-y-12">
            {visibleTracks.map((track) => {
              const identity = resolveTrackIdentity(track);

              return (
                <section
                  key={track.id}
                  id={`track-${track.id}`}
                  className="relative overflow-hidden rounded-[24px] border border-[#D9C79E] dark:border-[#FFBB35]/30 bg-white dark:bg-[#07162A] shadow-[0_18px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                >
                  {/* Card Content */}
                  <div className="relative z-10 p-5 sm:p-7 lg:p-8 pb-16 sm:pb-24">
                    {/* Track Header Row */}
                    <div className="flex items-center gap-4 pb-6 border-b border-[#E2D7C3] dark:border-white/10">
                      <div
                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${identity.accentColor}22`,
                          borderColor: `${identity.accentColor}55`,
                        }}
                      >
                        <OfficialTrackIcon
                          iconKey={identity.iconKey}
                          color={identity.accentColor}
                          className="w-8 h-8 sm:w-9 sm:h-9"
                        />
                      </div>
                      <div>
                        <h2 className="text-2xl sm:text-[30px] font-extrabold tracking-tight text-[#061526] dark:text-white leading-tight">
                          {track.name}
                        </h2>
                        <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-[#475569] dark:text-[#CBD5E1]">
                          <Users className="w-4 h-4 text-[#C88A1A] dark:text-[#FFBB35]" />
                          <span>
                            {track.members.length}{" "}
                            {track.members.length === 1 ? "Member" : "Members"}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Centered Crown + TRACK LEADERSHIP Divider */}
                    <div className="mt-7 mb-7 flex items-center justify-center gap-3.5">
                      <span
                        className="h-px w-16 sm:w-28 bg-gradient-to-r from-transparent to-[#C88A1A]/70 dark:to-[#FFBB35]/70"
                        aria-hidden="true"
                      />
                      <span className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-extrabold uppercase tracking-[2.2px] text-[#A87112] dark:text-[#FFBB35]">
                        <Crown className="w-4 h-4 fill-current" aria-hidden="true" />
                        <span>Track Leadership</span>
                      </span>
                      <span
                        className="h-px w-16 sm:w-28 bg-gradient-to-l from-transparent to-[#C88A1A]/70 dark:to-[#FFBB35]/70"
                        aria-hidden="true"
                      />
                    </div>

                    {/* Members 3-Column Centered Grid (Gold Head / Blue Vice / Green Core) */}
                    {track.members.length === 0 ? (
                      <p className="py-10 text-center text-sm text-[#64748B] dark:text-[#9CB0C9]">
                        Track team roster will be announced soon.
                      </p>
                    ) : (
                      <div className="flex flex-wrap justify-center items-stretch gap-5">
                        {track.members.map((member) => (
                          <div
                            key={member.id}
                            className="w-full max-w-[270px] sm:w-[245px] lg:w-[260px]"
                          >
                            <RoleMemberCard member={member} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Bottom Aswan Nile Silhouette & Sweeping Gold Ribbon (Reference Signature) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-32 sm:h-40 overflow-hidden"
                  >
                    <div
                      className="absolute inset-0 bg-cover bg-bottom opacity-20 dark:opacity-35"
                      style={{ backgroundImage: "url('/redesign/nile.webp')" }}
                    />
                    <div
                      className="absolute inset-0 dark:hidden"
                      style={{
                        background:
                          "linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0.45) 65%, rgba(255,255,255,0.15) 100%)",
                      }}
                    />
                    <div
                      className="hidden dark:block absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, #07162A 0%, rgba(7,22,42,0.35) 65%, rgba(7,22,42,0.1) 100%)",
                      }}
                    />
                    <svg
                      viewBox="0 0 1440 160"
                      preserveAspectRatio="none"
                      className="absolute inset-x-0 bottom-0 w-full h-24 sm:h-32"
                    >
                      <path
                        d="M 620 160 Q 980 120 1440 18 L 1440 160 Z"
                        fill="#05101F"
                        fillOpacity="0.88"
                      />
                      <path
                        d="M 615 160 Q 990 120 1440 24"
                        fill="none"
                        stroke="url(#cardGoldRibbon)"
                        strokeWidth="4"
                      />
                      <path
                        d="M 860 160 Q 1160 132 1440 62"
                        fill="none"
                        stroke="#FFBB35"
                        strokeOpacity="0.4"
                        strokeWidth="2"
                      />
                      <defs>
                        <linearGradient id="cardGoldRibbon" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#FFBB35" stopOpacity="0.2" />
                          <stop offset="55%" stopColor="#FFBB35" stopOpacity="0.95" />
                          <stop offset="100%" stopColor="#FFE08A" stopOpacity="1" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Minimal Institutional Footer */}
      <footer className="mt-auto w-full bg-[#F1ECE1] dark:bg-[#051222] text-[#475569] dark:text-[#D5DFEB] border-t border-[#D6C8AF] dark:border-white/10">
        <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
          <p className="font-medium text-[#334155] dark:text-[#D5DFEB]">
            © {new Date().getFullYear()} EELU Aswan Student Branch
          </p>
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-semibold hover:text-[#C88A1A] dark:hover:text-[#FFBB35] transition-colors"
            >
              Home
            </Link>
            <Link
              href="/register"
              className="font-semibold hover:text-[#C88A1A] dark:hover:text-[#FFBB35] transition-colors"
            >
              Apply Now
            </Link>
            <Link
              href="/login"
              className="font-semibold hover:text-[#C88A1A] dark:hover:text-[#FFBB35] transition-colors"
            >
              Portal Sign In
            </Link>
            <Link
              href="/privacy"
              className="font-semibold hover:text-[#C88A1A] dark:hover:text-[#FFBB35] transition-colors"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function PublicTeamsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#051222] flex items-center justify-center text-sm text-[#9CB0C9]">
          Loading Track Teams...
        </div>
      }
    >
      <PublicTeamsContent />
    </Suspense>
  );
}
