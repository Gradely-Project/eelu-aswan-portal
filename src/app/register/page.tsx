"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  AlertCircle,
  Clock,
  GraduationCap,
  ArrowRight,
  ArrowLeft,
  User,
  Mail,
  Lock,
  Phone,
  Calendar,
  CreditCard,
  ChevronDown,
} from "lucide-react";

interface Track {
  id: string;
  name: string;
  description: string | null;
}

type TrackVisualKey = "ai" | "cyber" | "marketing" | "programming" | "web";

function resolveTrackVisual(name: string): TrackVisualKey {
  const lower = name.toLowerCase();
  if (lower.includes("artificial") || lower.includes("intelligence") || lower === "ai") return "ai";
  if (lower.includes("cyber") || lower.includes("security")) return "cyber";
  if (lower.includes("marketing")) return "marketing";
  if (lower.includes("programming") || lower.includes("code") || lower.includes("software")) return "programming";
  return "web";
}

const TRACK_VISUAL_CONFIG: Record<
  TrackVisualKey,
  {
    image: string;
    selectedCard: string;
    hoverCard: string;
    checkboxSelected: string;
    dropShadow: string;
  }
> = {
  ai: {
    image: "/redesign/ai.png",
    selectedCard:
      "border-[#A855F7] bg-gradient-to-b from-[#2A1648]/80 via-[#151535]/90 to-[#08162D] shadow-[0_0_24px_-4px_rgba(168,85,247,0.45)]",
    hoverCard: "hover:border-[#A855F7]/70 hover:bg-[#191438]/60",
    checkboxSelected: "bg-[#A855F7] border-[#A855F7]",
    dropShadow: "drop-shadow-[0_6px_14px_rgba(168,85,247,0.35)]",
  },
  cyber: {
    image: "/redesign/cybersecurity.png",
    selectedCard:
      "border-[#00D9FF] bg-gradient-to-b from-[#072B47]/85 via-[#07213B]/90 to-[#06182F] shadow-[0_0_24px_-4px_rgba(0,217,255,0.42)]",
    hoverCard: "hover:border-[#00D9FF]/70 hover:bg-[#07253F]/60",
    checkboxSelected: "bg-[#00D9FF] border-[#00D9FF]",
    dropShadow: "drop-shadow-[0_6px_14px_rgba(0,217,255,0.35)]",
  },
  marketing: {
    image: "/redesign/marketing.png",
    selectedCard:
      "border-[#00E5B0] bg-gradient-to-b from-[#062E32]/85 via-[#06222B]/90 to-[#06182A] shadow-[0_0_24px_-4px_rgba(0,229,176,0.42)]",
    hoverCard: "hover:border-[#00E5B0]/70 hover:bg-[#06272C]/60",
    checkboxSelected: "bg-[#00E5B0] border-[#00E5B0]",
    dropShadow: "drop-shadow-[0_6px_14px_rgba(0,229,176,0.35)]",
  },
  programming: {
    image: "/redesign/programming.png",
    selectedCard:
      "border-[#FF806B] bg-gradient-to-b from-[#3A192A]/85 via-[#22152A]/90 to-[#0A172B] shadow-[0_0_24px_-4px_rgba(255,128,107,0.42)]",
    hoverCard: "hover:border-[#FF806B]/70 hover:bg-[#2B1728]/60",
    checkboxSelected: "bg-[#FF806B] border-[#FF806B]",
    dropShadow: "drop-shadow-[0_6px_14px_rgba(255,128,107,0.35)]",
  },
  web: {
    image: "/redesign/web-development.png",
    selectedCard:
      "border-[#00A8FF] bg-gradient-to-b from-[#072B54]/85 via-[#072042]/90 to-[#061730] shadow-[0_0_24px_-4px_rgba(0,168,255,0.45)]",
    hoverCard: "hover:border-[#00A8FF]/70 hover:bg-[#082446]/60",
    checkboxSelected: "bg-[#00A8FF] border-[#00A8FF]",
    dropShadow: "drop-shadow-[0_6px_14px_rgba(0,168,255,0.38)]",
  },
};

