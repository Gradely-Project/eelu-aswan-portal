"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AswanBrand from "@/components/AswanBrand";
import TrackCard from "@/components/TrackCard";
import {
  LogIn,
  AlertCircle,
  Clock,
  Code,
  Shield,
  Cpu,
  Palette,
  Briefcase,
  TrendingUp,
  Megaphone,
  ArrowRight,
  Sparkles,
  Layers,
  Crown,
  Award,
  ShieldCheck,
  UserCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Zap,
  Sun,
  Moon,
  MessageCircle,
  GraduationCap,
  Users,
  Menu,
  X,
} from "lucide-react";

interface Leader {
  id: string;
  name: string;
  roleTitle: string;
  affiliation?: string | null;
  contactLink?: string | null;
  displayOrder: number;
}

export default function LandingPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);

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

  // Dynamic leadership list & active tracks list
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [dynamicTracks, setDynamicTracks] = useState<any[]>([]);
  const [tracksLoaded, setTracksLoaded] = useState(false);
  const [leadersLoaded, setLeadersLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/leadership", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.leaders)) {
          setLeaders(data.leaders);
        }
      })
      .catch(() => {})
      .finally(() => setLeadersLoaded(true));

    fetch("/api/tracks", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.tracks)) {
          setDynamicTracks(data.tracks);
        }
      })
      .catch(() => {})
      .finally(() => setTracksLoaded(true));
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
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
        setError(data.error || "Failed to sign in.");
        setLoading(false);
        return;
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("eelu_user_role", data.user.role);
        localStorage.setItem("eelu_user", JSON.stringify(data.user));
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again later.");
      setLoading(false);
    }
  };

  const setDemoCredentials = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const tracks = [
    {
      name: "Artificial Intelligence",
      icon: Cpu,
      tag: "LIMITED SEATS",
      tagColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
      description: "Machine Learning, Deep Learning, computer vision, and hands-on AI model deployment.",
      duration: "10 Weeks",
      level: "Intermediate to Advanced",
    },
    {
      name: "Programming",
      icon: Code,
      tag: "CORE TRACK",
      tagColor: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      description: "Data Structures, Algorithms, problem solving, OOP, and software engineering principles.",
      duration: "8 Weeks",
      level: "All Levels",
    },
    {
      name: "Cyber Security",
      icon: Shield,
      tag: "OPEN NOW",
      tagColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      description: "Network security, ethical hacking fundamentals, vulnerability scanning, and defense.",
      duration: "8 Weeks",
      level: "Beginner to Intermediate",
    },
    {
      name: "Web Development",
      icon: Code,
      tag: "ACTIVE",
      tagColor: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30",
      description: "Full-stack architecture, modern React frameworks, REST APIs, and database engineering.",
      duration: "10 Weeks",
      level: "Intermediate to Advanced",
    },
    {
      name: "Career Support",
      icon: Briefcase,
      tag: "ENROLLING",
      tagColor: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
      description: "Technical CV writing, LinkedIn optimization, mock interviews, and industry freelancing.",
      duration: "6 Weeks",
      level: "All Levels",
    },
    {
      name: "Financial Analysis",
      icon: TrendingUp,
      tag: "OPEN NOW",
      tagColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      description: "Financial modeling, data valuation, corporate metrics, and decision analytics.",
      duration: "8 Weeks",
      level: "Intermediate",
    },
    {
      name: "Graphic Design",
      icon: Palette,
      tag: "LIMITED SEATS",
      tagColor: "bg-rose-500/20 text-rose-400 border-rose-500/30",
      description: "Visual branding, UI/UX prototyping with Figma, Adobe Suite, and modern creative workflows.",
      duration: "8 Weeks",
      level: "Beginner to Intermediate",
    },
    {
      name: "Business Hub",
      icon: Briefcase,
      tag: "OPEN NOW",
      tagColor: "bg-amber-500/20 text-amber-400 border-amber-500/30",
      description: "Product management, agile project execution, startup fundamentals, and pitch decks.",
      duration: "8 Weeks",
      level: "Beginner to Intermediate",
    },
    {
      name: "Digital Marketing",
      icon: Megaphone,
      tag: "OPEN NOW",
      tagColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      description: "Growth marketing, SEO, paid media campaigns, content strategy, and data-driven ad analytics.",
      duration: "8 Weeks",
      level: "All Levels",
    },
  ];

  const getTrackGradientTheme = (index: number) => {
    const themes = [
      {
        cardBorder: "border-amber-500/30 hover:border-amber-500 dark:border-amber-500/30 dark:hover:border-amber-400/80",
        iconBg: "bg-amber-500/15 text-amber-800 dark:bg-amber-500/10 dark:text-amber-400 border-amber-500/30",
        titleGradient: "from-[#92400E] via-[#78350F] to-[#451A03] dark:from-amber-300 dark:via-amber-200 dark:to-yellow-400",
        badge: "bg-amber-500/15 text-amber-900 dark:text-amber-300 border-amber-500/30",
        tag: "FEATURED",
        topLine: "from-transparent via-amber-500 to-transparent",
        btnGradient: "from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 dark:from-amber-500 dark:to-amber-600",
      },
      {
        cardBorder: "border-sky-500/30 hover:border-sky-500 dark:border-cyan-500/30 dark:hover:border-cyan-400/80",
        iconBg: "bg-sky-500/15 text-sky-800 dark:bg-cyan-500/10 dark:text-cyan-400 border-sky-500/30 dark:border-cyan-500/30",
        titleGradient: "from-[#0369A1] via-[#075985] to-[#0C4A6E] dark:from-cyan-300 dark:via-sky-200 dark:to-blue-400",
        badge: "bg-sky-500/15 text-sky-900 dark:text-cyan-300 border-sky-500/30 dark:border-cyan-500/30",
        tag: "POPULAR",
        topLine: "from-transparent via-sky-500 to-transparent",
        btnGradient: "from-[#0284C7] to-[#0369A1] hover:from-[#0369A1] hover:to-[#075985] dark:from-[#269CF0] dark:to-[#1E82CB]",
      },
      {
        cardBorder: "border-emerald-500/30 hover:border-emerald-500 dark:border-emerald-500/30 dark:hover:border-emerald-400/80",
        iconBg: "bg-emerald-500/15 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-400 border-emerald-500/30",
        titleGradient: "from-[#047857] via-[#065F46] to-[#064E3B] dark:from-emerald-300 dark:via-teal-200 dark:to-green-400",
        badge: "bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border-emerald-500/30",
        tag: "OPEN NOW",
        topLine: "from-transparent via-emerald-500 to-transparent",
        btnGradient: "from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 dark:from-emerald-500 dark:to-emerald-600",
      },
      {
        cardBorder: "border-rose-500/30 hover:border-rose-500 dark:border-rose-500/30 dark:hover:border-rose-400/80",
        iconBg: "bg-rose-500/15 text-rose-800 dark:bg-rose-500/10 dark:text-rose-400 border-rose-500/30",
        titleGradient: "from-[#BE123C] via-[#9F1239] to-[#881337] dark:from-rose-300 dark:via-pink-200 dark:to-rose-400",
        badge: "bg-rose-500/15 text-rose-900 dark:text-rose-300 border-rose-500/30",
        tag: "CORE TRACK",
        topLine: "from-transparent via-rose-500 to-transparent",
        btnGradient: "from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 dark:from-rose-500 dark:to-rose-600",
      },
      {
        cardBorder: "border-indigo-500/30 hover:border-indigo-500 dark:border-indigo-500/30 dark:hover:border-indigo-400/80",
        iconBg: "bg-indigo-500/15 text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-400 border-indigo-500/30",
        titleGradient: "from-[#4338CA] via-[#3730A3] to-[#312E81] dark:from-indigo-300 dark:via-violet-200 dark:to-purple-400",
        badge: "bg-indigo-500/15 text-indigo-900 dark:text-indigo-300 border-indigo-500/30",
        tag: "EXECUTIVE",
        topLine: "from-transparent via-indigo-500 to-transparent",
        btnGradient: "from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 dark:from-indigo-500 dark:to-indigo-600",
      },
      {
        cardBorder: "border-blue-500/30 hover:border-blue-500 dark:border-sky-500/30 dark:hover:border-sky-400/80",
        iconBg: "bg-blue-500/15 text-blue-800 dark:bg-sky-500/10 dark:text-sky-400 border-blue-500/30 dark:border-sky-500/30",
        titleGradient: "from-[#1D4ED8] via-[#1E40AF] to-[#1E3A8A] dark:from-sky-300 dark:via-blue-200 dark:to-indigo-400",
        badge: "bg-blue-500/15 text-blue-900 dark:text-sky-300 border-blue-500/30 dark:border-sky-500/30",
        tag: "ACTIVE",
        topLine: "from-transparent via-blue-500 to-transparent",
        btnGradient: "from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 dark:from-[#269CF0] dark:to-[#1E82CB]",
      },
    ];
    return themes[index % themes.length];
  };

  const getTrackMeta = (name: string) => {
    const n = (name || "").toLowerCase();
    if (n.includes("ai") || n.includes("intelligence") || n.includes("machine")) {
      return { icon: Cpu, tag: "LIMITED SEATS", tagColor: "bg-amber-500/20 text-amber-400 border-amber-500/30", duration: "10 Weeks", level: "Intermediate to Advanced" };
    }
    if (n.includes("cyber") || n.includes("security")) {
      return { icon: Shield, tag: "OPEN NOW", tagColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30", duration: "8 Weeks", level: "Beginner to Intermediate" };
    }
    if (n.includes("web") || n.includes("front") || n.includes("back") || n.includes("full")) {
      return { icon: Code, tag: "ACTIVE", tagColor: "bg-cyan-500/20 text-cyan-400 border-cyan-500/30", duration: "10 Weeks", level: "Intermediate to Advanced" };
    }
    if (n.includes("design") || n.includes("graphic") || n.includes("ui") || n.includes("ux")) {
      return { icon: Palette, tag: "LIMITED SEATS", tagColor: "bg-rose-500/20 text-rose-400 border-rose-500/30", duration: "8 Weeks", level: "Beginner to Intermediate" };
    }
    if (n.includes("financial") || n.includes("analysis") || n.includes("finance")) {
      return { icon: TrendingUp, tag: "OPEN NOW", tagColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30", duration: "8 Weeks", level: "Intermediate" };
    }
    if (n.includes("career") || n.includes("hr")) {
      return { icon: Briefcase, tag: "ENROLLING", tagColor: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30", duration: "6 Weeks", level: "All Levels" };
    }
    if (n.includes("marketing") || n.includes("digital") || n.includes("seo")) {
      return { icon: Megaphone, tag: "OPEN NOW", tagColor: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30", duration: "8 Weeks", level: "All Levels" };
    }
    if (n.includes("business") || n.includes("management") || n.includes("hub")) {
      return { icon: Briefcase, tag: "OPEN NOW", tagColor: "bg-amber-500/20 text-amber-400 border-amber-500/30", duration: "8 Weeks", level: "Beginner to Intermediate" };
    }
    return { icon: Code, tag: "ACTIVE", tagColor: "bg-blue-500/20 text-blue-400 border-blue-500/30", duration: "8 Weeks", level: "All Levels" };
  };

  const defaultLeaders: Leader[] = [
    {
      id: "1",
      name: "Prof. Dr. Ahmed El-Sayed",
      roleTitle: "Academic Branch Supervisor",
      displayOrder: 1,
    },
    {
      id: "2",
      name: "Eng. Mostafa Hassan",
      roleTitle: "Branch Chairperson",
      displayOrder: 2,
    },
    {
      id: "3",
      name: "Eng. Nourhan Ahmed",
      roleTitle: "Vice Chairperson",
      displayOrder: 3,
    },
    {
      id: "4",
      name: "Eng. Abdelrahman Mahmoud",
      roleTitle: "Software & Technology Director",
      displayOrder: 4,
    },
  ];

  const activeLeaders = leadersLoaded ? leaders : defaultLeaders;

  const getLeaderIcon = (roleTitle: string, index: number) => {
    const t = roleTitle.toLowerCase();
    if (t.includes("supervisor")) return ShieldCheck;
    if (t.includes("chairperson") && !t.includes("vice")) return Crown;
    if (t.includes("vice")) return Award;
    if (t.includes("software") || t.includes("tech") || t.includes("director")) return Code;
    if (index === 0) return Crown;
    if (index === 1) return Award;
    return UserCheck;
  };

  return (
    <div className="min-h-screen landing-root bg-[#F8F6F0] dark:bg-[#081625] text-[#081625] dark:text-[#F5F7FA] flex flex-col font-sans selection:bg-[#0875C9] selection:text-white relative transition-colors duration-200">
      {/* Institutional Header */}
      <header className="sticky top-0 z-50 h-20 sm:h-[88px] w-full bg-white/95 dark:bg-[#081625]/95 backdrop-blur-md border-b border-[#E2D7C3] dark:border-[#29445E]/70 transition-colors duration-200">
        <div className="mx-auto flex h-full max-w-[1500px] items-center justify-between px-5 md:px-8 lg:px-14 xl:px-20">
          {/* Left: Official Logo + Subtle Divider + Branch Title */}
          <Link href="/" className="flex items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9] rounded-lg">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 border border-[#E2D7C3] dark:border-transparent shadow-xs">
              <Image
                src="/logo_icon.png"
                alt="EELU Aswan Student Branch Official Logo"
                width={44}
                height={44}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <span className="hidden sm:block h-8 w-px bg-[#E2D7C3] dark:bg-[#29445E]" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="text-[17px] sm:text-[20px] font-semibold tracking-tight text-[#081625] dark:text-[#F5F7FA] leading-tight">
                EELU Aswan Student Branch
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium tracking-[0.14em] text-[#475569] dark:text-[#91A4B7] uppercase mt-0.5">
                Official Branch Portal
              </span>
            </div>
          </Link>

          {/* Right: Clean Text-Based Desktop Navigation */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-8">
            <button
              type="button"
              onClick={() => scrollToSection("tracks-section")}
              className="text-[15px] font-medium text-[#334155] hover:text-[#0875C9] dark:text-[#B2C3D4] dark:hover:text-[#F5F7FA] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9] rounded px-1 py-0.5"
            >
              Tracks
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("governance-section")}
              className="text-[15px] font-medium text-[#334155] hover:text-[#0875C9] dark:text-[#B2C3D4] dark:hover:text-[#F5F7FA] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9] rounded px-1 py-0.5"
            >
              Governance
            </button>
            <span className="h-5 w-px bg-[#E2D7C3] dark:bg-[#29445E]" aria-hidden="true" />
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "AswaN — Switch to Light Mode" : "AswaN — Switch to Dark Mode"}
              className="group inline-flex h-9 items-center gap-2 rounded-full border border-[#C88A1A]/40 bg-[#EAB044]/15 px-3.5 text-[14px] font-semibold text-[#7A520B] transition-all duration-200 hover:border-[#C88A1A]/70 hover:bg-[#EAB044]/25 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EAB044] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-[#EAB044]/35 dark:bg-[#EAB044]/10 dark:text-[#EAB044] dark:hover:border-[#EAB044]/60 dark:hover:bg-[#EAB044]/20 dark:hover:text-[#F5C76B] dark:focus-visible:ring-offset-[#081625] cursor-pointer motion-reduce:transition-none"
            >
              {isDark ? (
                <Moon className="h-3.5 w-3.5 text-[#EAB044]" aria-hidden="true" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#C88A1A]" aria-hidden="true" />
              )}
              <span>AswaN</span>
            </button>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2D7C3] bg-[#F8F6F0] text-[#081625] hover:bg-[#EFE9DC] dark:border-[#29445E] dark:bg-[#091A2B] dark:text-[#F5F7FA] dark:hover:bg-[#132D46] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Accessible Compact Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#E2D7C3] bg-white dark:border-[#29445E] dark:bg-[#081625] px-5 py-4 space-y-2 shadow-lg">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                scrollToSection("tracks-section");
              }}
              className="block w-full text-left py-2.5 text-[15px] font-medium text-[#334155] hover:text-[#0875C9] dark:text-[#B2C3D4] dark:hover:text-[#F5F7FA]"
            >
              Tracks
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                scrollToSection("governance-section");
              }}
              className="block w-full text-left py-2.5 text-[15px] font-medium text-[#334155] hover:text-[#0875C9] dark:text-[#B2C3D4] dark:hover:text-[#F5F7FA]"
            >
              Governance
            </button>
            <div className="pt-2 border-t border-[#E2D7C3] dark:border-[#29445E]/60">
              <button
                type="button"
                onClick={() => {
                  toggleTheme();
                  setMobileMenuOpen(false);
                }}
                aria-label={isDark ? "AswaN — Switch to Light Mode" : "AswaN — Switch to Dark Mode"}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-[#C88A1A]/40 bg-[#EAB044]/15 px-3.5 text-[14px] font-semibold text-[#7A520B] dark:border-[#EAB044]/35 dark:bg-[#EAB044]/10 dark:text-[#EAB044] transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Moon className="h-3.5 w-3.5 text-[#EAB044]" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5 text-[#C88A1A]" aria-hidden="true" />
                )}
                <span>AswaN ({isDark ? "Dark" : "Light"})</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero & Authentication Section with Aswan Nile Photography (Visible on Mobile & Desktop) */}
      <section className="relative w-full overflow-hidden bg-[#F8F6F0] dark:bg-[#081625] transition-colors duration-200">
        {/* Responsive Aswan Background Image */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/aswan-hero.webp')" }}
        />
        {/* Independent CSS Overlays for Light Mode & Dark Mode (High-Contrast Text Readability) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#F8F6F0]/92 via-[#F8F6F0]/78 to-[#F8F6F0]/68 dark:from-[#081625]/92 dark:via-[#081625]/72 dark:to-[#081625]/78"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#F8F6F0]/70 via-transparent to-[#F8F6F0]/92 dark:from-[#081625]/70 dark:via-transparent dark:to-[#081625]/92"
        />

        <div className="relative z-10 mx-auto flex min-h-[calc(100vh-88px)] max-w-[1500px] items-center px-5 py-12 md:px-8 lg:px-14 xl:px-20 lg:py-16">
          <div className="grid w-full grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
            {/* Left Column (~60%): Institutional Hero Content */}
            <div className="lg:col-span-7 flex flex-col justify-center text-left">
              {/* Academic Season Label */}
              <div className="mb-6 flex items-center gap-3">
                <span className="h-[2px] w-7 bg-[#C88A1A] dark:bg-[#EAB044]" aria-hidden="true" />
                <span className="text-sm sm:text-[15px] font-semibold text-[#334155] dark:text-[#C5D4E3]">
                  Academic Season 2026 – 2027
                </span>
              </div>

              {/* Main Heading */}
              <h1 className="mb-6 text-[clamp(2.5rem,4.6vw,4.25rem)] font-bold tracking-tight leading-[1.08] text-[#081625] dark:text-[#F5F7FA]">
                <span>Learn. </span>
                <span className="text-[#C88A1A] dark:text-[#EAB044]">Build. </span>
                <span>Compete.</span>
              </h1>

              {/* Hero Description */}
              <p className="mb-8 max-w-xl text-[16px] sm:text-[18px] leading-relaxed font-medium text-[#1E293B] dark:text-[#D5E1EC]">
                Develop practical engineering and technology skills through intensive bootcamps, hands-on projects, and industry-focused training.
              </p>

              {/* Hero Action Buttons */}
              <div className="mb-11 flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => scrollToSection("tracks-section")}
                  className="inline-flex h-[52px] items-center justify-center rounded-[10px] bg-[#0875C9] px-7 text-[15px] font-medium text-white hover:bg-[#0A83E0] active:bg-[#0764AD] transition-colors duration-200 cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F0] dark:focus-visible:ring-offset-[#081625]"
                >
                  Explore Tracks
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("governance-section")}
                  className="inline-flex h-[52px] items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-white/90 px-7 text-[15px] font-medium text-[#081625] hover:bg-white hover:border-[#94A3B8] dark:border-[#29445E] dark:bg-[#081625]/75 dark:text-[#F5F7FA] dark:hover:bg-[#132D46]/90 dark:hover:border-[#3A5B7C] transition-colors duration-200 cursor-pointer shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F6F0] dark:focus-visible:ring-offset-[#081625]"
                >
                  Branch Governance
                </button>
              </div>

              {/* Three-Column Feature Highlights with Minimal Gold Numbering */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-0 sm:divide-x sm:divide-[#CBD5E1] dark:sm:divide-[#29445E]/80 rounded-2xl bg-white/85 dark:bg-[#081625]/70 backdrop-blur-md border border-[#E2D7C3]/90 dark:border-[#29445E]/70 px-5 py-4 shadow-sm">
                <div className="sm:pr-5">
                  <span className="mb-1 block text-xs font-bold tracking-[0.14em] text-[#B47B14] dark:text-[#EAB044]" aria-hidden="true">
                    01
                  </span>
                  <h2 className="text-[15px] sm:text-[16px] font-bold text-[#081625] dark:text-[#F5F7FA]">
                    Practical Training
                  </h2>
                  <p className="mt-1 text-[13px] sm:text-sm font-medium text-[#334155] dark:text-[#CBD8E6]">
                    Hands-on learning.
                  </p>
                </div>

                <div className="sm:px-5">
                  <span className="mb-1 block text-xs font-bold tracking-[0.14em] text-[#B47B14] dark:text-[#EAB044]" aria-hidden="true">
                    02
                  </span>
                  <h2 className="text-[15px] sm:text-[16px] font-bold text-[#081625] dark:text-[#F5F7FA]">
                    Real Projects
                  </h2>
                  <p className="mt-1 text-[13px] sm:text-sm font-medium text-[#334155] dark:text-[#CBD8E6]">
                    Build a strong portfolio.
                  </p>
                </div>

                <div className="sm:pl-5">
                  <span className="mb-1 block text-xs font-bold tracking-[0.14em] text-[#B47B14] dark:text-[#EAB044]" aria-hidden="true">
                    03
                  </span>
                  <h2 className="text-[15px] sm:text-[16px] font-bold text-[#081625] dark:text-[#F5F7FA]">
                    Competitions
                  </h2>
                  <p className="mt-1 text-[13px] sm:text-sm font-medium text-[#334155] dark:text-[#CBD8E6]">
                    Apply and showcase your skills.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Column (~40%): Institutional Login Panel */}
            <div id="signin" className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-[460px] rounded-[16px] border border-[#E2D7C3] bg-white/95 dark:border-[#29445E] dark:bg-[#0B1B2E]/95 p-7 sm:p-8 shadow-xl transition-colors duration-200">
                <h2 className="text-[28px] sm:text-[30px] font-bold tracking-tight text-[#081625] dark:text-[#F5F7FA]">
                  Welcome Back
                </h2>
                <p className="mt-1 mb-5 text-sm text-[#475569] dark:text-[#B2C3D4]">
                  Sign in to access your dashboard, sessions, and tasks.
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start gap-2.5 rounded-[10px] border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-medium text-rose-700 dark:text-rose-300"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSignIn} className="space-y-4 text-left">
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-1.5 block text-sm font-medium text-[#334155] dark:text-[#C5D4E3]"
                    >
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@eelu.edu.eg"
                      className="h-[50px] w-full rounded-[10px] border border-[#CBD5E1] bg-[#F8F6F0] px-4 text-sm text-[#081625] placeholder-[#64748B] dark:border-[#29445E] dark:bg-[#091A2B] dark:text-[#F5F7FA] dark:placeholder-[#9FB3C8]/80 transition-colors duration-200 focus:border-[#0875C9] focus:outline-none focus:ring-2 focus:ring-[#0875C9]/30"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="mb-1.5 block text-sm font-medium text-[#334155] dark:text-[#C5D4E3]"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="h-[50px] w-full rounded-[10px] border border-[#CBD5E1] bg-[#F8F6F0] pl-4 pr-11 text-sm text-[#081625] placeholder-[#64748B] dark:border-[#29445E] dark:bg-[#091A2B] dark:text-[#F5F7FA] dark:placeholder-[#9FB3C8]/80 transition-colors duration-200 focus:border-[#0875C9] focus:outline-none focus:ring-2 focus:ring-[#0875C9]/30"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:text-[#081625] dark:text-[#B2C3D4] dark:hover:text-[#F5F7FA] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-1 inline-flex h-[52px] w-full items-center justify-center rounded-[10px] bg-[#0875C9] text-[15px] font-semibold text-white hover:bg-[#0A83E0] active:bg-[#0764AD] transition-colors duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B1B2E]"
                  >
                    {loading ? "Signing in..." : "Sign In to Portal"}
                  </button>
                </form>

                <div className="mt-5 border-t border-[#E2D7C3] dark:border-[#29445E]/70 pt-4 text-center text-sm text-[#475569] dark:text-[#B2C3D4]">
                  New student without an account?{" "}
                  <Link
                    href="/register"
                    className="font-medium text-[#0875C9] hover:text-[#0A83E0] dark:text-[#3898EC] dark:hover:text-[#5EB1F5] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0875C9] rounded"
                  >
                    Apply for admission
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bootcamps & Track Overview Section */}
      <section id="tracks-section" className="px-4 sm:px-6 lg:px-8 py-16 max-w-7xl mx-auto w-full border-t border-[#E2D7C3] dark:border-[#1E3A5F]/40 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div className="flex items-start gap-3.5">
            <span className="mt-1 h-11 w-1.5 shrink-0 rounded-full bg-amber-400" />
            <div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#0F172A] dark:text-[#F5F7FB] tracking-tight leading-none">
                Choose Your <span className="text-[#C88A1A] dark:text-[#FBBF24]">Track</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#8FA4BD] mt-2 max-w-xl leading-relaxed">
                Dive into specialized bootcamps and build real skills with EELU Aswan.
              </p>
            </div>
          </div>

          <div className="hidden md:flex flex-col items-end">
            <span className="text-base sm:text-lg font-bold italic text-[#1D6FB8] dark:text-[#93C5FD] tracking-wide">
              Learn &bull; Practice &bull; Grow
            </span>
            <svg className="w-44 h-3 text-[#C88A1A] dark:text-[#FBBF24] -mt-0.5" viewBox="0 0 180 12" fill="none">
              <path d="M2 9C45 2 135 2 178 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5 items-stretch">
          {!tracksLoaded ? (
            [0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className={`h-56 bg-white dark:bg-[#0C1B2E] rounded-3xl animate-pulse border border-[#E2D7C3] dark:border-[#1E3A5F]/60 ${
                  i < 3 ? "lg:col-span-2" : "lg:col-span-3"
                }`}
              />
            ))
          ) : dynamicTracks.length === 0 ? (
            <div className="col-span-full py-12 text-center text-[#64748B] dark:text-[#8FA4BD] bg-white dark:bg-[#0D1D32] border border-[#E2D7C3] dark:border-[#1E3A5F] rounded-2xl">
              No active training tracks currently available.
            </div>
          ) : (
            dynamicTracks.map((trk: any, index: number) => {
              const meta = getTrackMeta(trk.name);
              const duration = trk.duration || meta.duration;
              const description =
                trk.description || "Comprehensive hands-on training bootcamp with live practical projects.";

              // Exact 3 + 2 bento grid matching the reference design
              const colSpanClass =
                dynamicTracks.length === 5 && index >= 3
                  ? "lg:col-span-3"
                  : "lg:col-span-2";

              return (
                <TrackCard
                  key={trk.id || trk.name}
                  id={trk.id}
                  name={trk.name}
                  description={description}
                  duration={duration}
                  tag={trk.tag}
                  colSpanClass={colSpanClass}
                />
              );
            })
          )}
        </div>
      </section>

      {/* Dedicated Branch Governance Board Section */}
      <section id="governance-section" className="px-4 sm:px-6 lg:px-8 py-16 max-w-7xl mx-auto w-full border-t border-[#E2D7C3] dark:border-[#1E3A5F]/40 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C88A1A]/10 border border-[#C88A1A]/30 text-[#C88A1A] dark:text-[#E5A93C] text-[11px] font-black uppercase mb-2">
              <Crown className="w-3.5 h-3.5" />
              CAMPUS GOVERNANCE & ACADEMIC SUPERVISION
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#0F172A] dark:text-[#F5F7FB]">
              Branch Leadership Board
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#8FA4BD] mt-1 max-w-xl">
              Official faculty and executive leadership overseeing track quality, academic standards, and transparent assessment.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20 flex items-center gap-1.5 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            OFFICIALLY ACCREDITED
          </span>
        </div>

        {/* Executive Board Cards - Centered, Balanced & Luxury */}
        <div className="flex flex-wrap justify-center gap-6">
          {activeLeaders.map((leader, index) => {
            const LeaderIcon = getLeaderIcon(leader.roleTitle, index);
            return (
              <div
                key={leader.id || index}
                className="w-full sm:w-[280px] lg:w-[290px] bg-white dark:bg-gradient-to-b dark:from-[#0D1D32] dark:to-[#091524] rounded-3xl p-6 border border-[#E2D7C3] dark:border-[#1E3A5F] hover:border-[#C88A1A] transition-all duration-300 group flex flex-col justify-between hover:-translate-y-1.5 shadow-lg shadow-black/5 dark:shadow-xl dark:hover:shadow-[#E5A93C]/10"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#F8F6F0] dark:bg-[#07172A] border border-[#E2D7C3] dark:border-[#1E3A5F] group-hover:border-[#C88A1A]/50 flex items-center justify-center text-[#C88A1A] dark:text-[#E5A93C] mb-4 transition-colors shadow-inner">
                    <LeaderIcon className="w-6 h-6 group-hover:scale-110 transition-transform" />
                  </div>
                  <h3 className="text-base font-black text-[#0F172A] dark:text-[#F5F7FB] mb-1 group-hover:text-[#C88A1A] transition-colors">
                    {leader.name}
                  </h3>
                  <div className="text-xs font-black text-[#C88A1A] dark:text-[#E5A93C] uppercase tracking-wide leading-snug mb-2">
                    {leader.roleTitle}
                  </div>
                  {leader.affiliation && (
                    <p className="text-[11px] text-[#64748B] dark:text-[#8FA4BD] font-medium leading-relaxed">
                      {leader.affiliation}
                    </p>
                  )}
                </div>

                <div className="pt-4 mt-4 border-t border-[#E2D7C3] dark:border-[#1E3A5F]/70 flex items-center justify-between text-[10px] text-[#64748B] dark:text-[#8FA4BD]">
                  <span className="font-mono uppercase font-bold text-[#64748B]/80 dark:text-[#8FA4BD]/80">EELU ASWAN</span>
                  {leader.contactLink ? (
                    <a
                      href={
                        leader.contactLink.startsWith("http") || leader.contactLink.startsWith("mailto:")
                          ? leader.contactLink
                          : leader.contactLink.includes("@")
                          ? `mailto:${leader.contactLink}`
                          : `https://wa.me/${leader.contactLink.replace(/[^0-9]/g, "")}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1D6FB8]/10 dark:bg-[#269CF0]/15 hover:bg-[#1D6FB8] dark:hover:bg-[#269CF0] text-[#1D6FB8] dark:text-[#48D5F5] hover:text-white border border-[#1D6FB8]/30 dark:border-[#269CF0]/30 font-bold text-[10px] transition-all cursor-pointer shadow-sm"
                      title="تواصل مباشر مع عضو القيادة"
                    >
                      <MessageCircle className="w-3 h-3 text-[#1D6FB8] dark:text-[#269CF0] group-hover:text-white" />
                      <span>Contact Me</span>
                    </a>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Active
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer with Branch Official Channels & Developer Credit */}
      <footer className="mt-auto py-10 text-center text-xs text-[#64748B] dark:text-[#8FA4BD] border-t border-[#E2D7C3] dark:border-[#1E3A5F]/50 px-4 bg-[#F1ECE1] dark:bg-[#050e18]/80 backdrop-blur-md transition-colors">
        <div className="max-w-5xl mx-auto space-y-6">
          {/* Branch Official Channels */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6 pb-4 border-b border-[#E2D7C3] dark:border-[#1E3A5F]/40">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#C88A1A] dark:text-[#E5A93C]">
              EELU Aswan Branch Official Channels:
            </span>
            <div className="flex items-center gap-3">
              <a
                href="https://www.facebook.com/profile.php?id=61582710984657"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#0D1D32] border border-[#E2D7C3] dark:border-[#1E3A5F] hover:border-[#1877F2] text-[#0F172A] dark:text-[#F5F7FB] hover:text-[#1877F2] font-bold text-xs transition-all shadow-sm group"
                title="EELU Aswan Student Branch on Facebook"
              >
                <svg className="w-4 h-4 fill-[#1877F2] group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                <span>Official Facebook Page</span>
              </a>

              <a
                href="https://www.linkedin.com/in/eelu-aswan-student-branch-842546414/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#0D1D32] border border-[#E2D7C3] dark:border-[#1E3A5F] hover:border-[#0A66C2] text-[#0F172A] dark:text-[#F5F7FB] hover:text-[#0A66C2] font-bold text-xs transition-all shadow-sm group"
                title="EELU Aswan Student Branch on LinkedIn"
              >
                <svg className="w-4 h-4 fill-[#0A66C2] group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                </svg>
                <span>Branch LinkedIn</span>
              </a>
            </div>
          </div>

          <p className="font-semibold text-[#0F172A] dark:text-[#F5F7FB]">
            © {new Date().getFullYear()} EELU Aswan Student Branch Portal. All rights reserved.
          </p>

          <div className="flex items-center justify-center gap-2 text-xs">
            <span className="text-[#64748B] dark:text-[#8FA4BD]">Developed by</span>
            <a
              href="https://www.linkedin.com/in/abdelrahman-mahmoud-6912801a0"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#0D1D32] border border-[#E2D7C3] dark:border-[#1E3A5F] hover:border-[#1D6FB8] dark:hover:border-[#269CF0] text-[#0F172A] dark:text-[#F5F7FB] hover:text-[#1D6FB8] dark:hover:text-[#48D5F5] font-bold transition-all shadow-sm group"
            >
              <svg
                className="w-3.5 h-3.5 fill-[#1D6FB8] dark:fill-[#269CF0] group-hover:scale-110 transition-transform"
                viewBox="0 0 24 24"
              >
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
              <span>Abdelrahman Mahmoud</span>
              <span className="text-[10px] text-[#64748B] dark:text-[#8FA4BD] font-normal">• Software Engineer</span>
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}