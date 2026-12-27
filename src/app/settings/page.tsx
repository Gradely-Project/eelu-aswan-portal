"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import TopNav from "@/components/TopNav";
import PortalFooter from "@/components/PortalFooter";
import {
  Settings,
  Award,
  Sliders,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Layers,
  Users,
  Network,
  Save,
} from "lucide-react";

interface ScoringState {
  attendancePoints: number;
  taskWeight: number;
  bonusWeight: number;
}

interface SupervisorState {
  name: string;
  title: string;
  phone: string;
  email: string;
  linkedin: string;
  statusBadge: string;
}

interface SealState {
  showOfficialSeal: boolean;
  sealText: string;
}

export default function PlatformSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  const [scoring, setScoring] = useState<ScoringState>({
    attendancePoints: 10,
    taskWeight: 1,
    bonusWeight: 1,
  });
  const [savingScoring, setSavingScoring] = useState(false);

  const [seal, setSeal] = useState<SealState>({
    showOfficialSeal: true,
    sealText: "Verified Branch Seal",
  });
  const [savingSeal, setSavingSeal] = useState(false);

  const [supervisor, setSupervisor] = useState<SupervisorState>({
    name: "Eng. Abdelrahman Mahmoud",
    title: "Branch Supervisor · Teaching Assistant",
    phone: "",
    email: "",
    linkedin: "",
    statusBadge: "Active Supervision",
  });
  const [savingSupervisor, setSavingSupervisor] = useState(false);

  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const meRes = await fetch("/api/auth/me", { cache: "no-store" });
        const meData = await meRes.json();
        const role = meData?.user?.role || null;

        if (!role || !["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(role)) {
          router.replace("/dashboard");
          return;
        }
        if (!active) return;
        setUserRole(role);

        const [scoreRes, sigRes, supRes] = await Promise.all([
          fetch("/api/admin/scoring", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
          fetch("/api/admin/signatories", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
          fetch("/api/admin/supervisor-info", { cache: "no-store" }).then((r) =>
            r.ok ? r.json() : null
          ),
        ]);

        if (!active) return;

        if (scoreRes?.setting) {
          setScoring({
            attendancePoints: Number(scoreRes.setting.attendancePoints ?? 10),
            taskWeight: Number(scoreRes.setting.taskWeight ?? 1),
            bonusWeight: Number(scoreRes.setting.bonusWeight ?? 1),
          });
        }
        if (sigRes?.config) {
          setSeal({
            showOfficialSeal: sigRes.config.showOfficialSeal !== false,
            sealText: sigRes.config.sealText || "Verified Branch Seal",
          });
        }
        if (supRes?.info) {
          setSupervisor({
            name: supRes.info.name || "",
            title: supRes.info.title || "",
            phone: supRes.info.phone || "",
            email: supRes.info.email || "",
            linkedin: supRes.info.linkedin || "",
            statusBadge: supRes.info.statusBadge || "Active Supervision",
          });
        }
      } catch {
        setNotice({ type: "err", text: "Failed to load platform settings." });
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [router]);

  const isAdmin = userRole === "ADMIN";
  const canEditCertificates =
    userRole === "ADMIN" || userRole === "CHAIR_PERSON";

  const handleSaveScoring = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingScoring(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/scoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(scoring),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Failed to save scoring rules." });
      } else {
        setNotice({
          type: "ok",
          text: data.message || "Leaderboard scoring rules updated.",
        });
      }
    } catch {
      setNotice({ type: "err", text: "Network error while saving scoring rules." });
    } finally {
      setSavingScoring(false);
    }
  };

  const handleSaveSeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSeal(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/signatories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          showOfficialSeal: seal.showOfficialSeal,
          sealText: seal.sealText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({ type: "err", text: data.error || "Failed to save seal settings." });
      } else {
        setNotice({ type: "ok", text: "Official seal configuration saved." });
      }
    } catch {
      setNotice({ type: "err", text: "Network error while saving seal settings." });
    } finally {
      setSavingSeal(false);
    }
  };

  const handleSaveSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSupervisor(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/supervisor-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(supervisor),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice({
          type: "err",
          text: data.error || "Failed to save branch supervisor profile.",
        });
      } else {
        setNotice({
          type: "ok",
          text: data.message || "Branch supervisor details updated.",
        });
      }
    } catch {
      setNotice({
        type: "err",
        text: "Network error while saving branch supervisor details.",
      });
    } finally {
      setSavingSupervisor(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: "var(--sp-bg)",
        color: "var(--sp-ink)",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      <TopNav />

      <main className="flex-1 w-full min-w-0">
        {/* Compact Banner */}
        <section
          className="att-banner w-full border-b"
          style={{ borderColor: "var(--sp-line)" }}
        >
          <div className="att-banner-img" aria-hidden="true" />
          <div className="att-banner-overlay" aria-hidden="true" />

          <div className="relative z-10 portal-shell-container py-6 sm:py-8">
            <div className="att-banner-eyebrow inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-bold uppercase tracking-[1.8px]">
              <Settings className="w-[16px] h-[16px]" strokeWidth={2} />
              <span>ADMINISTRATION</span>
            </div>
            <h1 className="att-banner-title mt-1.5 text-[clamp(1.85rem,3.4vw,2.75rem)] font-extrabold leading-[1.08] tracking-[-0.03em]">
              Platform <span className="att-banner-accent">Settings</span>
            </h1>
          </div>
        </section>

        <div className="portal-shell-container py-7 space-y-6">
          {notice && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                notice.type === "ok"
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-500 dark:text-rose-400"
              }`}
            >
              {notice.type === "ok" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-64 rounded-[16px] animate-pulse"
                  style={{ backgroundColor: "var(--sp-panel)" }}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* 1. Leaderboard & Academic Scoring Rules */}
              <form
                onSubmit={handleSaveScoring}
                className="rounded-[16px] border p-5 sm:p-6 space-y-4"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-9 h-9 rounded-xl border flex items-center justify-center text-[var(--sp-gold)]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <Sliders className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-[var(--sp-ink)]">
                        Leaderboard Scoring Rules
                      </h2>
                      <p className="text-xs text-[var(--sp-muted)]">
                        Configure point weights for attendance, assignments, and bonus awards.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                      Attendance Points
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={1000}
                      value={scoring.attendancePoints}
                      onChange={(e) =>
                        setScoring({
                          ...scoring,
                          attendancePoints: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                      Task Weight
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={scoring.taskWeight}
                      onChange={(e) =>
                        setScoring({
                          ...scoring,
                          taskWeight: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                      Bonus Weight
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={scoring.bonusWeight}
                      onChange={(e) =>
                        setScoring({
                          ...scoring,
                          bonusWeight: Number(e.target.value),
                        })
                      }
                      className="w-full rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingScoring}
                    className="sp-btn text-xs py-2 px-4 cursor-pointer disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingScoring ? "Saving..." : "Save Scoring Rules"}</span>
                  </button>
                </div>
              </form>

              {/* 2. Certificates & Official Seal */}
              {canEditCertificates && (
                <form
                  onSubmit={handleSaveSeal}
                  className="rounded-[16px] border p-5 sm:p-6 space-y-4"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-9 h-9 rounded-xl border flex items-center justify-center text-[var(--sp-gold)]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <Award className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-[var(--sp-ink)]">
                        Certificates &amp; Official Seal
                      </h2>
                      <p className="text-xs text-[var(--sp-muted)]">
                        Control official branch seal text and access the Certificate Studio.
                      </p>
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-xl border flex items-center justify-between"
                    style={{
                      backgroundColor: "var(--sp-bg)",
                      borderColor: "var(--sp-line)",
                    }}
                  >
                    <div>
                      <span className="font-semibold text-xs block text-[var(--sp-ink)]">
                        Display Official Branch Seal
                      </span>
                      <span className="text-[11px] text-[var(--sp-muted)]">
                        Enable verified seal on official reports and certificates
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={seal.showOfficialSeal}
                      onChange={(e) =>
                        setSeal({ ...seal, showOfficialSeal: e.target.checked })
                      }
                      className="w-4 h-4 accent-[#ffbe38] cursor-pointer"
                    />
                  </div>

                  <div className="text-xs">
                    <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                      Seal Inscription Text
                    </label>
                    <input
                      type="text"
                      value={seal.sealText}
                      onChange={(e) =>
                        setSeal({ ...seal, sealText: e.target.value })
                      }
                      className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:border-[#ffbe38]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                        color: "var(--sp-ink)",
                      }}
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href="/certificates"
                      className="text-xs font-semibold text-[var(--sp-gold)] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Open Certificates &amp; Signatories</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="submit"
                      disabled={savingSeal}
                      className="sp-btn text-xs py-2 px-4 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingSeal ? "Saving..." : "Save Seal Settings"}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* 3. Branch Supervisor Footer Profile (Main Admin Only) */}
              {isAdmin && (
                <form
                  onSubmit={handleSaveSupervisor}
                  className="rounded-[16px] border p-5 sm:p-6 space-y-4 lg:col-span-2"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-9 h-9 rounded-xl border flex items-center justify-center text-[var(--sp-gold)]"
                      style={{
                        backgroundColor: "var(--sp-bg)",
                        borderColor: "var(--sp-line)",
                      }}
                    >
                      <UserCheck className="w-4 h-4" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-[var(--sp-ink)]">
                        Branch Supervisor Footer Information
                      </h2>
                      <p className="text-xs text-[var(--sp-muted)]">
                        Displayed in the authenticated portal footer across all roles.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                        Supervisor Name
                      </label>
                      <input
                        type="text"
                        value={supervisor.name}
                        onChange={(e) =>
                          setSupervisor({ ...supervisor, name: e.target.value })
                        }
                        className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:border-[#ffbe38]"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                        Title / Position
                      </label>
                      <input
                        type="text"
                        value={supervisor.title}
                        onChange={(e) =>
                          setSupervisor({ ...supervisor, title: e.target.value })
                        }
                        className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:border-[#ffbe38]"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                        Contact Email
                      </label>
                      <input
                        type="email"
                        value={supervisor.email}
                        onChange={(e) =>
                          setSupervisor({ ...supervisor, email: e.target.value })
                        }
                        className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:border-[#ffbe38]"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />
                    </div>
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label className="block font-semibold text-[var(--sp-muted)] mb-1">
                        LinkedIn Profile URL
                      </label>
                      <input
                        type="url"
                        value={supervisor.linkedin}
                        onChange={(e) =>
                          setSupervisor({ ...supervisor, linkedin: e.target.value })
                        }
                        className="w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:border-[#ffbe38]"
                        style={{
                          backgroundColor: "var(--sp-bg)",
                          borderColor: "var(--sp-line)",
                          color: "var(--sp-ink)",
                        }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSupervisor}
                      className="sp-btn text-xs py-2 px-4 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>
                        {savingSupervisor ? "Saving..." : "Save Supervisor Profile"}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {/* 4. Branch Governance Shortcuts (Main Admin Only) */}
              {isAdmin && (
                <div
                  className="rounded-[16px] border p-5 sm:p-6 space-y-4 lg:col-span-2"
                  style={{
                    backgroundColor: "var(--sp-panel)",
                    borderColor: "var(--sp-line)",
                  }}
                >
                  <div>
                    <h2 className="text-base font-bold text-[var(--sp-ink)]">
                      Branch Structure &amp; Governance
                    </h2>
                    <p className="text-xs text-[var(--sp-muted)]">
                      Direct access to authorized administrative modules.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      {
                        href: "/admin/tracks",
                        title: "Manage Tracks",
                        desc: "Configure training tracks and curriculum metadata",
                        icon: Layers,
                      },
                      {
                        href: "/admin/teams",
                        title: "Track Teams",
                        desc: "Assign heads, vice heads, and core team members",
                        icon: Users,
                      },
                      {
                        href: "/admin/leadership",
                        title: "Leadership Board",
                        desc: "Manage branch executives displayed on the portal",
                        icon: Network,
                      },
                    ].map((card) => {
                      const Icon = card.icon;
                      return (
                        <Link
                          key={card.href}
                          href={card.href}
                          className="p-4 rounded-xl border flex items-start gap-3 hover:border-[#ffbe38]/60 transition-colors"
                          style={{
                            backgroundColor: "var(--sp-bg)",
                            borderColor: "var(--sp-line)",
                          }}
                        >
                          <Icon className="w-5 h-5 text-[var(--sp-gold)] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-[var(--sp-ink)]">
                              {card.title}
                            </p>
                            <p className="text-xs text-[var(--sp-muted)] mt-0.5">
                              {card.desc}
                            </p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <PortalFooter />
    </div>
  );
}
