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
  Sun,
  Moon,
} from "lucide-react";
import {
  OfficialTrackIcon,
  resolveTrackIdentity,
} from "@/lib/trackIdentity";

interface Track {
  id: string;
  name: string;
  description: string | null;
  icon?: string | null;
  accentColor?: string | null;
  duration?: string | null;
  isActive?: boolean;
  registrationOpen?: boolean;
}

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
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("theme");
      if (saved === "light") {
        document.documentElement.classList.add("light-mode");
        document.documentElement.classList.remove("dark");
        setIsDark(false);
      } else {
        document.documentElement.classList.remove("light-mode");
        document.documentElement.classList.add("dark");
        setIsDark(true);
      }
    }
    fetch("/api/tracks?summary=true&registrationOnly=true", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data.tracks) setTracks(data.tracks);
        setLoadingTracks(false);
      })
      .catch(() => setLoadingTracks(false));
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.add("light-mode");
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
      setIsDark(false);
    } else {
      document.documentElement.classList.remove("light-mode");
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
      setIsDark(true);
    }
  };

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
    "h-[52px] w-full rounded-[13px] border border-[#CBD5E1] dark:border-slate-400/30 bg-[#F8FAFC] dark:bg-[#061527] pl-11 pr-4 text-[15px] text-[#061526] dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-400/80 transition-all duration-200 hover:border-[#C88A1A]/70 dark:hover:border-[#FFBE38]/60 focus:border-[#C88A1A] dark:focus:border-[#FFBE38] focus:outline-none focus:ring-2 focus:ring-[#FFBE38]/25";

  return (
    <div
      className="min-h-screen w-full overflow-x-clip bg-[#F8F6F0] dark:bg-[#061321] text-[#061526] dark:text-white font-sans relative pb-14 transition-colors duration-200"
      style={{ fontFamily: "'Outfit', 'Inter', system-ui, sans-serif" }}
    >
      {/* 1. Top Navigation */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1200px] items-center justify-between px-4 pt-5 sm:px-6 sm:pt-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-semibold text-[#061526] dark:text-white hover:text-[#C88A1A] dark:hover:text-[#FFBE38] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE38] rounded-lg px-1 py-1"
        >
          <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2} aria-hidden="true" />
          <span>Back to home</span>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          className="inline-flex items-center gap-2 rounded-xl border border-[#DCE3EC] dark:border-slate-400/25 bg-white dark:bg-[#0B1E34] px-3.5 py-2 text-xs font-semibold text-[#061526] dark:text-white hover:border-[#C88A1A] dark:hover:border-[#FFBE38] transition-colors cursor-pointer shadow-sm"
        >
          {isDark ? (
            <>
              <Sun className="h-4 w-4 text-[#FFBE38]" />
              <span>Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4 text-[#061526]" />
              <span>Dark Mode</span>
            </>
          )}
        </button>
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
            className="mb-3.5 inline-flex h-[70px] w-[70px] sm:h-[86px] sm:w-[86px] items-center justify-center rounded-2xl border border-[#E2D7C3] dark:border-slate-400/25 bg-white p-2 shadow-md transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE38]"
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

          <h1 className="text-[30px] sm:text-[42px] font-extrabold tracking-tight text-[#061526] dark:text-white leading-tight">
            Student Sign Up
          </h1>
          <p className="mt-1.5 text-xs sm:text-[15px] font-medium text-slate-600 dark:text-[#D5E5F4]">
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
          <div className="rounded-[18px] sm:rounded-[24px] border border-[#DCE3EC] dark:border-slate-400/20 bg-white dark:bg-[#0B1D33] p-5 sm:p-9 lg:p-11 shadow-xl dark:shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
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
                <div className="mb-6 flex items-center gap-3 border-b border-[#E2E8F0] dark:border-slate-400/20 pb-4">
                  <User className="h-6 w-6 sm:h-7 sm:w-7 text-[#C88A1A] dark:text-[#FFBE38]" strokeWidth={1.9} aria-hidden="true" />
                  <h2
                    id="personal-info-heading"
                    className="text-[20px] sm:text-[26px] font-bold tracking-tight text-[#061526] dark:text-white"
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
                    className="inline-flex items-center rounded-full border border-[#FFBE38]/60 bg-[#FFBE38]/12 px-4 py-1.5 text-xs sm:text-sm font-bold text-[#FFBE38]"
                  >
                    {selectedTrackIds.length} selected
                  </span>
                </div>

                {loadingTracks ? (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-[170px] rounded-[16px] animate-pulse border border-slate-400/20 bg-[#071A30]"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                    {tracks.map((t, idx) => {
                      const isSelected = selectedTrackIds.includes(t.id);
                      const identity = resolveTrackIdentity(t);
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
                          className={`${mobileCenterClass} group relative flex min-h-[164px] sm:min-h-[178px] cursor-pointer select-none flex-col items-center justify-center rounded-[16px] border px-3.5 py-5 text-center transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBE38] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                            isSelected
                              ? "border-[#C88A1A] dark:border-[#FFBE38] bg-[#FFFBEB] dark:bg-[#FFBE38]/[0.11]"
                              : "border-[#DCE3EC] dark:border-slate-400/25 bg-[#F8FAFC] dark:bg-[#071A30]/90 hover:border-[#C88A1A]/60 dark:hover:border-[#FFBE38]/55 hover:bg-white dark:hover:bg-[#0B223D]"
                          }`}
                        >
                          {/* Top-Right Gold Checkmark */}
                          <span
                            aria-hidden="true"
                            className={`absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-[6px] border transition-colors duration-200 ${
                              isSelected
                                ? "bg-[#FFBE38] border-[#FFBE38] text-[#061321]"
                                : "border-slate-400/50 bg-transparent"
                            }`}
                          >
                            {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>

                          {/* Centered Official Homepage Vector Track Icon */}
                          <div className="mb-3 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-[#071A30] border border-slate-400/20 p-2.5 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none">
                            <OfficialTrackIcon
                              iconKey={identity.iconKey}
                              name={t.name}
                              color={identity.accentColor}
                              className="h-full w-full"
                            />
                          </div>

                          {/* Centered Bold Track Title */}
                          <span className="text-[14px] sm:text-[14.5px] font-bold leading-snug text-[#061526] dark:text-white">
                            {t.name}
                          </span>

                          {identity.duration && (
                            <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-slate-300/75">
                              {identity.duration}
                            </span>
                          )}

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

              {/* Inline Error Banner Right Above Submit (Always Visible When Scrolled Down) */}
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border-2 border-rose-500/70 bg-rose-500/15 px-4 py-3.5 text-sm font-bold text-rose-700 dark:text-rose-200 flex items-start gap-3 shadow-[0_0_24px_rgba(244,63,94,0.22)]"
                >
                  <AlertCircle className="h-5 w-5 text-rose-500 dark:text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex-1">
                    <p className="text-[11px] uppercase tracking-wider text-rose-600 dark:text-rose-300 font-extrabold">
                      Please fix the following before submitting
                    </p>
                    <p className="mt-0.5">{error}</p>
                  </div>
                </div>
              )}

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

      {/* Floating Prominent Error Alert Card (Visible Regardless of Scroll Position) */}
      {error && !isSuccess && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-2rem)] max-w-lg rounded-2xl border-2 border-rose-500 bg-[#1F0A14]/95 dark:bg-[#220A14]/95 backdrop-blur-md px-5 py-4 text-white shadow-[0_20px_50px_rgba(244,63,94,0.4)] flex items-start gap-3.5"
        >
          <span className="w-9 h-9 rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5 text-rose-400" aria-hidden="true" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-extrabold uppercase tracking-wider text-rose-300">
              Registration Error
            </p>
            <p className="mt-0.5 text-sm font-semibold leading-snug text-white">
              {error}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-rose-200 hover:text-white text-xs font-bold px-2 py-1 rounded-lg hover:bg-white/10 cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
