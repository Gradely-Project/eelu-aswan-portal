"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Menu,
  Moon,
  Search,
  Sun,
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
  if (role === "HEAD") return "Track Head";
  if (role === "VICE_HEAD") return "Vice Head";
  return "Core Team";
}

function TeamMemberCard({
  member,
  trackAccent,
}: {
  member: PublicTeamMember;
  trackAccent: string;
}) {
  const isHead = member.trackTeamRole === "HEAD";
  const isVice = member.trackTeamRole === "VICE_HEAD";

  const ringClass = isHead
    ? "border-[#FFBB35] ring-2 ring-[#FFBB35]/20"
    : isVice
    ? "border-[#7ABFFF]/80 ring-2 ring-[#7ABFFF]/15"
    : "border-[#D6C8AF] dark:border-white/20";

  const badgeStyle = isHead
    ? "bg-[#FFBB35]/15 text-[#9A6500] dark:text-[#FFBB35] border-[#FFBB35]/40"
    : isVice
    ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-400/35"
    : "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-400/25";

  return (
    <article
      className={`group relative flex flex-col items-center text-center rounded-2xl border px-5 py-6 transition-all duration-200 hover:-translate-y-0.5 ${
        isHead
          ? "bg-white dark:bg-[#0B1E36] border-[#E5C98B] dark:border-[#FFBB35]/35 shadow-[0_8px_28px_rgba(6,21,38,0.06)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.3)]"
          : "bg-white dark:bg-[#0A1A2F] border-[#E2D7C3] dark:border-white/10 hover:border-[#C88A1A]/50 dark:hover:border-[#FFBB35]/35 shadow-sm"
      }`}
    >
      {/* Subtle top accent line for Head */}
      {isHead && (
        <span
          aria-hidden="true"
          className="absolute inset-x-6 top-0 h-[2.5px] rounded-b-full bg-gradient-to-r from-transparent via-[#FFBB35] to-transparent"
        />
      )}

      {/* Portrait Frame */}
      <div
        className={`relative w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden border-2 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-[1.03] ${ringClass}`}
        style={{
          background: member.photoDataUrl
            ? undefined
            : `radial-gradient(circle at 30% 25%, ${trackAccent}26, #0A1A2F 78%)`,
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
          <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#FFBB35] select-none">
            {getInitials(member.name)}
          </span>
        )}
      </div>

      {/* Role Pill */}
      <span
        className={`mt-4 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-[1px] border ${badgeStyle}`}
      >
        {roleLabel(member.trackTeamRole)}
      </span>

      {/* Name */}
      <h4
        dir="auto"
        className="mt-2.5 text-[16px] sm:text-[17px] font-bold leading-snug text-[#061526] dark:text-white line-clamp-2"
      >
        {member.name}
      </h4>

      {/* Optional LinkedIn Link */}
      {member.linkedinUrl && (
        <a
          href={member.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${member.name} on LinkedIn`}
          title={`${member.name} on LinkedIn`}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A66C2] dark:text-[#7ABFFF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] rounded px-1.5 py-0.5"
        >
          <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
          </svg>
          <span>LinkedIn</span>
        </a>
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
  const [searchQuery, setSearchQuery] = useState("");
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

  const totalMembers = useMemo(
    () => tracks.reduce((sum, t) => sum + t.members.length, 0),
    [tracks]
  );

  const visibleTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks
      .filter((t) => selectedTrackId === "ALL" || t.id === selectedTrackId)
      .map((t) => {
        if (!q) return t;
        const trackMatch = t.name.toLowerCase().includes(q);
        const filteredMembers = trackMatch
          ? t.members
          : t.members.filter(
              (m) =>
                m.name.toLowerCase().includes(q) ||
                roleLabel(m.trackTeamRole).toLowerCase().includes(q)
            );
        return { ...t, members: filteredMembers };
      })
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.members.length > 0);
  }, [tracks, selectedTrackId, searchQuery]);

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F7F5EE] dark:bg-[#061526] text-[#061526] dark:text-white transition-colors duration-200"
      style={{ fontFamily: "'Outfit', 'Inter', system-ui, sans-serif" }}
    >
      {/* Sticky Public Header — identical brand rhythm to Homepage */}
      <header className="sticky top-0 z-50 w-full h-[80px] sm:h-[88px] border-b border-[#E2D7C3] dark:border-slate-400/20 bg-white/95 dark:bg-[#071522]/95 backdrop-blur-md transition-colors duration-200">
        <div className="mx-auto flex h-full w-full max-w-[1760px] items-center justify-between gap-4 px-5 sm:px-[4.5%]">
          <Link href="/" className="flex items-center gap-3.5 shrink-0 group">
            <div className="h-11 w-11 sm:h-12 sm:w-12 rounded-xl overflow-hidden bg-white shadow-sm ring-1 ring-black/5 dark:ring-white/15 shrink-0">
              <img
                src="/logo.jpeg"
                alt="EELU Aswan Student Branch"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="leading-tight">
              <p className="text-[17px] sm:text-[19px] font-extrabold tracking-tight text-[#061526] dark:text-white">
                EELU Aswan
              </p>
              <p className="text-[11.5px] sm:text-[12.5px] font-medium text-[#64748B] dark:text-[#9CB0C9]">
                Student Branch
              </p>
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
            <span className="relative py-2 text-[15px] font-bold text-[#061526] dark:text-white">
              Track Teams
              <span
                aria-hidden="true"
                className="absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full bg-[#FFBB35]"
              />
            </span>
            <Link
              href="/#governance-section"
              className="py-2 text-[15px] font-semibold text-[#475569] dark:text-[#CBD5E1] hover:text-[#061526] dark:hover:text-white transition-colors"
            >
              Leadership
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-4 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg text-[#C88A1A] dark:text-[#FFBB35] hover:bg-[#FFBB35]/10 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>

            <span className="hidden sm:block h-6 w-px bg-[#CBD5E1] dark:bg-slate-400/30" aria-hidden="true" />

            <Link
              href="/login"
              className="inline-flex h-9 sm:h-11 items-center justify-center rounded-xl border border-[#061526]/70 dark:border-white/85 px-3 sm:px-5 text-xs sm:text-[15px] font-semibold whitespace-nowrap text-[#061526] dark:text-white hover:bg-[#061526]/5 dark:hover:bg-white/10 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="inline-flex h-9 sm:h-11 items-center justify-center rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] px-3 sm:px-5 text-xs sm:text-[15px] font-bold whitespace-nowrap text-[#061526] shadow-sm transition-colors"
            >
              Sign Up
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CBD5E1] dark:border-slate-400/30 text-[#061526] dark:text-white cursor-pointer"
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
              Leadership
            </Link>
          </div>
        )}
      </header>

      {/* Panoramic Aswan Hero Banner */}
      <section className="dark-preserve relative w-full overflow-hidden border-b border-[#E2D7C3] dark:border-white/10 bg-[#061526]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-right opacity-45"
          style={{ backgroundImage: "url('/redesign/nile.webp')" }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#061526] via-[#061526]/90 to-[#061526]/35"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%] py-10 sm:py-14">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-[#D5DFEB] hover:text-[#FFBB35] transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-[11.5px] sm:text-xs font-bold uppercase tracking-[2.2px] text-[#FFBB35]">
                EELU Aswan Student Branch · Technical Teams
              </p>
              <h1 className="mt-2 text-[clamp(30px,4vw,52px)] font-extrabold tracking-tight leading-[1.08] text-white">
                Track <span className="text-[#FFBB35]">Teams</span> Directory
              </h1>
              <p className="mt-3 text-sm sm:text-[16px] leading-relaxed text-[#CBD5E1]">
                Meet the Track Heads, Vice Heads, and Core Team members mentoring students and leading technical workshops across every training track.
              </p>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <div className="rounded-xl border border-white/15 bg-[#0A1E35]/80 backdrop-blur-sm px-4 py-2.5 text-center min-w-[100px]">
                <p className="text-xl sm:text-2xl font-extrabold text-[#FFBB35] leading-none">
                  {tracks.length}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Tracks
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-[#0A1E35]/80 backdrop-blur-sm px-4 py-2.5 text-center min-w-[100px]">
                <p className="text-xl sm:text-2xl font-extrabold text-white leading-none">
                  {totalMembers}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                  Members
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="sticky top-[80px] sm:top-[88px] z-30 border-b border-[#E2D7C3] dark:border-white/10 bg-[#F7F5EE]/95 dark:bg-[#061526]/95 backdrop-blur-md">
        <div className="mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%] py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Track Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedTrackId("ALL")}
              className={`shrink-0 h-9 px-4 rounded-full text-xs sm:text-[13.5px] font-semibold border transition-colors cursor-pointer ${
                selectedTrackId === "ALL"
                  ? "bg-[#FFBB35] text-[#061526] border-[#FFBB35]"
                  : "bg-white dark:bg-[#0A1A2F] text-[#475569] dark:text-[#CBD5E1] border-[#D6C8AF] dark:border-white/15 hover:border-[#FFBB35]/60"
              }`}
            >
              All Tracks ({tracks.length})
            </button>
            {tracks.map((t) => {
              const active = selectedTrackId === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTrackId(t.id)}
                  className={`shrink-0 h-9 px-3.5 rounded-full text-xs sm:text-[13.5px] font-semibold border transition-colors cursor-pointer inline-flex items-center gap-2 ${
                    active
                      ? "bg-[#FFBB35] text-[#061526] border-[#FFBB35]"
                      : "bg-white dark:bg-[#0A1A2F] text-[#475569] dark:text-[#CBD5E1] border-[#D6C8AF] dark:border-white/15 hover:border-[#FFBB35]/60"
                  }`}
                >
                  <span>{t.name}</span>
                  <span
                    className={`text-[11px] font-bold px-1.5 py-0.2 rounded-full ${
                      active
                        ? "bg-[#061526]/15 text-[#061526]"
                        : "bg-black/5 dark:bg-white/10 text-[#64748B] dark:text-[#9CB0C9]"
                    }`}
                  >
                    {t.members.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Member / Track Search */}
          <div className="relative w-full md:w-72 shrink-0">
            <Search className="w-4 h-4 text-[#64748B] dark:text-[#9CB0C9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search member or track..."
              className="w-full h-10 rounded-xl border border-[#D6C8AF] dark:border-white/15 bg-white dark:bg-[#0A1A2F] pl-10 pr-3.5 text-sm text-[#061526] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#8FA3B8] focus:outline-none focus:border-[#FFBB35]"
            />
          </div>
        </div>
      </section>

      {/* Main Directory */}
      <main className="flex-1 mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%] py-10 sm:py-14">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-64 rounded-2xl border border-[#E2D7C3] dark:border-white/10 bg-white/60 dark:bg-[#0A1A2F]/60 animate-pulse"
              />
            ))}
          </div>
        ) : visibleTracks.length === 0 ? (
          <div className="rounded-2xl border border-[#E2D7C3] dark:border-white/10 bg-white dark:bg-[#0A1A2F] py-16 px-6 text-center max-w-xl mx-auto">
            <Users className="w-10 h-10 text-[#C88A1A] dark:text-[#FFBB35] mx-auto mb-3 opacity-80" />
            <h2 className="text-lg font-bold">No matching team members found</h2>
            <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#9CB0C9]">
              Try clearing your search filter or selecting another training track.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedTrackId("ALL");
                setSearchQuery("");
              }}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-[#FFBB35] px-5 text-sm font-bold text-[#061526] cursor-pointer"
            >
              Show All Tracks
            </button>
          </div>
        ) : (
          <div className="space-y-14 sm:space-y-16">
            {visibleTracks.map((track) => {
              const identity = resolveTrackIdentity(track);
              const heads = track.members.filter(
                (m) => m.trackTeamRole === "HEAD" || m.trackTeamRole === "VICE_HEAD"
              );
              const coreTeam = track.members.filter(
                (m) => m.trackTeamRole !== "HEAD" && m.trackTeamRole !== "VICE_HEAD"
              );

              return (
                <section
                  key={track.id}
                  id={`track-${track.id}`}
                  className="rounded-3xl border border-[#E2D7C3] dark:border-white/10 bg-[#FCFBF8] dark:bg-[#07182B]/80 p-6 sm:p-8 lg:p-10 shadow-sm"
                >
                  {/* Track Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E2D7C3] dark:border-white/10">
                    <div className="flex items-center gap-4">
                      <div
                        className="w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${identity.accentColor}18`,
                          borderColor: `${identity.accentColor}45`,
                        }}
                      >
                        <OfficialTrackIcon
                          iconKey={identity.iconKey}
                          color={identity.accentColor}
                          className="w-8 h-8"
                        />
                      </div>
                      <div>
                        <h2 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#061526] dark:text-white leading-tight">
                          {track.name}
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs sm:text-[13px] font-medium text-[#64748B] dark:text-[#9CB0C9]">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#C88A1A] dark:text-[#FFBB35]" />
                            {track.members.length}{" "}
                            {track.members.length === 1 ? "Member" : "Members"}
                          </span>
                          {track.duration && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-[#C88A1A] dark:text-[#FFBB35]" />
                              {track.duration}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/register`}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#061526]/20 dark:border-white/20 bg-white dark:bg-white/5 px-4 text-xs sm:text-[13.5px] font-bold text-[#061526] dark:text-white hover:border-[#FFBB35] hover:text-[#9A6500] dark:hover:text-[#FFBB35] transition-colors shrink-0 self-start sm:self-auto"
                    >
                      <span>Join This Track</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>

                  {track.members.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#64748B] dark:text-[#9CB0C9]">
                      Track team roster will be announced soon.
                    </p>
                  ) : (
                    <div className="space-y-9">
                      {/* Track Leadership: Head & Vice Head */}
                      {heads.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-center gap-3">
                            <span className="h-px w-8 bg-[#C88A1A]/40 dark:bg-[#FFBB35]/35" aria-hidden="true" />
                            <h3 className="text-[11.5px] font-bold uppercase tracking-[2px] text-[#A87112] dark:text-[#FFBB35]">
                              Track Leadership
                            </h3>
                            <span className="h-px w-8 bg-[#C88A1A]/40 dark:bg-[#FFBB35]/35" aria-hidden="true" />
                          </div>

                          <div className="flex flex-wrap justify-center items-stretch gap-5">
                            {heads.map((member) => (
                              <div
                                key={member.id}
                                className="w-full max-w-[300px] sm:w-[calc(50%-10px)] sm:max-w-[270px] lg:w-[260px]"
                              >
                                <TeamMemberCard
                                  member={member}
                                  trackAccent={identity.accentColor}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Core Team */}
                      {coreTeam.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex items-center justify-center gap-3">
                            <span className="h-px w-8 bg-slate-400/35" aria-hidden="true" />
                            <h3 className="text-[11.5px] font-bold uppercase tracking-[2px] text-[#64748B] dark:text-[#9CB0C9]">
                              Core Team ({coreTeam.length})
                            </h3>
                            <span className="h-px w-8 bg-slate-400/35" aria-hidden="true" />
                          </div>

                          <div className="flex flex-wrap justify-center items-stretch gap-5">
                            {coreTeam.map((member) => (
                              <div
                                key={member.id}
                                className="w-full max-w-[300px] sm:w-[calc(50%-10px)] sm:max-w-[260px] lg:w-[calc(25%-15px)] lg:max-w-[245px]"
                              >
                                <TeamMemberCard
                                  member={member}
                                  trackAccent={identity.accentColor}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </main>

      {/* Minimal Institutional Footer */}
      <footer className="mt-auto w-full bg-[#F1ECE1] dark:bg-[#061526] text-[#475569] dark:text-[#D5DFEB] border-t border-[#D6C8AF] dark:border-slate-400/20">
        <div className="mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%] py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
          <p className="font-medium text-[#334155] dark:text-[#D5DFEB]">
            © {new Date().getFullYear()} EELU Aswan Student Branch
          </p>
          <div className="flex items-center gap-4">
            <Link href="/" className="font-semibold hover:text-[#C88A1A] dark:hover:text-[#FFBB35] transition-colors">
              Home
            </Link>
            <Link href="/register" className="font-semibold hover:text-[#C88A1A] dark:hover:text-[#FFBB35] transition-colors">
              Apply Now
            </Link>
            <Link href="/login" className="font-semibold hover:text-[#C88A1A] dark:hover:text-[#FFBB35] transition-colors">
              Portal Sign In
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
        <div className="min-h-screen bg-[#061526] flex items-center justify-center text-sm text-[#9CB0C9]">
          Loading Track Teams...
        </div>
      }
    >
      <PublicTeamsContent />
    </Suspense>
  );
}
