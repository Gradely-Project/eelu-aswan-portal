"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Languages,
  Moon,
  Sun,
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
    const speedMs = isAr ? 65 : 42;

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

      router.push(safeRedirect);
      router.refresh();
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
      className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-[#061526] text-[#0F172A] dark:text-[#F5F7FA] transition-colors duration-200"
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
          background-color: #ffbb35;
          animation: loginCursorBlink 0.9s step-end infinite;
        }
      `}</style>

      {/* FORM HALF */}
      <div className="flex flex-col justify-between min-h-screen px-6 sm:px-10 lg:px-14 py-6 bg-white dark:bg-[#061526] order-2 lg:order-1">
        {/* Top Utility Bar */}
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group">
            <img
              src="/logo_icon.png"
              alt="EELU Aswan Student Branch"
              className="h-10 w-10 rounded-xl bg-white p-1 object-contain shadow-sm border border-slate-200/80 dark:border-slate-700/60 transition-transform duration-200 group-hover:scale-105"
            />
            <div className="leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight text-[#061526] dark:text-white">
                {isAr ? "فرع أسوان — EELU" : "EELU Aswan"}
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {isAr ? "البوابة الرسمية للفرع الطلابي" : "Student Branch Portal"}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0875C9] dark:hover:text-[#FFBB35] transition-colors px-2 py-1.5 rounded-lg"
            >
              {isAr ? (
                <ArrowRight className="w-4 h-4" />
              ) : (
                <ArrowLeft className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">
                {isAr ? "العودة إلى الموقع" : "Back to site"}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setLang(isAr ? "en" : "ar")}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0875C9] dark:hover:text-[#FFBB35] transition-colors px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              aria-label="Switch language"
            >
              <Languages className="w-4 h-4" />
              <span>{isAr ? "English" : "العربية"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-600 dark:text-[#FFBB35] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
              aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Form Area */}
        <main className="w-full max-w-[420px] mx-auto my-auto py-10">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-[#061526] dark:text-white mb-2">
              {isAr ? "تسجيل الدخول" : "Sign in"}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
              {isAr ? "ليس لديك حساب؟ " : "New to EELU Aswan? "}
              <Link
                href="/register"
                className="font-bold text-[#0875C9] dark:text-[#FFBB35] hover:underline"
              >
                {isAr ? "أنشئ حساباً" : "Create an account"}
              </Link>
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-3 text-rose-600 dark:text-rose-400 text-xs sm:text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div className="font-semibold leading-relaxed">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-bold text-slate-700 dark:text-slate-200 mb-2"
              >
                {isAr ? "البريد الإلكتروني" : "Email"}
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@eelu.edu.eg"
                className={`w-full h-12 rounded-2xl bg-slate-50 dark:bg-[#0B1D32] border border-slate-300/90 dark:border-slate-600/60 px-4 text-sm text-[#061526] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0875C9] dark:focus:border-[#FFBB35] focus:ring-2 focus:ring-[#0875C9]/15 dark:focus:ring-[#FFBB35]/15 transition-all ${
                  isAr ? "text-right" : "text-left"
                }`}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-bold text-slate-700 dark:text-slate-200"
                >
                  {isAr ? "كلمة المرور" : "Password"}
                </label>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`w-full h-12 rounded-2xl bg-slate-50 dark:bg-[#0B1D32] border border-slate-300/90 dark:border-slate-600/60 px-4 text-sm text-[#061526] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0875C9] dark:focus:border-[#FFBB35] focus:ring-2 focus:ring-[#0875C9]/15 dark:focus:ring-[#FFBB35]/15 transition-all ${
                    isAr ? "pl-11 text-right" : "pr-11 text-left"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className={`absolute top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors p-1.5 cursor-pointer ${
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
            </div>

            <div className="pt-2 space-y-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-full bg-[#0875C9] hover:bg-[#0663AB] active:scale-[0.99] text-white text-sm font-bold shadow-lg shadow-[#0875C9]/25 disabled:opacity-50 transition-all cursor-pointer"
              >
                {loading
                  ? isAr
                    ? "جاري تسجيل الدخول..."
                    : "Signing in..."
                  : isAr
                  ? "تسجيل الدخول"
                  : "Sign in"}
              </button>

              <Link
                href="/register"
                className="w-full h-12 rounded-full border border-slate-300 dark:border-slate-600/70 bg-transparent hover:bg-slate-50 dark:hover:bg-white/5 text-[#061526] dark:text-white text-sm font-bold flex items-center justify-center transition-colors"
              >
                {isAr ? "إنشاء حساب جديد" : "Create a new account"}
              </Link>
            </div>
          </form>
        </main>

        {/* Minimal Footer */}
        <footer className="text-center text-xs text-slate-400 dark:text-slate-500 pt-4">
          {isAr
            ? "© 2026 فرع الجامعة المصرية للتعلم الإلكتروني بأسوان"
            : "© 2026 EELU Aswan Student Branch"}
        </footer>
      </div>

      {/* EDITORIAL VISUAL & TYPEWRITER QURANIC VERSE HALF */}
      <aside className="dark-preserve relative min-h-[340px] lg:min-h-screen w-full overflow-hidden flex flex-col justify-end order-1 lg:order-2 bg-[#061526]">
        {/* Dedicated Editorial Aswan Study Photo */}
        <img
          src="/redesign/login-aswan.jpg"
          alt="EELU Aswan Student"
          className="absolute inset-0 h-full w-full object-cover object-center select-none pointer-events-none"
        />

        {/* Deep Editorial Navy Gradient Overlay */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#05101F] via-[#061526]/55 to-transparent"
          aria-hidden="true"
        />

        {/* Typewriter Quranic Verse (Clean & Minimal) */}
        <div className="relative z-10 px-8 sm:px-12 lg:px-14 pb-10 sm:pb-14 lg:pb-16 max-w-2xl">
          {/* Short Golden Accent Bar */}
          <div
            className="w-12 h-1 rounded-full bg-[#FFBB35] mb-6"
            aria-hidden="true"
          />

          {/* Smooth Grapheme-by-Grapheme Typewriter Ayah with Blinking Cursor */}
          <blockquote
            aria-label={VERSE_TEXT[lang]}
            className={`font-extrabold text-white tracking-tight min-h-[1.5em] ${
              isAr
                ? "text-3xl sm:text-4xl lg:text-[46px] leading-[1.45]"
                : "text-3xl sm:text-4xl lg:text-[44px] leading-[1.2]"
            }`}
          >
            <span>{displayedVerse}</span>
            <span className="login-caret" aria-hidden="true" />
          </blockquote>

          {/* Surah Reference */}
          <p
            className={`mt-4 text-sm sm:text-[15px] font-semibold text-[#FFBB35] transition-opacity duration-500 ${
              isTypingDone ? "opacity-100" : "opacity-0"
            }`}
          >
            {isAr
              ? "سورة النجم، الآية 39"
              : "The meaning of the Quran, An-Najm 39"}
          </p>
        </div>
      </aside>
    </div>
  );
}
