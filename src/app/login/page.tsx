"use client";

import { useState, useEffect } from "react";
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

const VERSE_WORDS = {
  ar: ["وَأَنْ", "لَيْسَ", "لِلْإِنْسَانِ", "إِلَّا", "مَا", "سَعَىٰ"],
  en: ["Each", "person", "will", "have", "only", "what", "they", "strive", "for."],
};

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [isDark, setIsDark] = useState(true);

  const isAr = lang === "ar";
  const words = VERSE_WORDS[lang];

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
        @keyframes loginWordReveal {
          0% {
            opacity: 0;
            transform: translateY(16px) scale(0.96);
            filter: blur(6px);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0);
          }
        }
        @keyframes loginFadeUp {
          0% {
            opacity: 0;
            transform: translateY(10px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .login-word-reveal {
          display: inline-block;
          opacity: 0;
          animation: loginWordReveal 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .login-fade-up {
          opacity: 0;
          animation: loginFadeUp 0.6s ease-out forwards;
        }
        @media (prefers-reduced-motion: reduce) {
          .login-word-reveal,
          .login-fade-up {
            opacity: 1;
            animation: none;
            transform: none;
            filter: none;
          }
        }
      `}</style>

      {/* FORM HALF */}
      <div className="flex flex-col justify-between min-h-screen px-6 sm:px-10 lg:px-14 py-6 bg-white dark:bg-[#061526] order-2 lg:order-1">
        {/* Top Utility Bar */}
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 group">
            <img
              src="/redesign/logo.png"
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

      {/* EDITORIAL VISUAL & ANIMATED QURANIC VERSE HALF */}
      <aside className="dark-preserve relative min-h-[340px] lg:min-h-screen w-full overflow-hidden flex flex-col justify-end order-1 lg:order-2 bg-[#061526]">
        {/* Branded Aswan Background Image */}
        <img
          src="/redesign/hero-aswan.webp"
          alt="EELU Aswan Student Branch"
          className="absolute inset-0 h-full w-full object-cover object-[72%_center] select-none pointer-events-none"
        />

        {/* Deep Editorial Navy Gradient Overlay */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#05101F] via-[#061526]/70 to-[#061526]/25"
          aria-hidden="true"
        />

        {/* Subtle Geometric Lattice Pattern at Bottom */}
        <div
          className="absolute inset-x-0 bottom-0 h-[55%] opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255, 187, 53, 0.45) 1px, transparent 0)",
            backgroundSize: "24px 24px",
            maskImage: "linear-gradient(to top, black, transparent)",
            WebkitMaskImage: "linear-gradient(to top, black, transparent)",
          }}
          aria-hidden="true"
        />

        {/* Animated Quranic Verse & Tagline */}
        <div
          key={lang}
          className="relative z-10 px-8 sm:px-12 lg:px-14 pb-10 sm:pb-14 lg:pb-16 max-w-2xl"
        >
          {/* Short Golden Accent Bar */}
          <div
            className="w-12 h-1 rounded-full bg-[#FFBB35] mb-6 login-fade-up"
            style={{ animationDelay: "80ms" }}
            aria-hidden="true"
          />

          {/* Word-by-Word Animated Ayah */}
          <blockquote
            className={`font-extrabold text-white tracking-tight ${
              isAr
                ? "text-3xl sm:text-4xl lg:text-[46px] leading-[1.45]"
                : "text-3xl sm:text-4xl lg:text-[44px] leading-[1.2]"
            }`}
          >
            {words.map((word, idx) => (
              <span
                key={`${lang}-${idx}`}
                className="login-word-reveal"
                style={{
                  animationDelay: `${180 + idx * 280}ms`,
                  marginInlineEnd: "0.28em",
                }}
              >
                {word}
              </span>
            ))}
          </blockquote>

          {/* Surah Reference */}
          <p
            className="mt-4 text-sm sm:text-[15px] font-semibold text-[#FFBB35] login-fade-up"
            style={{ animationDelay: `${260 + words.length * 280}ms` }}
          >
            {isAr
              ? "سورة النجم، الآية 39"
              : "The meaning of the Quran, An-Najm 39"}
          </p>

          {/* Branch Tagline */}
          <p
            className="mt-5 text-sm sm:text-base text-slate-200/90 font-medium leading-relaxed login-fade-up"
            style={{ animationDelay: `${420 + words.length * 280}ms` }}
          >
            {isAr
              ? "تعلّم، ابنِ، ونافس مع فرع الجامعة المصرية للتعلم الإلكتروني بأسوان."
              : "Learn, build, and compete with EELU Aswan Student Branch."}
          </p>
        </div>
      </aside>
    </div>
  );
}
