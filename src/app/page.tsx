"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AswanBrand from "@/components/AswanBrand";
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
    <div className="min-h-screen landing-root bg-[#F8F6F0] dark:bg-[#061220] text-[#0F172A] dark:text-[#F5F7FB] flex flex-col font-sans selection:bg-[#269CF0] selection:text-white relative transition-colors duration-300">
      {/* Subtle Background Mesh & Glow Grid */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e3a5f15_1px,transparent_1px),linear-gradient(to_bottom,#1e3a5f15_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
        <div className="absolute top-[-8rem] left-1/2 -translate-x-1/2 w-[48rem] h-[24rem] bg-gradient-to-tr from-[#269CF0]/15 via-[#48D5F5]/10 to-[#E5A93C]/10 blur-[130px] rounded-full" />
        <div className="absolute top-1/4 -right-24 w-80 h-80 bg-[#269CF0]/10 blur-[100px] rounded-full" />
        <div className="absolute top-1/3 -left-24 w-80 h-80 bg-[#E5A93C]/10 blur-[100px] rounded-full" />
      </div>

      {/* Top Header Navbar */}
      <header className="h-20 landing-header bg-white/90 dark:bg-[#061220]/90 backdrop-blur-xl border-b border-[#E2D7C3] dark:border-[#1E3A5F]/60 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-50 transition-colors">
        <div className="flex items-center gap-3.5">
          {/* Crisp, Professional Logo Container */}
          <div
            className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-2xl overflow-hidden bg-white p-1.5 shadow-sm border border-[#E2D7C3] dark:border-white/10 flex items-center justify-center flex-shrink-0 group hover:scale-105 transition-transform"
            style={{ width: "46px", height: "46px", minWidth: "46px", minHeight: "46px" }}
          >
            <Image
              src="/logo_icon.png"
              alt="EELU Branch Logo"
              width={46}
              height={46}
              className="w-full h-full object-contain"
              priority
            />
          </div>
          <div className="flex flex-col">
            <span className="font-black text-base sm:text-lg text-[#0F172A] dark:text-[#F5F7FB] tracking-tight leading-tight">
              EELU Aswan Student Branch
            </span>
            <span className="text-[10px] font-bold text-[#1D6FB8] dark:text-[#48D5F5] tracking-wider uppercase">
              Official Branch Portal
            </span>
          </div>
        </div>

        {/* Clean Nav Links & Actions (Theme Toggle, Navigation) */}
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            onClick={() => scrollToSection("tracks-section")}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black text-[#0F172A] dark:text-[#F5F7FB] hover:text-[#1D6FB8] dark:hover:text-[#48D5F5] bg-slate-100/80 hover:bg-slate-200/80 dark:bg-[#0B1A2D] dark:hover:bg-[#10243C] border border-[#E2D7C3] hover:border-[#1D6FB8]/50 dark:border-[#1E3A5F] dark:hover:border-[#269CF0]/50 shadow-sm transition-all duration-200 cursor-pointer group hover:scale-[1.03] active:scale-[0.97]"
          >
            <Layers className="w-3.5 h-3.5 text-[#1D6FB8] dark:text-[#48D5F5] group-hover:scale-110 transition-transform" />
            <span>Tracks</span>
          </button>
          <button
            onClick={() => scrollToSection("governance-section")}
            className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black text-[#0F172A] dark:text-[#F5F7FB] hover:text-[#C88A1A] dark:hover:text-[#E5A93C] bg-slate-100/80 hover:bg-slate-200/80 dark:bg-[#0B1A2D] dark:hover:bg-[#10243C] border border-[#E2D7C3] hover:border-[#C88A1A]/50 dark:border-[#1E3A5F] dark:hover:border-[#E5A93C]/50 shadow-sm transition-all duration-200 cursor-pointer group hover:scale-[1.03] active:scale-[0.97]"
          >
            <Crown className="w-3.5 h-3.5 text-[#C88A1A] dark:text-[#E5A93C] group-hover:scale-110 transition-transform" />
            <span>Governance</span>
          </button>

          {/* AswaN Signature Brand & Working Theme Toggle Pill */}
          <AswanBrand isDark={isDark} onToggleTheme={toggleTheme} />
        </div>
      </header>

      {/* Main Hero Section: 2 Columns (Left: 7 cols, Right: 5 cols) */}
      <section className="relative px-4 sm:px-6 lg:px-8 py-10 lg:py-16 max-w-7xl mx-auto w-full flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Slogans & Mission (lg:col-span-7) */}
          <div className="lg:col-span-7 flex flex-col justify-center text-left">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 dark:bg-[#0D1D32]/90 border border-[#E2D7C3] dark:border-[#269CF0]/30 text-[#1D6FB8] dark:text-[#48D5F5] text-xs font-bold mb-6 w-fit shadow-sm backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 text-[#C88A1A] dark:text-[#E5A93C]" />
              <span>Official Academic Season 2026 – 2027</span>
            </div>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05] mb-5">
              <span className="text-[#0F172A] dark:text-white">Learn.</span><br />
              <span className="text-[#C88A1A] dark:text-[#E5A93C]">Build.</span><br />
              <span className="bg-gradient-to-r from-[#1D6FB8] via-[#0284C7] to-[#1D6FB8] dark:from-[#269CF0] dark:via-[#48D5F5] dark:to-[#269CF0] bg-clip-text text-transparent">Compete.</span>
            </h1>

            <p className="text-sm sm:text-base text-[#475569] dark:text-[#8FA4BD] leading-relaxed font-medium mb-8 max-w-xl">
              Build high-impact engineering skills through intensive bootcamps, hands-on projects, and practical training designed for industry readiness.
            </p>

            <div className="flex flex-wrap items-center gap-4 mb-10">
              <button
                onClick={() => scrollToSection("tracks-section")}
                className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-[#1D6FB8] to-[#155b96] dark:from-[#269CF0] dark:to-[#1E82CB] hover:brightness-110 text-xs font-black text-white shadow-xl shadow-[#1D6FB8]/25 transition-all flex items-center gap-2.5 cursor-pointer hover:scale-105"
              >
                <Layers className="w-4 h-4" />
                Explore Tracks
              </button>
              <button
                onClick={() => scrollToSection("governance-section")}
                className="px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-[#0D1D32]/80 dark:hover:bg-[#10243C] border border-[#E2D7C3] dark:border-[#1E3A5F] hover:border-[#C88A1A] text-xs font-black text-[#C88A1A] dark:text-[#E5A93C] transition-all flex items-center gap-2 cursor-pointer shadow-sm backdrop-blur-md"
              >
                <Crown className="w-4 h-4" />
                Branch Governance
              </button>
            </div>
          </div>

          {/* Right Column: Welcome Back Sign In Card (lg:col-span-5) */}
          <div id="signin" className="lg:col-span-5 relative">
            {/* Ambient card aura */}
            <div className="absolute -inset-1 bg-gradient-to-r from-[#269CF0]/20 via-[#48D5F5]/10 to-[#E5A93C]/20 rounded-3xl blur-xl opacity-75 pointer-events-none -z-10" />

            <div className="w-full bg-white dark:bg-[#0B1728]/95 backdrop-blur-2xl rounded-3xl p-6 sm:p-8 border border-[#E2D7C3] dark:border-[#1E3A5F]/80 shadow-2xl relative overflow-hidden">
              {/* Card top edge highlight line */}
              <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#269CF0] to-transparent opacity-80" />

              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-black text-[#0F172A] dark:text-[#F5F7FB]">Welcome Back</h2>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#269CF0]/15 text-[#1D6FB8] dark:text-[#48D5F5] border border-[#269CF0]/30 shadow-sm flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Secure Access
                </span>
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#8FA4BD] mb-5 font-medium">
                Sign in to access your track dashboard, sessions, and tasks.
              </p>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSignIn} className="space-y-4 text-left">
                <div>
                  <label className="block text-[11px] font-bold text-[#475569] dark:text-[#8FA4BD] uppercase tracking-wider mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] dark:text-[#8FA4BD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@eelu.edu.eg"
                      className="w-full bg-[#F8F6F0] dark:bg-[#050d18] border border-[#E2D7C3] dark:border-[#1E3A5F] rounded-xl pl-10 pr-4 py-3 text-xs text-[#0F172A] dark:text-[#F5F7FB] placeholder-[#94A3B8] dark:placeholder-[#8FA4BD]/50 focus:outline-none focus:border-[#269CF0] focus:ring-1 focus:ring-[#269CF0]/40 transition-all shadow-inner"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#475569] dark:text-[#8FA4BD] uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] dark:text-[#8FA4BD] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full bg-[#F8F6F0] dark:bg-[#050d18] border border-[#E2D7C3] dark:border-[#1E3A5F] rounded-xl pl-10 pr-10 py-3 text-xs text-[#0F172A] dark:text-[#F5F7FB] placeholder-[#94A3B8] dark:placeholder-[#8FA4BD]/50 focus:outline-none focus:border-[#269CF0] focus:ring-1 focus:ring-[#269CF0]/40 transition-all shadow-inner"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#64748B] dark:text-[#8FA4BD] hover:text-[#269CF0] transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#269CF0] via-[#1E82CB] to-[#269CF0] hover:brightness-110 text-white text-xs font-black shadow-lg shadow-[#269CF0]/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-3 hover:scale-[1.01] active:scale-[0.99]"
                >
                  <LogIn className="w-4 h-4" />
                  {loading ? "Signing in..." : "Sign In to Portal →"}
                </button>
              </form>

              <div className="mt-4 pt-3 text-center text-xs text-[#64748B] dark:text-[#8FA4BD] border-t border-[#E2D7C3] dark:border-[#1E3A5F]/50">
                New student without an account?{" "}
                <Link
                  href="/register"
                  className="text-[#1D6FB8] dark:text-[#269CF0] hover:underline font-black ml-1"
                >
                  Apply for admission
                </Link>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Bootcamps & Track Overview Section */}
      <section id="tracks-section" className="px-4 sm:px-6 lg:px-8 py-16 max-w-7xl mx-auto w-full border-t border-[#E2D7C3] dark:border-[#1E3A5F]/40 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-[11px] font-black text-[#C88A1A] dark:text-[#E5A93C] uppercase tracking-[0.2em]">
                OUR TRACKS
              </span>
              <span className="h-[1px] w-16 bg-gradient-to-r from-[#C88A1A] dark:from-[#E5A93C] to-transparent" />
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#0F172A] dark:text-[#F5F7FB] tracking-tight">
              Choose Your <span className="text-[#C88A1A] dark:text-[#FBBF24]">Track</span>
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#8FA4BD] mt-2 max-w-xl">
              Dive into specialized bootcamps and build real skills with EELU Aswan.
            </p>
          </div>

          <div className="hidden md:flex flex-col items-end">
            <span className="text-base sm:text-lg font-bold italic text-[#1D6FB8] dark:text-[#7DD3FC] tracking-wide">
              Learn &bull; Practice &bull; Grow
            </span>
            <svg className="w-44 h-3 text-[#C88A1A] dark:text-[#FBBF24] -mt-0.5" viewBox="0 0 180 12" fill="none">
              <path d="M2 9C45 2 135 2 178 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5">
          {!tracksLoaded ? (
            [1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`h-56 bg-white dark:bg-[#0D1D32] rounded-3xl animate-pulse border border-[#E2D7C3] dark:border-[#1E3A5F]/60 ${
                  i <= 3 ? "lg:col-span-2" : "lg:col-span-3"
                }`}
              />
            ))
          ) : dynamicTracks.length === 0 ? (
            <div className="col-span-full py-12 text-center text-[#64748B] dark:text-[#8FA4BD] bg-white dark:bg-[#0D1D32] border border-[#E2D7C3] dark:border-[#1E3A5F] rounded-2xl">
              No active training tracks currently available.
            </div>
          ) : (
            dynamicTracks.map((trk: any, index: number) => {
              const nameLower = (trk.name || "").toLowerCase();
              const meta = getTrackMeta(trk.name);
              const duration = trk.duration || meta.duration;
              const description = trk.description || "Comprehensive hands-on training bootcamp with live practical projects.";

              // Determine 5-card balanced layout: first 3 cards span 2 cols each, last 2 span 3 cols each
              const colSpanClass =
                dynamicTracks.length === 5 && index >= 3
                  ? "lg:col-span-3"
                  : "lg:col-span-2";

              // Rich per-track visual theme matching reference
              const isAI = nameLower.includes("artificial") || nameLower.includes("ai");
              const isCyber = nameLower.includes("cyber") || nameLower.includes("security");
              const isMarketing = nameLower.includes("marketing");
              const isProg = nameLower.includes("programming") || nameLower.includes("code");

              const cardStyle = isAI
                ? {
                    bg: "bg-gradient-to-br from-amber-50 via-white to-amber-100/70 dark:from-[#0D1829] dark:via-[#141A24] dark:to-[#2B200B]",
                    border: "border-amber-300/80 dark:border-amber-400/60 hover:border-amber-500 dark:hover:border-amber-300",
                    badgeBg: "bg-amber-400 text-[#0F172A]",
                    badgeIcon: "★",
                    badgeText: trk.tag || "Featured",
                    btnBg: "bg-amber-400 hover:bg-amber-300 text-[#0F172A]",
                    glow: "bg-amber-400/20",
                  }
                : isCyber
                ? {
                    bg: "bg-gradient-to-br from-sky-50 via-white to-blue-100/70 dark:from-[#091628] dark:via-[#0B1D36] dark:to-[#0A2B52]",
                    border: "border-sky-300/80 dark:border-sky-500/40 hover:border-sky-500 dark:hover:border-sky-400",
                    badgeBg: "bg-sky-500/20 text-sky-700 dark:text-sky-300 border border-sky-400/40",
                    badgeIcon: "🔥",
                    badgeText: trk.tag || "Popular",
                    btnBg: "bg-[#38BDF8] hover:bg-sky-300 text-[#07172A]",
                    glow: "bg-sky-500/20",
                  }
                : isMarketing
                ? {
                    bg: "bg-gradient-to-br from-emerald-50 via-white to-teal-100/70 dark:from-[#081924] dark:via-[#092228] dark:to-[#09352E]",
                    border: "border-emerald-300/80 dark:border-emerald-500/40 hover:border-emerald-500 dark:hover:border-emerald-400",
                    badgeBg: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-400/40",
                    badgeIcon: "⚡",
                    badgeText: trk.tag || "Open Now",
                    btnBg: "bg-emerald-400 hover:bg-emerald-300 text-[#07172A]",
                    glow: "bg-emerald-500/20",
                  }
                : isProg
                ? {
                    bg: "bg-gradient-to-br from-rose-50 via-white to-pink-100/70 dark:from-[#161224] dark:via-[#22122A] dark:to-[#3A1232]",
                    border: "border-rose-300/80 dark:border-pink-500/40 hover:border-rose-500 dark:hover:border-pink-400",
                    badgeBg: "bg-pink-500/20 text-rose-700 dark:text-pink-300 border border-pink-400/40",
                    badgeIcon: "☆",
                    badgeText: trk.tag || "Core Track",
                    btnBg: "bg-rose-400 hover:bg-rose-300 text-[#07172A]",
                    glow: "bg-pink-500/20",
                  }
                : {
                    bg: "bg-gradient-to-br from-indigo-50 via-white to-violet-100/70 dark:from-[#0C142B] dark:via-[#121738] dark:to-[#1C1A4A]",
                    border: "border-indigo-300/80 dark:border-indigo-500/40 hover:border-indigo-500 dark:hover:border-indigo-400",
                    badgeBg: "bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-400/40",
                    badgeIcon: "👑",
                    badgeText: trk.tag || "Executive",
                    btnBg: "bg-indigo-400 hover:bg-indigo-300 text-[#07172A]",
                    glow: "bg-indigo-500/20",
                  };

              return (
                <div
                  key={trk.id || trk.name}
                  className={`${colSpanClass} ${cardStyle.bg} rounded-3xl p-6 border ${cardStyle.border} transition-all duration-300 group flex flex-col justify-between hover:-translate-y-1.5 shadow-md hover:shadow-xl relative overflow-hidden min-h-[220px]`}
                >
                  {/* Ambient Glow */}
                  <div className={`absolute -right-8 -top-8 w-40 h-40 rounded-full blur-3xl ${cardStyle.glow} pointer-events-none`} />

                  {/* Right-Side Custom Illustration */}
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 w-28 h-28 sm:w-32 sm:h-32 pointer-events-none opacity-90 group-hover:scale-105 transition-transform duration-300 flex items-center justify-center">
                    {isAI ? (
                      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-lg" fill="none">
                        <circle cx="60" cy="54" r="34" fill="#E2E8F0" stroke="#FBBF24" strokeWidth="2.5" />
                        <rect x="38" y="42" width="44" height="22" rx="11" fill="#0F172A" />
                        <circle cx="50" cy="53" r="5" fill="#38BDF8" />
                        <circle cx="70" cy="53" r="5" fill="#38BDF8" />
                        <path d="M46 86C46 76 74 76 74 86V98H46V86Z" fill="#CBD5E1" stroke="#94A3B8" strokeWidth="2" />
                        <circle cx="60" cy="14" r="4" fill="#FBBF24" />
                        <path d="M60 18V20" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
                      </svg>
                    ) : isCyber ? (
                      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-lg" fill="none">
                        <path d="M60 16L94 30V58C94 80 78 96 60 104C42 96 26 80 26 58V30L60 16Z" fill="#0EA5E9" fillOpacity="0.2" stroke="#38BDF8" strokeWidth="3" />
                        <rect x="46" y="54" width="28" height="22" rx="4" fill="#E0F2FE" />
                        <path d="M52 54V46C52 41.5817 55.5817 38 60 38C64.4183 38 68 41.5817 68 46V54" stroke="#E0F2FE" strokeWidth="3.5" strokeLinecap="round" />
                        <circle cx="60" cy="64" r="3" fill="#0284C7" />
                      </svg>
                    ) : isMarketing ? (
                      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-lg" fill="none">
                        <rect x="24" y="72" width="12" height="24" rx="2" fill="#FBBF24" />
                        <rect x="42" y="58" width="12" height="38" rx="2" fill="#F59E0B" />
                        <rect x="60" y="44" width="12" height="52" rx="2" fill="#34D399" />
                        <rect x="78" y="30" width="12" height="66" rx="2" fill="#10B981" />
                        <path d="M26 56L54 36L72 40L94 18M94 18H82M94 18V30" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    ) : isProg ? (
                      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-lg" fill="none">
                        <rect x="22" y="26" width="76" height="50" rx="6" fill="#1E1B4B" stroke="#F472B6" strokeWidth="2.5" />
                        <path d="M46 46L38 52L46 58M74 46L82 52L74 58M64 42L56 62" stroke="#F472B6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M14 78H106L98 92H22L14 78Z" fill="#CBD5E1" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-lg" fill="none">
                        <rect x="18" y="24" width="76" height="56" rx="8" fill="#1E1B4B" stroke="#818CF8" strokeWidth="2.5" />
                        <circle cx="28" cy="33" r="2.5" fill="#F43F5E" />
                        <circle cx="36" cy="33" r="2.5" fill="#FBBF24" />
                        <circle cx="44" cy="33" r="2.5" fill="#10B981" />
                        <path d="M44 50L36 56L44 62M68 50L76 56L68 62M60 46L52 66" stroke="#A5B4FC" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        <circle cx="88" cy="78" r="18" fill="#312E81" stroke="#38BDF8" strokeWidth="2" />
                        <ellipse cx="88" cy="78" rx="8" ry="18" stroke="#38BDF8" strokeWidth="1.5" />
                        <path d="M70 78H106" stroke="#38BDF8" strokeWidth="1.5" />
                      </svg>
                    )}
                  </div>

                  {/* Left Content */}
                  <div className="relative z-10 max-w-[68%]">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1 rounded-full mb-4 shadow-sm ${cardStyle.badgeBg}`}
                    >
                      <span>{cardStyle.badgeIcon}</span>
                      <span>{cardStyle.badgeText}</span>
                    </span>

                    <h3 className="text-xl sm:text-2xl font-black text-[#0F172A] dark:text-white mb-2 leading-tight">
                      {trk.name}
                    </h3>

                    <p className="text-xs text-[#475569] dark:text-slate-300 font-medium leading-relaxed mb-6 line-clamp-2">
                      {description}
                    </p>
                  </div>

                  {/* Bottom Bar */}
                  <div className="relative z-10 pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#334155] dark:text-slate-200">
                      <Clock className="w-3.5 h-3.5 opacity-80" />
                      {duration}
                    </span>
                    <Link
                      href="/register"
                      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full ${cardStyle.btnBg} font-black text-xs shadow-md transition-all cursor-pointer group-hover:scale-105`}
                    >
                      <span>Register</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                  </div>
                </div>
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