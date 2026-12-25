"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Eye,
  EyeOff,
  Globe,
  GraduationCap,
  Home,
  Info,
  Lock,
  Mail,
  Moon,
  Sun,
  UserPlus,
} from "lucide-react";

const VERSE_TEXT = {
  ar: "وَأَنْ لَيْسَ لِلْإِنْسَانِ إِلَّا مَا سَعَىٰ",
  en: "Each person will have only what they strive for.",
};

function splitGraphemes(text: string, locale: string): string[] {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    const segmenter = new Intl.Segmenter(locale, { granularity: "grapheme" });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotInfo, setShowForgotInfo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [isDark, setIsDark] = useState(true);
  const [typedCount, setTypedCount] = useState(0);

  const isAr = lang === "ar";
  const graphemes = useMemo(
    () => splitGraphemes(VERSE_TEXT[lang], isAr ? "ar" : "en"),
    [lang, isAr]
  );
  const displayedVerse = graphemes.slice(0, typedCount).join("");
  const isTypingDone = typedCount >= graphemes.length;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme === "light") {
        setIsDark(false);
        document.documentElement.classList.add("light-mode");
        document.documentElement.classList.remove("dark");
      } else {
        setIsDark(true);
        document.documentElement.classList.remove("light-mode");
        document.documentElement.classList.add("dark");
      }

      const p = new URLSearchParams(window.location.search);
      if (p.get("suspended") === "1" || p.get("suspended") === "true") {
        setError(
          "⚠️ تم تجميد وتعليق حسابك بواسطة إدارة الفرع. برجاء مراجعة الإدارة والمشرفين."
        );
      }
    }
  }, []);

  // Smooth grapheme-by-grapheme typewriter animation (respects prefers-reduced-motion)
  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setTypedCount(graphemes.length);
      return;
    }

    setTypedCount(0);
    let current = 0;
    const speedMs = isAr ? 62 : 40;

    const timer = window.setInterval(() => {
      current += 1;
      setTypedCount(current);
      if (current >= graphemes.length) {
        window.clearInterval(timer);
      }
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [graphemes, isAr]);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.add("light-mode");
      document.documentElement.classList.remove("dark");
      if (typeof window !== "undefined") localStorage.setItem("theme", "light");
      setIsDark(false);
    } else {
      document.documentElement.classList.remove("light-mode");
      document.documentElement.classList.add("dark");
      if (typeof window !== "undefined") localStorage.setItem("theme", "dark");
      setIsDark(true);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(
          data.error ||
            (isAr
              ? "فشل تسجيل الدخول. تأكد من البريد الإلكتروني وكلمة المرور."
              : "Failed to sign in. Please verify your credentials.")
        );
        setLoading(false);
        return;
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("eelu_user_role", data.user.role);
        localStorage.setItem("eelu_user", JSON.stringify(data.user));
      }

      const params =
        typeof window !== "undefined"
          ? new URLSearchParams(window.location.search)
          : null;
      const from = params?.get("from");
      const safeRedirect =
        from && from.startsWith("/") && !from.startsWith("//")
          ? from
          : "/dashboard";

      // Use full navigation so the browser reliably commits the HttpOnly session cookie before hitting /dashboard
      window.location.href = safeRedirect;
    } catch {
      setError(
        isAr
          ? "حدث خطأ في الاتصال بالشبكة. يرجى المحاولة لاحقاً."
          : "Network error. Please try again later."
      );
      setLoading(false);
    }
  };

  return (
    <div
      dir={isAr ? "rtl" : "ltr"}
      style={{
        fontFamily: isAr
          ? "'Cairo', 'Tajawal', 'Outfit', system-ui, sans-serif"
          : "'Outfit', 'Inter', system-ui, sans-serif",
      }}
      className="min-h-screen lg:h-screen lg:overflow-hidden w-full flex flex-col bg-[#F5F7FA] dark:bg-[#06172B] text-[#172B45] dark:text-white transition-colors duration-200 overflow-x-clip"
    >
      <style jsx global>{`
        @keyframes loginCursorBlink {
          0%, 49% {
            opacity: 1;
          }
          50%, 100% {
            opacity: 0;
          }
        }
        .login-caret {
          display: inline-block;
          width: 3px;
          height: 0.9em;
          vertical-align: -0.1em;
          margin-inline-start: 6px;
          border-radius: 2px;
          background-color: #e8ae45;
          animation: loginCursorBlink 0.9s step-end infinite;
        }
      `}</style>

      {/* FULL-WIDTH INSTITUTIONAL TOP HEADER */}
      <header className="shrink-0 z-30 w-full h-16 bg-white/95 dark:bg-[#06172B]/95 backdrop-blur-md border-b border-[#DCE4ED] dark:border-[#96B4D2]/15 transition-colors duration-200">
        <div className="mx-auto flex h-full max-w-[1760px] items-center justify-between px-4 sm:px-8 gap-3">
          {/* Exact Homepage Brand Lockup (Fixed) */}
          <Link
            href="/"
            dir="ltr"
            className="flex items-center gap-3 sm:gap-3.5 group shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] rounded-lg"
          >
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm border border-[#E2D7C3] dark:border-transparent transition-transform duration-200 group-hover:scale-105">
              <img
                src="/logo_icon.png"
                alt="EELU Aswan Student Branch Official Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="h-8 w-px bg-[#CBD5E1] dark:bg-slate-400/30" aria-hidden="true" />
            <div className="flex flex-col min-w-0 text-left">
              <span className="text-[15px] sm:text-[19px] font-bold tracking-tight text-[#061526] dark:text-white leading-tight whitespace-nowrap">
                EELU Aswan
              </span>
              <span className="text-[11px] sm:text-[13px] font-medium text-[#475569] dark:text-[#D5DFEB] leading-tight whitespace-nowrap">
                Student Branch
              </span>
            </div>
          </Link>

          {/* Header Controls */}
          <div className="flex items-center gap-1.5 sm:gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[#172B45] dark:text-[#E2EAF4] hover:text-[#087BCB] dark:hover:text-[#E8AE45] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">
                {isAr ? "العودة إلى الموقع" : "Back to Website"}
              </span>
              {isAr ? (
                <ArrowLeft className="w-3.5 h-3.5 hidden sm:inline" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5 hidden sm:inline" />
              )}
            </Link>

            <span className="h-4 w-px bg-[#DCE4ED] dark:bg-[#96B4D2]/25" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setLang(isAr ? "en" : "ar")}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[#172B45] dark:text-[#E2EAF4] hover:text-[#087BCB] dark:hover:text-[#E8AE45] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              aria-label="Switch language"
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>{isAr ? "English" : "العربية"}</span>
            </button>

            <span className="h-4 w-px bg-[#DCE4ED] dark:bg-[#96B4D2]/25" aria-hidden="true" />

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#B88732] dark:text-[#E8AE45] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun className="w-4 h-4 sm:w-5 sm:h-5" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN SPLIT-SCREEN BODY (Fits 100vh on Desktop with zero scroll) */}
      <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 w-full">
        {/* LOGIN CARD SECTION */}
        <section className="lg:col-span-5 xl:col-span-5 flex flex-col justify-center items-center px-4 sm:px-8 py-5 sm:py-6 bg-[#F5F7FA] dark:bg-[#06172B] order-2 lg:order-1">
          <div className="w-full max-w-[440px] rounded-[22px] border border-[#DCE4ED] dark:border-[#96B4D2]/22 bg-white dark:bg-[#0B2038] p-5 sm:p-7 shadow-xl shadow-slate-900/5 dark:shadow-2xl dark:shadow-black/30 transition-colors duration-200">
            {/* Academic Cap Gold Ornament */}
            <div className="flex items-center justify-center gap-3 mb-3.5">
              <span className="h-px w-16 sm:w-20 bg-gradient-to-r from-transparent to-[#B88732]/60 dark:to-[#E8AE45]/70" />
              <GraduationCap
                className="w-7 h-7 text-[#B88732] dark:text-[#E8AE45] shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="h-px w-16 sm:w-20 bg-gradient-to-l from-transparent to-[#B88732]/60 dark:to-[#E8AE45]/70" />
            </div>

            {/* Heading & Welcoming Subtitle */}
            <div className="text-center mb-5">
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#172B45] dark:text-white mb-1.5">
                {isAr ? "تسجيل الدخول" : "Sign In"}
              </h1>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#A8B8CA] font-medium">
                {isAr ? (
                  <>
                    مرحبًا{" "}
                    <span className="font-bold text-[#B88732] dark:text-[#E8AE45]">
                      بعودتك
                    </span>
                    ، نأمل أن تكون بخير
                  </>
                ) : (
                  <>
                    Welcome{" "}
                    <span className="font-bold text-[#B88732] dark:text-[#E8AE45]">
                      back
                    </span>
                    , we hope you are doing well
                  </>
                )}
              </p>
            </div>

            {/* Error Alert */}
            {error && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/35 flex items-start gap-2.5 text-rose-600 dark:text-rose-400 text-xs sm:text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="font-semibold leading-relaxed">{error}</div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Field */}
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs sm:text-sm font-bold text-[#172B45] dark:text-[#D5DFEB] mb-1.5"
                >
                  {isAr ? "البريد الإلكتروني" : "Email Address"}
                </label>
                <div className="relative">
                  <Mail
                    className={`w-4 h-4 text-[#087BCB] dark:text-[#38BDF8] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isAr ? "right-4" : "left-4"
                    }`}
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@eelu.edu.eg"
                    className={`w-full h-12 rounded-xl bg-[#F1F5F9] dark:bg-[#102742] border border-[#DCE4ED] dark:border-[#96B4D2]/22 text-sm text-[#172B45] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#8FA4BD] focus:outline-none focus:border-[#087BCB] focus:ring-2 focus:ring-[#087BCB]/20 transition-all ${
                      isAr ? "pr-11 pl-4 text-right" : "pl-11 pr-4 text-left"
                    }`}
                  />
                </div>
              </div>

              {/* Password Field */}
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs sm:text-sm font-bold text-[#172B45] dark:text-[#D5DFEB] mb-1.5"
                >
                  {isAr ? "كلمة المرور" : "Password"}
                </label>
                <div className="relative">
                  <Lock
                    className={`w-4 h-4 text-[#087BCB] dark:text-[#38BDF8] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                      isAr ? "right-4" : "left-4"
                    }`}
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className={`w-full h-12 rounded-xl bg-[#F1F5F9] dark:bg-[#102742] border border-[#DCE4ED] dark:border-[#96B4D2]/22 text-sm text-[#172B45] dark:text-white placeholder:text-[#64748B] dark:placeholder:text-[#8FA4BD] focus:outline-none focus:border-[#087BCB] focus:ring-2 focus:ring-[#087BCB]/20 transition-all ${
                      isAr ? "pr-11 pl-11 text-right" : "pl-11 pr-11 text-left"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className={`absolute top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#A8B8CA] hover:text-[#172B45] dark:hover:text-white p-1.5 transition-colors cursor-pointer ${
                      isAr ? "left-2.5" : "right-2.5"
                    }`}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Forgot Password Action */}
                <div className={`mt-2 flex ${isAr ? "justify-end" : "justify-end"}`}>
                  <button
                    type="button"
                    onClick={() => setShowForgotInfo((prev) => !prev)}
                    className="text-xs font-semibold text-[#087BCB] dark:text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
                  </button>
                </div>

                {showForgotInfo && (
                  <div className="mt-2.5 p-3 rounded-xl bg-[#087BCB]/10 border border-[#087BCB]/25 flex items-start gap-2 text-xs text-[#172B45] dark:text-[#D5DFEB]">
                    <Info className="w-4 h-4 text-[#087BCB] dark:text-[#38BDF8] shrink-0 mt-0.5" />
                    <span>
                      {isAr
                        ? "لإعادة تعيين كلمة المرور بشكل آمن، يرجى التواصل مع إدارة فرع أسوان أو مشرف التراك الخاص بك."
                        : "To securely reset your password, please contact the EELU Aswan Branch administration or your track supervisor."}
                    </span>
                  </div>
                )}
              </div>

              {/* Primary Login Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 rounded-full bg-[#087BCB] hover:bg-[#0A8BE0] active:scale-[0.99] text-white text-sm sm:text-[15px] font-bold shadow-lg shadow-[#087BCB]/25 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087BCB] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B2038]"
                >
                  <span>
                    {loading
                      ? isAr
                        ? "جاري تسجيل الدخول..."
                        : "Signing in..."
                      : isAr
                      ? "تسجيل الدخول"
                      : "Sign In"}
                  </span>
                  {!loading &&
                    (isAr ? (
                      <ArrowLeft className="w-4 h-4" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    ))}
                </button>
              </div>
            </form>

            {/* Divider with "أو" / "OR" */}
            <div className="my-4 flex items-center gap-3">
              <span className="h-px flex-1 bg-[#DCE4ED] dark:bg-[#96B4D2]/20" />
              <span className="text-xs font-semibold text-[#64748B] dark:text-[#A8B8CA]">
                {isAr ? "أو" : "OR"}
              </span>
              <span className="h-px flex-1 bg-[#DCE4ED] dark:bg-[#96B4D2]/20" />
            </div>

            {/* Secondary Create Account Button (Gold Outline) */}
            <Link
              href="/register"
              className="w-full h-11 sm:h-12 rounded-full border border-[#B88732] dark:border-[#E8AE45] bg-transparent hover:bg-[#E8AE45]/10 active:scale-[0.99] text-[#172B45] dark:text-white text-sm sm:text-[15px] font-bold flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8AE45]"
            >
              <UserPlus className="w-4 h-4 text-[#B88732] dark:text-[#E8AE45]" />
              <span>{isAr ? "إنشاء حساب جديد" : "Create New Account"}</span>
            </Link>
          </div>

          {/* Elevated Developer Credit Directly Under Login Card */}
          <div className="mt-4 flex items-center justify-center gap-2 text-xs text-[#64748B] dark:text-[#A8B8CA]">
            <span>Developed by</span>
            <a
              href="https://www.linkedin.com/in/abdelrahman-mahmoud-6912801a0"
              target="_blank"
              rel="noopener noreferrer"
              title="Abdelrahman Mahmoud on LinkedIn"
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#0A66C2]/50 bg-[#0A66C2]/10 dark:bg-[#0A66C2]/20 px-3 py-1 text-xs font-bold text-[#0A66C2] dark:text-white hover:border-[#0A66C2] hover:bg-[#0A66C2] hover:text-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8AE45]"
            >
              <svg className="h-3.5 w-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              <span>Abdelrahman Mahmoud</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </a>
          </div>
        </section>

        {/* STUDENT VISUAL & QURANIC VERSE SECTION */}
        <aside className="dark-preserve lg:col-span-7 xl:col-span-7 relative min-h-[250px] sm:min-h-[300px] lg:min-h-0 lg:h-full w-full overflow-hidden flex flex-col justify-end order-1 lg:order-2 bg-[#06172B]">
          {/* Branded Bright Aswan Student Photography */}
          <img
            src="/redesign/login-aswan-v2.jpg"
            alt="EELU Aswan Student working on laptop"
            className="absolute inset-0 h-full w-full object-cover object-[50%_20%] sm:object-center select-none pointer-events-none"
          />

          {/* Balanced Dark Navy Bottom Gradient for Crisp Verse Readability */}
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#051324] via-[#06172B]/45 to-transparent"
            aria-hidden="true"
          />

          {/* Quranic Verse Block */}
          <div className="relative z-10 px-6 sm:px-12 pb-6 sm:pb-10 pt-12 text-center max-w-3xl mx-auto w-full">
            {/* Smooth Typewriter Quranic Ayah with Blinking Gold Cursor */}
            <blockquote
              aria-label={VERSE_TEXT[lang]}
              className={`font-extrabold text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)] min-h-[1.45em] ${
                isAr
                  ? "text-2xl sm:text-4xl lg:text-[42px] leading-[1.45]"
                  : "text-xl sm:text-3xl lg:text-[36px] leading-[1.25]"
              }`}
            >
              <span>{displayedVerse}</span>
              <span className="login-caret" aria-hidden="true" />
            </blockquote>

            {/* Golden Divider with Open Book Icon */}
            <div
              className={`mt-3.5 flex items-center justify-center gap-3 transition-opacity duration-500 ${
                isTypingDone ? "opacity-100" : "opacity-0"
              }`}
            >
              <span className="h-px w-20 sm:w-32 bg-gradient-to-r from-transparent to-[#E8AE45]/80" />
              <BookOpen className="w-4 h-4 text-[#E8AE45] shrink-0" aria-hidden="true" />
              <span className="h-px w-20 sm:w-32 bg-gradient-to-l from-transparent to-[#E8AE45]/80" />
            </div>

            {/* Surah Reference Pill */}
            <div
              className={`mt-2.5 flex justify-center transition-opacity duration-500 ${
                isTypingDone ? "opacity-100" : "opacity-0"
              }`}
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E8AE45]/50 bg-[#06172B]/80 backdrop-blur-sm px-4 py-1 text-xs sm:text-sm font-semibold text-[#E8AE45]">
                {isAr
                  ? "سورة النجم، الآية 39"
                  : "Surah An-Najm, Ayah 39"}
              </span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
