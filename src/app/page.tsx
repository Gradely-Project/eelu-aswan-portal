"use client";

import { useEffect, useState, useRef, useMemo } from "react";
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
  ArrowUpRight,
  ArrowDown,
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
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<"home" | "tracks" | "team">("home");
  const [activeMethodStep, setActiveMethodStep] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const signInTriggerRef = useRef<HTMLButtonElement | null>(null);

  const methodologySteps = [
    {
      num: 1,
      title: "Practical Session",
      subtitle: "Real-world engineering foundations",
      badge: "Step 01 • Live Workshop",
      heading: "Interactive Campus & Hybrid Sessions",
      description:
        "Learn directly from senior student leads and teaching assistants through live coding demonstrations, real case studies, and verified hall QR attendance.",
      outcomes: [
        "Structured weekly curriculum with downloadable materials",
        "Instant live Q&A and concept walkthroughs",
        "Verified attendance points toward track standing",
      ],
      meta: "Weekly Live Sessions",
    },
    {
      num: 2,
      title: "Mentor Guidance",
      subtitle: "Clear steps from track instructors",
      badge: "Step 02 • Technical Mentorship",
      heading: "Direct Track Head & Core Team Support",
      description:
        "Every track is led by a dedicated Head, Vice Head, and Core Team who guide you through engineering challenges, architecture decisions, and best practices.",
      outcomes: [
        "Dedicated track instructors for code & project review",
        "Clear roadmap from fundamentals to production skills",
        "Continuous feedback tailored to your progress",
      ],
      meta: "Dedicated Track Team",
    },
    {
      num: 3,
      title: "Hands-on Task",
      subtitle: "Apply skills on real deliverables",
      badge: "Step 03 • Practical Application",
      heading: "Graded Assignments & Real Projects",
      description:
        "Turn theory into portfolio-ready projects through structured assignments submitted directly on the portal with transparent deadlines and grading rubrics.",
      outcomes: [
        "Real-world tasks aligned with industry tools",
        "Direct portal submission with GitHub / Drive links",
        "Bonus points for standout creative solutions",
      ],
      meta: "Portfolio Deliverables",
    },
    {
      num: 4,
      title: "Review & Certification",
      subtitle: "Weighted scoring & official accreditation",
      badge: "Step 04 • Recognition",
      heading: "Weighted Leaderboard & Official Certificate",
      description:
        "Track your performance transparently across attendance, task scores, and bonus achievements—culminating in an accredited EELU Aswan Student Branch certificate.",
      outcomes: [
        "Transparent weighted track leaderboard",
        "Detailed individual performance transcript",
        "Official EELU Aswan accredited certificate upon completion",
      ],
      meta: "Accredited Graduation",
    },
  ];

  // Active section detection on scroll
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setShowScrollTop(scrollY > 420);
      const tracksEl = document.getElementById("tracks-section");
      const teamEl = document.getElementById("governance-section");

      if (teamEl && scrollY + 260 >= teamEl.offsetTop) {
        setActiveSection("team");
      } else if (tracksEl && scrollY + 260 >= tracksEl.offsetTop) {
        setActiveSection("tracks");
      } else {
        setActiveSection("home");
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Accessible Sign In Modal: Escape key, scroll lock, and focus restoration
  useEffect(() => {
    if (!signInModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSignInModalOpen(false);
        signInTriggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [signInModalOpen]);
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
    fetch("/api/leadership")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.leaders)) {
          setLeaders(data.leaders);
        }
      })
      .catch(() => {})
      .finally(() => setLeadersLoaded(true));

    fetch("/api/tracks?summary=true")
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

  // Render every leadership member 1-to-1 directly from /api/leadership (admin dashboard),
  // preserving displayOrder and all fields without merging or hiding records.
  const displayLeaders = useMemo(() => {
    return [...activeLeaders]
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .map((leader) => {
        const lowerRole = (leader.roleTitle || "").toLowerCase();
        const isChair =
          lowerRole.includes("chairperson") && !lowerRole.includes("vice");
        return {
          ...leader,
          image: isChair ? "/redesign/chairperson.png" : "/redesign/director.png",
        };
      });
  }, [activeLeaders]);

  const closeSignInModal = () => {
    setSignInModalOpen(false);
    signInTriggerRef.current?.focus();
  };

  return (
    <div
      style={{ fontFamily: "'Outfit', 'Inter', system-ui, sans-serif" }}
      className="min-h-screen landing-root bg-[#F8F6F0] dark:bg-[#061526] text-[#061526] dark:text-[#FFFFFF] flex flex-col selection:bg-[#FFBB35] selection:text-[#061526] relative transition-colors duration-200 overflow-x-clip"
    >
      {/* 01 — STICKY NAVIGATION BAR (01_Home.png) */}
      <header className="sticky top-0 z-50 h-20 sm:h-[92px] w-full bg-white/95 dark:bg-[#071522]/95 backdrop-blur-md border-b border-[#E2D7C3] dark:border-slate-400/20 transition-colors duration-200">
        <div className="mx-auto flex h-full max-w-[1760px] items-center justify-between px-5 sm:px-[4.5%]">
          {/* Left: Official Logo + Thin Vertical Separator + Two-Line Branch Identity */}
          <Link
            href="/"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex items-center gap-3.5 sm:gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] rounded-lg"
          >
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-white p-1.5 shadow-sm border border-[#E2D7C3] dark:border-transparent">
              <Image
                src="/logo_icon.png"
                alt="EELU Aswan Student Branch Official Logo"
                width={44}
                height={44}
                className="h-full w-full object-contain"
                priority
              />
            </div>
            <span className="h-9 w-px bg-[#CBD5E1] dark:bg-slate-400/30" aria-hidden="true" />
            <div className="flex flex-col min-w-0">
              <span className="text-[16px] sm:text-[22px] font-bold tracking-tight text-[#061526] dark:text-white leading-tight whitespace-nowrap">
                EELU Aswan
              </span>
              <span className="text-[11px] sm:text-[14px] font-medium text-[#475569] dark:text-[#D5DFEB] leading-tight whitespace-nowrap">
                Student Branch
              </span>
            </div>
          </Link>

          {/* Center: Clean Navigation Links with Animated Golden Active Underline */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-9 lg:gap-12">
            {[
              { id: "home" as const, label: "Home", target: "hero-section" },
              { id: "tracks" as const, label: "Tracks", target: "tracks-section" },
              { id: "team" as const, label: "Our Team", target: "governance-section" },
            ].map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === "home") {
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    } else {
                      scrollToSection(item.target);
                    }
                  }}
                  className={`relative py-2 text-[15px] sm:text-[16px] font-semibold transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] rounded ${
                    isActive
                      ? "text-[#061526] dark:text-white"
                      : "text-[#475569] hover:text-[#061526] dark:text-[#D5DFEB]/85 dark:hover:text-white"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 -bottom-0.5 h-[3px] rounded-full bg-[#FFBB35] transition-all duration-300 ${
                      isActive ? "opacity-100 scale-x-100" : "opacity-0 scale-x-0"
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Right: Gold Sun/Moon Theme Icon + Vertical Separator + White Outlined Sign In Button */}
          <div className="flex items-center gap-2 sm:gap-5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg text-[#C88A1A] dark:text-[#FFBB35] hover:bg-[#FFBB35]/10 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35]"
            >
              {isDark ? (
                <Sun className="h-[20px] w-[20px] sm:h-[22px] sm:w-[22px]" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Moon className="h-[20px] w-[20px] sm:h-[22px] sm:w-[22px]" strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <span className="hidden sm:block h-6 w-px bg-[#CBD5E1] dark:bg-slate-400/30" aria-hidden="true" />

            <Link
              href="/login"
              className="inline-flex h-9 sm:h-11 items-center justify-center rounded-xl border border-[#061526]/70 dark:border-white/85 px-3 sm:px-5 text-xs sm:text-[15px] font-semibold whitespace-nowrap text-[#061526] dark:text-white hover:bg-[#061526]/5 dark:hover:bg-white/10 active:scale-[0.98] transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35]"
            >
              Sign In
            </Link>

            <Link
              href="/register"
              className="inline-flex h-9 sm:h-11 items-center justify-center rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] active:scale-[0.98] px-3 sm:px-5 text-xs sm:text-[15px] font-bold whitespace-nowrap text-[#061526] shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] focus-visible:ring-offset-2 focus-visible:ring-offset-[#071522]"
            >
              Sign Up
            </Link>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CBD5E1] dark:border-slate-400/30 text-[#061526] dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Accessible Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[#E2D7C3] dark:border-slate-400/20 bg-white dark:bg-[#071522] px-5 py-4 space-y-1 shadow-xl">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="block w-full text-left py-2.5 px-2 rounded-lg text-[15px] font-semibold text-[#061526] dark:text-white hover:bg-black/5 dark:hover:bg-white/10"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                scrollToSection("tracks-section");
              }}
              className="block w-full text-left py-2.5 px-2 rounded-lg text-[15px] font-semibold text-[#061526] dark:text-white hover:bg-black/5 dark:hover:bg-white/10"
            >
              Tracks
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                scrollToSection("governance-section");
              }}
              className="block w-full text-left py-2.5 px-2 rounded-lg text-[15px] font-semibold text-[#061526] dark:text-white hover:bg-black/5 dark:hover:bg-white/10"
            >
              Our Team
            </button>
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

      {/* 02 — HERO SECTION (01_Home.png + /redesign/hero-aswan.webp) */}
      <section
        id="hero-section"
        className="dark-preserve relative w-full min-h-[calc(100vh-92px)] flex items-center overflow-hidden bg-[#061526]"
      >
        {/* Full-Width Supplied Hero Photography */}
        <img
          src="/redesign/hero-aswan.webp"
          alt="EELU Aswan students collaborating by the Nile in Aswan"
          className="absolute inset-0 h-full w-full object-cover object-[72%_center] sm:object-[68%_center] select-none pointer-events-none"
        />

        {/* Directional Dark Navy Gradient Overlay matching 01_Home.png */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(90deg, rgba(4,17,31,0.96) 0%, rgba(4,17,31,0.86) 22%, rgba(4,17,31,0.60) 39%, rgba(4,17,31,0.22) 55%, rgba(4,17,31,0.00) 74%)",
          }}
        />
        {/* Mobile readability gradient */}
        <div
          aria-hidden="true"
          className="absolute inset-0 sm:hidden pointer-events-none bg-gradient-to-b from-[#04111F]/80 via-[#04111F]/65 to-[#04111F]/85"
        />

        {/* Subtle Decorative Golden Network Lines & Dot Patterns (Non-interactive) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-44 h-44 opacity-60 hidden sm:block"
          viewBox="0 0 180 180"
          fill="none"
        >
          <line x1="0" y1="70" x2="45" y2="55" stroke="#FFBB35" strokeOpacity="0.45" strokeWidth="1" />
          <line x1="45" y1="55" x2="125" y2="30" stroke="#FFBB35" strokeOpacity="0.35" strokeWidth="1" />
          <line x1="45" y1="55" x2="0" y2="120" stroke="#FFBB35" strokeOpacity="0.35" strokeWidth="1" />
          <line x1="45" y1="55" x2="72" y2="0" stroke="#FFBB35" strokeOpacity="0.35" strokeWidth="1" />
          <circle cx="45" cy="55" r="4" fill="#FFBB35" />
          <circle cx="125" cy="30" r="2.5" fill="#FFBB35" />
        </svg>

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 w-20 h-24 opacity-50 hidden sm:block"
          viewBox="0 0 80 96"
          fill="none"
        >
          {[0, 1, 2, 3].map((col) =>
            [0, 1, 2, 3, 4].map((row) => (
              <circle key={`${col}-${row}`} cx={8 + col * 18} cy={8 + row * 18} r="1.4" fill="#FFBB35" />
            ))
          )}
        </svg>

        <svg
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-4 w-36 h-16 opacity-45 hidden lg:block"
          viewBox="0 0 144 64"
          fill="none"
        >
          {[0, 1, 2, 3, 4, 5, 6].map((col) =>
            [0, 1, 2].map((row) => (
              <circle key={`${col}-${row}`} cx={8 + col * 20} cy={8 + row * 20} r="1.4" fill="#FFBB35" />
            ))
          )}
        </svg>

        {/* Hero Left Content Block */}
        <div className="relative z-10 mx-auto w-full max-w-[1760px] px-5 py-16 sm:px-[4.5%] sm:py-20">
          <div className="w-full lg:w-[49%] flex flex-col items-start text-left">
            {/* Academic Season */}
            <div className="mb-5 flex items-center gap-3.5">
              <span className="h-[3px] w-8 rounded-full bg-[#FFBB35]" aria-hidden="true" />
              <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-white/95">
                ACADEMIC SEASON 2026–2027
              </span>
            </div>

            {/* Two-Line Main Headline */}
            <h1 className="mb-5 text-[clamp(44px,6vw,108px)] font-extrabold leading-[1.0] tracking-tight text-white">
              <span className="block">
                Learn. <span className="text-[#FFBB35]">Build.</span>
              </span>
              <span className="block">Compete.</span>
            </h1>

            {/* Short Description */}
            <p className="mb-8 max-w-lg text-base sm:text-[20px] font-normal leading-relaxed text-[#D5DFEB]">
              Build real projects with fellow students at EELU Aswan.
            </p>

            {/* Primary & Secondary Action Buttons */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/register"
                className="group inline-flex h-[54px] items-center justify-center gap-2 rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] active:scale-[0.98] px-7 text-[15px] sm:text-[17px] font-bold text-[#061526] shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] focus-visible:ring-offset-2 focus-visible:ring-offset-[#061526]"
              >
                <span>Join the Branch</span>
                <ArrowUpRight className="h-5 w-5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" strokeWidth={2.4} aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={() => scrollToSection("tracks-section")}
                className="group inline-flex h-[54px] items-center justify-center gap-2 rounded-xl border border-white/85 bg-[#061526]/45 hover:bg-white/10 active:scale-[0.98] px-7 text-[15px] sm:text-[17px] font-semibold text-white transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#061526]"
              >
                <span>Explore Tracks</span>
                <ArrowDown className="h-5 w-5 transition-transform duration-200 group-hover:translate-y-0.5" strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 02.5 — ATHAR-STYLE INSTITUTIONAL IMPACT STATS + INTERACTIVE 4-STEP METHODOLOGY */}
      <section className="relative w-full bg-[#F1ECE1] dark:bg-[#061424] border-y border-[#E2D7C3] dark:border-slate-700/40 py-10 sm:py-14 transition-colors duration-200">
        <div className="mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%] space-y-12">
          {/* 4-Column Horizontal Impact Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-[#DFDBD2] dark:divide-slate-700/50 rounded-2xl border border-[#DFDBD2] dark:border-slate-700/60 bg-white dark:bg-[#0B1D32] shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#E9AD35]/15 border border-[#E9AD35]/35 text-[#B88214] dark:text-[#E9AD35] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#071629] dark:text-white leading-none">
                  {dynamicTracks.length || 5}+
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#5C6B7D] dark:text-[#9AABBC] mt-1">
                  Specialized Tracks
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#087BCB]/12 border border-[#087BCB]/30 text-[#087BCB] dark:text-[#2EA8FF] flex items-center justify-center shrink-0">
                <Code className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#071629] dark:text-white leading-none">
                  100%
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#5C6B7D] dark:text-[#9AABBC] mt-1">
                  Hands-On Projects
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-[#E9AD35]/15 border border-[#E9AD35]/35 text-[#B88214] dark:text-[#E9AD35] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#071629] dark:text-white leading-none">
                  8–10
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#5C6B7D] dark:text-[#9AABBC] mt-1">
                  Intensive Weeks
                </p>
              </div>
            </div>

            <div className="p-5 sm:p-6 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#071629] dark:text-white leading-none">
                  2026–27
                </p>
                <p className="text-xs sm:text-sm font-medium text-[#5C6B7D] dark:text-[#9AABBC] mt-1">
                  Official Academic Season
                </p>
              </div>
            </div>
          </div>

          {/* Interactive 4-Step Learning Methodology (Athar Signature Pattern in EELU Navy & Gold) */}
          <div>
            <div className="text-center max-w-2xl mx-auto mb-8">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E9AD35]/40 bg-[#E9AD35]/10 px-3.5 py-1 text-xs font-bold text-[#B88214] dark:text-[#E9AD35] mb-3">
                Learning Methodology
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#071629] dark:text-white">
                How Knowledge Becomes <span className="text-[#C88A1A] dark:text-[#FFBE2E]">Real Skill</span>
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#5C6B7D] dark:text-[#9AABBC]">
                A structured 4-stage journey from live technical workshops to accredited portfolio graduation.
              </p>
            </div>

            {/* 4 Clickable Step Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
              {methodologySteps.map((step, idx) => {
                const isSelected = activeMethodStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveMethodStep(idx)}
                    className={`relative text-left rounded-2xl border p-5 transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? "bg-gradient-to-br from-[#E9AD35] to-[#D49722] border-[#F5C65C] text-[#061526] shadow-lg shadow-[#E9AD35]/20 -translate-y-0.5"
                        : "bg-white dark:bg-[#0B1D32] border-[#DFDBD2] dark:border-slate-700/60 text-[#071629] dark:text-white hover:border-[#E9AD35]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-extrabold ${
                          isSelected
                            ? "bg-[#061526] text-[#E9AD35]"
                            : "bg-[#F1ECE1] dark:bg-[#132B47] text-[#5C6B7D] dark:text-[#9AABBC]"
                        }`}
                      >
                        {step.num}
                      </span>
                      <span
                        className={`text-[11px] font-bold uppercase tracking-wider ${
                          isSelected ? "text-[#061526]/80" : "text-[#B88214] dark:text-[#E9AD35]"
                        }`}
                      >
                        Stage {step.num}/4
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold leading-snug">
                      {step.title}
                    </h3>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        isSelected ? "text-[#061526]/85 font-medium" : "text-[#5C6B7D] dark:text-[#9AABBC]"
                      }`}
                    >
                      {step.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Step Live Preview Card */}
            {(() => {
              const current = methodologySteps[activeMethodStep];
              return (
                <div className="rounded-2xl border border-[#DFDBD2] dark:border-slate-700/60 bg-white dark:bg-[#0B1D32] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-sm">
                  <div className="lg:col-span-7">
                    <span className="inline-block rounded-full bg-[#087BCB]/12 dark:bg-[#2EA8FF]/15 text-[#087BCB] dark:text-[#2EA8FF] px-3 py-1 text-xs font-bold mb-3">
                      {current.badge}
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#071629] dark:text-white">
                      {current.heading}
                    </h3>
                    <p className="mt-2.5 text-sm sm:text-[15px] text-[#5C6B7D] dark:text-[#AEBBCC] leading-relaxed">
                      {current.description}
                    </p>
                  </div>

                  <div className="lg:col-span-5 rounded-xl border border-[#DFDBD2] dark:border-slate-700/60 bg-[#F7F6F2] dark:bg-[#071628] p-5 space-y-3">
                    <div className="flex items-center justify-between border-b border-[#DFDBD2] dark:border-slate-700/50 pb-2.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#B88214] dark:text-[#E9AD35]">
                        Key Outcomes
                      </span>
                      <span className="text-[11px] font-semibold text-[#5C6B7D] dark:text-[#9AABBC]">
                        {current.meta}
                      </span>
                    </div>
                    <ul className="space-y-2.5">
                      {current.outcomes.map((out, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-[#071629] dark:text-[#E2EAF4] font-medium"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#E9AD35] shrink-0 mt-0.5" />
                          <span>{out}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* 03 — TRAINING TRACKS SECTION */}
      <section
        id="tracks-section"
        className="relative w-full overflow-hidden bg-[#F8F6F0] dark:bg-[#071629] py-16 sm:py-24 scroll-mt-20 transition-colors duration-200"
      >
        {/* Subtle Decorative Top-Right Golden Arc & Dot Matrix (matches Image 2) */}
        <div className="pointer-events-none absolute top-0 right-0 w-[420px] sm:w-[560px] h-[280px] opacity-90 dark:opacity-100 select-none" aria-hidden="true">
          <svg viewBox="0 0 560 280" fill="none" className="w-full h-full">
            <path
              d="M560 0C450 28 365 110 315 230"
              stroke="#FFBE2E"
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.9"
            />
            <path
              d="M560 40C475 68 410 135 370 235"
              stroke="#1E3A5F"
              strokeWidth="28"
              strokeLinecap="round"
              opacity="0.35"
            />
            {[0, 1, 2].map((row) =>
              [0, 1, 2, 3, 4, 5].map((col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={295 + col * 18}
                  cy={98 + row * 18}
                  r="2.5"
                  fill="#4B74A5"
                  opacity="0.45"
                />
              ))
            )}
          </svg>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%]">
          {/* Section Header (matches Image 2) */}
          <div className="mb-10 sm:mb-12">
            <p className="mb-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.26em] text-[#64748B] dark:text-[#94A3B8]">
              EXPLORE <span className="mx-1.5 text-[#FFBE2E]">•</span> LEARN{" "}
              <span className="mx-1.5 text-[#FFBE2E]">•</span> GROW
            </p>
            <h2 className="text-[clamp(34px,4vw,56px)] font-extrabold tracking-tight leading-[1.08] text-[#071629] dark:text-white">
              Choose Your <span className="text-[#C88A1A] dark:text-[#FFBE2E]">Track</span>
            </h2>
            <p className="mt-3 max-w-2xl text-sm sm:text-[17px] font-medium text-[#475569] dark:text-[#AEBBCC]">
              Pick the track that fits your interests and start your learning journey with EELU Aswan.
            </p>
          </div>

          {/* Flexible 6-Column Grid: 3-over-2 for 5 tracks, adapts gracefully to any count from Admin */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5 sm:gap-6 items-stretch">
            {!tracksLoaded ? (
              [0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-64 rounded-[22px] animate-pulse bg-slate-200 dark:bg-[#0D2035] border border-slate-300 dark:border-slate-700/40 ${
                    i < 3 ? "lg:col-span-2" : "lg:col-span-3"
                  }`}
                />
              ))
            ) : dynamicTracks.length === 0 ? (
              <div className="col-span-full py-12 text-center text-[#64748B] dark:text-[#94A3B8] bg-white dark:bg-[#0D2035] border border-[#E2D7C3] dark:border-slate-700/40 rounded-2xl">
                No active training tracks currently available.
              </div>
            ) : (
              dynamicTracks.map((trk: any, index: number) => {
                const meta = getTrackMeta(trk.name);
                const duration = trk.duration || meta.duration;
                const description =
                  trk.description || "Comprehensive hands-on training bootcamp with live practical projects.";

                const total = dynamicTracks.length;
                let colSpanClass = "lg:col-span-2";
                if (total === 1) colSpanClass = "lg:col-span-6";
                else if (total === 2 || total === 4) colSpanClass = "lg:col-span-3";
                else if (total % 3 === 2 && index >= total - 2) colSpanClass = "lg:col-span-3";

                return (
                  <TrackCard
                    key={trk.id || trk.name}
                    id={trk.id}
                    name={trk.name}
                    description={description}
                    duration={duration}
                    colSpanClass={colSpanClass}
                  />
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* 04 — BRANCH LEADERSHIP SECTION (03_Leadership.png) */}
      <section
        id="governance-section"
        className="relative w-full bg-[#F8F6F0] dark:bg-[#061526] pt-10 pb-16 sm:pt-14 sm:pb-20 scroll-mt-20 transition-colors duration-200"
      >
        <div className="mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%]">
          {/* Section Header Row: Heading (left) + Transparent Golden Aswan Skyline (right) */}
          <div className="mb-10 sm:mb-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <span className="h-10 sm:h-12 w-1.5 shrink-0 rounded-full bg-[#FFBB35]" aria-hidden="true" />
              <h2 className="text-[clamp(30px,3.4vw,52px)] font-extrabold tracking-tight leading-none text-[#061526] dark:text-white">
                Branch <span className="text-[#C88A1A] dark:text-[#FFBB35]">Leadership</span>
              </h2>
            </div>

            <div className="w-full md:w-[52%] flex justify-end">
              <img
                src="/redesign/aswan-skyline.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="w-full max-h-36 sm:max-h-44 object-contain object-right select-none pointer-events-none"
              />
            </div>
          </div>

          {/* Dynamic 1-to-1 Leadership Cards synced with /admin/leadership */}
          {displayLeaders.length > 0 && (
            <div
              className={`grid gap-6 items-stretch ${
                displayLeaders.length === 1
                  ? "grid-cols-1 max-w-3xl mx-auto"
                  : displayLeaders.length === 3
                  ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
                  : "grid-cols-1 lg:grid-cols-2"
              }`}
            >
              {displayLeaders.map((leader) => {
                const isThreeCol = displayLeaders.length === 3;
                const safeContact =
                  leader.contactLink &&
                  /^(https?:\/\/|mailto:)/i.test(leader.contactLink.trim())
                    ? leader.contactLink.trim()
                    : null;

                return (
                  <article
                    key={leader.id}
                    className={`dark-preserve group flex flex-col sm:flex-row items-center rounded-[26px] border border-slate-400/25 hover:border-[#FFBB35]/50 bg-gradient-to-br from-[#0B1E34] via-[#09192C] to-[#071424] transition-all duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none ${
                      isThreeCol
                        ? "gap-5 px-6 py-7 xl:px-7 xl:py-8 min-h-[230px]"
                        : "gap-6 sm:gap-8 px-7 py-8 sm:px-10 sm:py-10 min-h-[260px] sm:min-h-[290px]"
                    }`}
                  >
                    {/* Left 3D Illustration (Crown or Shield) */}
                    <div
                      className={`shrink-0 flex items-center justify-center ${
                        isThreeCol
                          ? "w-28 h-28 xl:w-32 xl:h-32"
                          : "w-36 h-36 sm:w-44 sm:h-44"
                      }`}
                    >
                      <img
                        src={leader.image}
                        alt={`${leader.name} leadership emblem`}
                        loading="lazy"
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none select-none pointer-events-none"
                      />
                    </div>

                    {/* Thin Vertical Separator */}
                    <span
                      className={`hidden sm:block w-px shrink-0 bg-slate-400/30 ${
                        isThreeCol ? "h-24" : "h-28"
                      }`}
                      aria-hidden="true"
                    />

                    {/* Right Name + Golden Role Title + Optional Affiliation/Contact */}
                    <div className="min-w-0 flex-1 text-center sm:text-left">
                      <h3
                        className={`font-extrabold tracking-tight text-white leading-tight mb-2.5 ${
                          isThreeCol
                            ? "text-xl xl:text-[23px]"
                            : "text-2xl sm:text-[30px]"
                        }`}
                      >
                        {leader.name}
                      </h3>
                      <p
                        className={`font-semibold text-[#FFBB35] leading-snug ${
                          isThreeCol
                            ? "text-sm xl:text-[16px]"
                            : "text-base sm:text-[19px]"
                        }`}
                      >
                        {leader.roleTitle}
                      </p>
                      {leader.affiliation && (
                        <p className="mt-2 text-xs sm:text-sm text-slate-300/80 leading-relaxed">
                          {leader.affiliation}
                        </p>
                      )}
                      {safeContact && (
                        <a
                          href={safeContact}
                          target={safeContact.startsWith("http") ? "_blank" : undefined}
                          rel={safeContact.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/30 bg-[#0A66C2]/15 px-3 py-1 text-xs font-semibold text-[#7DD3FC] hover:border-[#38BDF8] hover:bg-[#0A66C2]/25 hover:text-white transition-colors"
                        >
                          <span>Connect</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 05 — MINIMAL INTEGRATED FOOTER (03_Leadership.png) */}
      <footer className="mt-auto w-full bg-[#F1ECE1] dark:bg-[#061526] text-[#475569] dark:text-[#D5DFEB] transition-colors duration-200">
        <div className="mx-auto w-full max-w-[1760px] px-5 sm:px-[4.5%]">
          {/* Row 1: Connect with us + Facebook / LinkedIn Outlined Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#D6C8AF] dark:border-slate-400/20 py-7">
            <span className="text-lg sm:text-xl font-bold text-[#061526] dark:text-white">
              Connect with us
            </span>

            <div className="flex flex-wrap items-center justify-center gap-3.5">
              <a
                href="https://www.facebook.com/profile.php?id=61582710984657"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex h-11 items-center gap-2.5 rounded-xl border border-[#061526]/40 dark:border-white/60 bg-transparent px-5 text-sm sm:text-[15px] font-semibold text-[#061526] dark:text-white hover:border-[#1877F2] hover:bg-[#1877F2]/10 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35]"
                title="EELU Aswan Student Branch on Facebook"
              >
                <svg className="h-5 w-5 fill-[#1877F2]" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
                <span>Facebook</span>
                <ArrowUpRight className="h-4 w-4 opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </a>

              <a
                href="https://www.linkedin.com/in/eelu-aswan-student-branch-842546414/"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex h-11 items-center gap-2.5 rounded-xl border border-[#061526]/40 dark:border-white/60 bg-transparent px-5 text-sm sm:text-[15px] font-semibold text-[#061526] dark:text-white hover:border-[#0A66C2] hover:bg-[#0A66C2]/10 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35]"
                title="EELU Aswan Student Branch on LinkedIn"
              >
                <svg className="h-5 w-5 fill-[#0A66C2]" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span>LinkedIn</span>
                <ArrowUpRight className="h-4 w-4 opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Row 2: Copyright + Developer Credit */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#D6C8AF] dark:border-slate-400/20 py-6 text-sm">
            <p className="font-medium text-[#334155] dark:text-[#D5DFEB]">
              © {new Date().getFullYear()} EELU Aswan Student Branch
            </p>

            <div className="flex flex-wrap items-center justify-center gap-2 text-[#475569] dark:text-[#D5DFEB]">
              <span>Developed by</span>
              <a
                href="https://www.linkedin.com/in/abdelrahman-mahmoud-6912801a0"
                target="_blank"
                rel="noopener noreferrer"
                title="Abdelrahman Mahmoud on LinkedIn"
                className="group inline-flex items-center gap-2 rounded-full border border-[#0A66C2]/50 bg-[#0A66C2]/10 dark:bg-[#0A66C2]/20 px-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#0A66C2] dark:text-white hover:border-[#0A66C2] hover:bg-[#0A66C2] hover:text-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35]"
              >
                <svg className="h-4 w-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span>Abdelrahman Mahmoud</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-80 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* 06 — SIGN IN MODAL (Relocated Existing Working Login Form) */}
      {signInModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signin-modal-title"
          onClick={closeSignInModal}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#030B14]/80 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[460px] rounded-2xl border border-[#E2D7C3] dark:border-[#29445E] bg-white dark:bg-[#0B1B2E] p-7 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              onClick={closeSignInModal}
              aria-label="Close sign in dialog"
              className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:text-[#061526] hover:bg-black/5 dark:text-[#94A3B8] dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35]"
            >
              <X className="h-5 w-5" />
            </button>

            <h2
              id="signin-modal-title"
              className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#061526] dark:text-white"
            >
              Welcome Back
            </h2>
            <p className="mt-1 mb-6 text-sm text-[#475569] dark:text-[#94A3B8]">
              Sign in to access your dashboard, sessions, and tasks.
            </p>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs font-medium text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSignIn} className="space-y-4 text-left">
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block text-sm font-medium text-[#334155] dark:text-[#D5DFEB]"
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
                  className="h-[50px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8F6F0] px-4 text-sm text-[#061526] placeholder-[#64748B] dark:border-[#29445E] dark:bg-[#071522] dark:text-white dark:placeholder-[#94A3B8]/80 transition-colors focus:border-[#FFBB35] focus:outline-none focus:ring-2 focus:ring-[#FFBB35]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block text-sm font-medium text-[#334155] dark:text-[#D5DFEB]"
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
                    className="h-[50px] w-full rounded-xl border border-[#CBD5E1] bg-[#F8F6F0] pl-4 pr-11 text-sm text-[#061526] placeholder-[#64748B] dark:border-[#29445E] dark:bg-[#071522] dark:text-white dark:placeholder-[#94A3B8]/80 transition-colors focus:border-[#FFBB35] focus:outline-none focus:ring-2 focus:ring-[#FFBB35]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] hover:text-[#061526] dark:text-[#94A3B8] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 inline-flex h-[52px] w-full items-center justify-center rounded-xl bg-[#FFBB35] hover:bg-[#FFD166] active:scale-[0.99] text-[15px] font-bold text-[#061526] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFBB35] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#0B1B2E]"
              >
                {loading ? "Signing in..." : "Sign In to Portal"}
              </button>
            </form>

            <div className="mt-5 border-t border-[#E2D7C3] dark:border-[#29445E]/70 pt-4 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
              New student without an account?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#0875C9] dark:text-[#FFBB35] hover:underline"
              >
                Apply for admission
              </Link>
            </div>
          </div>
        </div>
      )}
      {/* Floating Back-to-Top Button (Athar Signature UX) */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          title="Back to top"
          className="fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full bg-[#E9AD35] hover:bg-[#F5C65C] text-[#061526] shadow-lg shadow-[#E9AD35]/30 flex items-center justify-center transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
        >
          <ArrowDown className="w-5 h-5 rotate-180" strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}