export default function RegisterPage() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loadingTracks, setLoadingTracks] = useState(true);

  const [formData, setFormData] = useState({
    name: "",
    email: "", // Personal Email
    universityEmail: "", // University Email
    password: "",
    phone: "",
    college: "Information Technology (IT)", // Faculty: IT or BA
    academicYear: "Year 1 (First Year)", // Academic Year dropdown
    universityId: "", // University Student ID
  });

  const [selectedTrackIds, setSelectedTrackIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    fetch("/api/tracks")
      .then((res) => res.json())
      .then((data) => {
        if (data.tracks) setTracks(data.tracks);
        setLoadingTracks(false);
      })
      .catch(() => setLoadingTracks(false));
  }, []);

  const toggleTrack = (id: string) => {
    if (selectedTrackIds.includes(id)) {
      setSelectedTrackIds(selectedTrackIds.filter((tId) => tId !== id));
    } else {
      setSelectedTrackIds([...selectedTrackIds, id]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedTrackIds.length === 0) {
      setError("Please select at least one training track to enroll in.");
      return;
    }

    if (!formData.universityId.trim()) {
      setError("Please enter your University Student ID.");
      return;
    }

    const trimmedUniEmail = formData.universityEmail.trim().toLowerCase();
    if (!trimmedUniEmail) {
      setError("Official University Email (@eelu.edu.eg) is required for student verification.");
      return;
    }
    if (!trimmedUniEmail.endsWith("@eelu.edu.eg")) {
      setError("Official University Email must end with @eelu.edu.eg (e.g. your_id@eelu.edu.eg)");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          trackIds: selectedTrackIds,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to submit admission application.");
        setSubmitting(false);
        return;
      }

      setIsSuccess(true);
      setSubmitting(false);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  };

  const inputBaseClass =
    "dark-input h-[52px] w-full rounded-[13px] border border-[#4BA9DF]/65 bg-[#03162B] pl-11 pr-4 text-[15px] text-white placeholder-[#A8BED3]/70 transition-all duration-200 hover:border-[#4BA9DF] focus:border-[#00E5FF] focus:outline-none focus:ring-2 focus:ring-[#00E5FF]/25";

  return (
    <div
      className="dark-preserve min-h-screen w-full overflow-x-clip bg-gradient-to-b from-[#001329] via-[#03172E] to-[#001329] text-white font-sans relative pb-14"
      style={{
        backgroundImage:
          "radial-gradient(ellipse 75% 45% at 50% 0%, rgba(0, 168, 255, 0.14) 0%, rgba(3, 23, 46, 0.95) 60%, #001329 100%)",
      }}
    >
      {/* 1. Top Navigation */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1200px] items-center justify-between px-4 pt-5 sm:px-6 sm:pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-semibold text-white hover:text-[#00E5FF] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] rounded-lg px-1 py-1"
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2} aria-hidden="true" />
          <span>Back to home</span>
        </Link>
      </div>

      {/* 2 & 3. Academy Logo, Golden Aswan Panoramic Header, Title & Subtitle */}
      <header className="relative mx-auto w-full max-w-[1360px] px-4 pt-2 pb-7 sm:pb-9 text-center overflow-hidden">
        {/* Left & Right Golden Aswan Panoramic Artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 top-0 flex items-end justify-between overflow-hidden"
        >
          <img
            src="/redesign/aswan-skyline.png"
            alt=""
            className="hidden sm:block w-[42%] max-w-[520px] object-contain object-left-bottom opacity-80 -scale-x-100 [mask-image:linear-gradient(to_right,black_35%,transparent_98%)] select-none"
          />
          <img
            src="/redesign/aswan-skyline.png"
            alt=""
            className="hidden sm:block w-[42%] max-w-[520px] object-contain object-right-bottom opacity-85 [mask-image:linear-gradient(to_left,black_35%,transparent_98%)] select-none"
          />
        </div>

        {/* Center Logo & Heading */}
        <div className="relative z-10 flex flex-col items-center">
          <Link
            href="/"
            className="mb-3.5 inline-flex h-[70px] w-[70px] sm:h-[86px] sm:w-[86px] items-center justify-center rounded-2xl border border-[#2386C8]/80 bg-[#041B35]/95 p-2 shadow-[0_0_28px_rgba(0,229,255,0.2)] transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF]"
          >
            <Image
              src="/logo_icon.png"
              alt="EELU Aswan Student Branch Logo"
              width={72}
              height={72}
              className="h-full w-full object-contain"
              priority
            />
          </Link>

          <h1 className="text-[30px] sm:text-[42px] font-extrabold tracking-tight text-white leading-tight drop-shadow-sm">
            Student Sign Up
          </h1>
          <p className="mt-1.5 text-xs sm:text-[15px] font-medium text-[#D5E5F4]">
            EELU Aswan Branch &nbsp;&bull;&nbsp; Academy Season 2026–2027
          </p>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 mx-auto w-[calc(100%-24px)] sm:w-[94%] max-w-[1140px]">
        {isSuccess ? (
          <div className="rounded-[24px] border border-[#2386C8]/80 bg-gradient-to-b from-[#041B35]/95 to-[#06213D]/95 p-8 sm:p-12 text-center shadow-2xl">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#E9B85A]/40 bg-[#E9B85A]/15 text-[#E9B85A]">
              <Clock className="h-8 w-8" />
            </div>
            <h2 className="mb-2 text-2xl sm:text-3xl font-extrabold text-white">
              Application Submitted Successfully!
            </h2>
            <div className="mx-auto mb-7 max-w-lg rounded-2xl border border-[#2479A9]/60 bg-[#03162B] p-5 text-sm text-[#D5E5F4] leading-relaxed">
              <p className="mb-2 font-bold text-[#E9B85A]">
                Status: Pending Administrative Review
              </p>
              <p>
                Your registration has been queued for verification. Per branch governance policy, student portal access remains locked until your account is approved by the Main Administrator.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-4">
              <Link
                href="/login"
                className="inline-flex h-[52px] items-center gap-2 rounded-[13px] bg-gradient-to-r from-[#00BFFF] to-[#008CFF] px-7 text-sm font-bold text-white shadow-[0_8px_22px_-6px_rgba(0,168,255,0.5)] hover:brightness-110 transition-all"
              >
                <span>Go to Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/"
                className="inline-flex h-[52px] items-center gap-2 rounded-[13px] border border-[#4BA9DF]/70 bg-transparent px-7 text-sm font-semibold text-white hover:bg-white/5 transition-colors"
              >
                Return to Home
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-[18px] sm:rounded-[24px] border border-[#2386C8]/80 bg-gradient-to-b from-[#041B35]/95 to-[#06213D]/90 p-5 sm:p-9 lg:p-11 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-md">
            {error && (
              <div
                role="alert"
                className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-500/50 bg-rose-500/15 p-4 text-sm font-semibold text-rose-200"
              >
                <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-8">
              {/* 4. Personal & Academic Information */}
              <section aria-labelledby="personal-info-heading">
                <div className="mb-6 flex items-center gap-3 border-b border-[#2479A9]/60 pb-4">
                  <User className="h-6 w-6 sm:h-7 sm:w-7 text-[#00E5FF]" strokeWidth={1.9} aria-hidden="true" />
                  <h2
                    id="personal-info-heading"
                    className="text-[20px] sm:text-[26px] font-bold tracking-tight text-white"
                  >
                    Personal &amp; Academic Information
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-7 gap-y-5">
                  {/* ROW 1 — FULL WIDTH: Full Name */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="register-name"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      Full Name *
                    </label>
                    <div className="relative">
                      <User
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <input
                        id="register-name"
                        name="name"
                        type="text"
                        required
                        autoComplete="off"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Enter your full name"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  {/* ROW 2 — Personal Email & University Email */}
                  <div>
                    <label
                      htmlFor="register-email"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      Personal Email *
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <input
                        id="register-email"
                        name="email"
                        type="email"
                        required
                        autoComplete="off"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="name@gmail.com"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-university-email"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      University Email *
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <input
                        id="register-university-email"
                        name="universityEmail"
                        type="email"
                        required
                        autoComplete="off"
                        value={formData.universityEmail}
                        onChange={(e) => setFormData({ ...formData, universityEmail: e.target.value })}
                        placeholder="ID@eelu.edu.eg"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  {/* ROW 3 — Password & Phone / WhatsApp */}
                  <div>
                    <label
                      htmlFor="register-password"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      Password *
                    </label>
                    <div className="relative">
                      <Lock
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <input
                        id="register-password"
                        name="password"
                        type="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Enter password (min 6 chars)"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-phone"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      Phone / WhatsApp *
                    </label>
                    <div className="relative">
                      <Phone
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <input
                        id="register-phone"
                        name="phone"
                        type="tel"
                        required
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="01XXXXXXXXX"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>

                  {/* ROW 4 — Faculty / College & Academic Year */}
                  <div>
                    <label
                      htmlFor="register-college"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      Faculty / College *
                    </label>
                    <div className="relative">
                      <GraduationCap
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <select
                        id="register-college"
                        name="college"
                        value={formData.college}
                        onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                        className={`${inputBaseClass} appearance-none pr-10 cursor-pointer`}
                      >
                        <option value="Information Technology (IT)" className="bg-[#03162B] text-white">
                          Information Technology (IT)
                        </option>
                        <option value="Business Administration (BA)" className="bg-[#03162B] text-white">
                          Business Administration (BA)
                        </option>
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#A8BED3]"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="register-year"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      Academic Year *
                    </label>
                    <div className="relative">
                      <Calendar
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <select
                        id="register-year"
                        name="academicYear"
                        value={formData.academicYear}
                        onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })}
                        className={`${inputBaseClass} appearance-none pr-10 cursor-pointer`}
                      >
                        <option value="Year 1 (First Year)" className="bg-[#03162B] text-white">
                          Year 1 (First Year)
                        </option>
                        <option value="Year 2 (Second Year)" className="bg-[#03162B] text-white">
                          Year 2 (Second Year)
                        </option>
                        <option value="Year 3 (Third Year)" className="bg-[#03162B] text-white">
                          Year 3 (Third Year)
                        </option>
                        <option value="Year 4 (Fourth Year)" className="bg-[#03162B] text-white">
                          Year 4 (Fourth Year)
                        </option>
                        <option value="Graduate" className="bg-[#03162B] text-white">
                          Graduate
                        </option>
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#A8BED3]"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  {/* ROW 5 — FULL WIDTH: University Student ID */}
                  <div className="md:col-span-2">
                    <label
                      htmlFor="register-student-id"
                      className="mb-2 block text-[15px] sm:text-[16px] font-semibold text-white"
                    >
                      University Student ID *
                    </label>
                    <div className="relative">
                      <CreditCard
                        className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF]"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                      <input
                        id="register-student-id"
                        name="universityId"
                        type="text"
                        required
                        value={formData.universityId}
                        onChange={(e) => setFormData({ ...formData, universityId: e.target.value })}
                        placeholder="Enter your student ID"
                        className={inputBaseClass}
                      />
                    </div>
                  </div>
                </div>
              </section>

              {/* 5. Training Tracks Selection */}
              <section aria-labelledby="tracks-selection-heading" className="border-t border-[#2479A9]/60 pt-7">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-3">
                      <GraduationCap
                        className="h-6 w-6 sm:h-7 sm:w-7 text-[#00E5FF]"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                      <h2
                        id="tracks-selection-heading"
                        className="text-[20px] sm:text-[26px] font-bold tracking-tight text-white"
                      >
                        Choose Your Training Tracks *
                      </h2>
                    </div>
                    <p className="mt-1 pl-9 sm:pl-10 text-sm text-[#D5E5F4]">
                      Select one or more tracks.
                    </p>
                  </div>

                  <span
                    aria-live="polite"
                    className="inline-flex items-center rounded-full border border-[#00E5FF]/65 bg-[#03162B] px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#00E5FF]"
                  >
                    {selectedTrackIds.length} selected
                  </span>
                </div>

                {loadingTracks ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-[205px] rounded-[18px] animate-pulse border border-[#2386C8]/40 bg-[#03162B]"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    {tracks.map((t, idx) => {
                      const isSelected = selectedTrackIds.includes(t.id);
                      const visualKey = resolveTrackVisual(t.name);
                      const visual = TRACK_VISUAL_CONFIG[visualKey];
                      // On 2-column mobile grid, center the 5th card cleanly if odd count
                      const mobileCenterClass =
                        tracks.length % 2 === 1 && idx === tracks.length - 1
                          ? "col-span-2 max-w-[220px] mx-auto w-full md:col-span-1 md:max-w-none"
                          : "";

                      return (
                        <div
                          key={t.id}
                          role="checkbox"
                          aria-checked={isSelected}
                          tabIndex={0}
                          title={t.description || t.name}
                          onClick={() => toggleTrack(t.id)}
                          onKeyDown={(e) => {
                            if (e.key === " " || e.key === "Enter") {
                              e.preventDefault();
                              toggleTrack(t.id);
                            }
                          }}
                          className={`${mobileCenterClass} group relative flex min-h-[195px] sm:min-h-[212px] cursor-pointer select-none flex-col items-center justify-center rounded-[18px] border px-3 py-5 text-center transition-all duration-200 hover:-translate-y-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                            isSelected
                              ? visual.selectedCard
                              : `border-[#4BA9DF]/45 bg-[#03162B]/90 ${visual.hoverCard}`
                          }`}
                        >
                          {/* Top-Right Checkbox */}
                          <span
                            aria-hidden="true"
                            className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-[5px] border transition-colors duration-200 ${
                              isSelected
                                ? `${visual.checkboxSelected} text-white`
                                : "border-[#A8BED3]/60 bg-transparent"
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>

                          {/* Centered Transparent 3D Glass Icon */}
                          <div className="mb-3 flex h-[78px] w-[78px] sm:h-[96px] sm:w-[96px] items-center justify-center">
                            <img
                              src={visual.image}
                              alt={`${t.name} icon`}
                              className={`h-full w-full object-contain transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none ${visual.dropShadow} select-none pointer-events-none`}
                            />
                          </div>

                          {/* Centered Bold Track Title */}
                          <span className="text-[14px] sm:text-[15px] font-bold leading-snug text-white">
                            {t.name}
                          </span>

                          {t.description && (
                            <span className="sr-only" lang="ar" dir="rtl">
                              {t.description}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 6. Bottom Action Buttons */}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-4 border-t border-[#2479A9]/60 pt-7">
                <Link
                  href="/"
                  className="inline-flex h-[52px] items-center justify-center gap-2 rounded-[13px] border border-[#4BA9DF]/70 bg-transparent px-7 text-[15px] font-semibold text-white hover:bg-white/5 hover:border-[#00E5FF] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span>Cancel</span>
                </Link>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-[54px] items-center justify-center gap-2.5 rounded-[13px] bg-gradient-to-r from-[#00BFFF] to-[#008CFF] px-8 text-[15px] sm:text-[16px] font-bold text-white shadow-[0_8px_24px_-6px_rgba(0,168,255,0.55)] hover:brightness-110 active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#041B35]"
                >
                  <CheckCircle2 className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                  <span>{submitting ? "Submitting Application..." : "Submit Admission Request"}</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}
