"use client";

import { useEffect, useState } from "react";
import { GraduationCap, Mail, MessageCircle } from "lucide-react";

interface SupervisorInfo {
  name: string;
  title: string;
  phone?: string | null;
  email?: string | null;
  linkedin?: string | null;
}

const DEFAULT_SUPERVISOR: SupervisorInfo = {
  name: "Eng. Abdelrahman Mahmoud",
  title: "Teaching Assistant",
  phone: "01126575146",
  email: "amhmooudsaber@eelu.edu.eg",
  linkedin: "https://www.linkedin.com/in/abdelrahman-mahmoud-6912801a0",
};

function buildWhatsAppHref(rawPhone?: string | null): string | null {
  if (!rawPhone) return null;
  let digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;
  // Normalize international prefix 0020... -> 20...
  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }
  // Normalize local Egyptian mobile numbers (e.g. 01126575146 -> 201126575146)
  if (digits.startsWith("0") && digits.length === 11) {
    digits = `2${digits}`;
  }
  return `https://wa.me/${digits}`;
}

/**
 * Premium responsive Branch Supervisor card for authenticated Overview pages (/dashboard).
 * Syncs live supervisor contact details from /api/admin/supervisor-info with clickable
 * WhatsApp, Email, and LinkedIn actions while preserving the Aswan Nile artwork on the right.
 */
export default function BranchSupervisorCard({
  className = "",
}: {
  className?: string;
}) {
  const [info, setInfo] = useState<SupervisorInfo>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("eelu_supervisor_card");
        if (cached) {
          const parsed = JSON.parse(cached);
          return {
            name: parsed.name || DEFAULT_SUPERVISOR.name,
            title: parsed.title || DEFAULT_SUPERVISOR.title,
            phone: parsed.phone ?? DEFAULT_SUPERVISOR.phone,
            email: parsed.email ?? DEFAULT_SUPERVISOR.email,
            linkedin: parsed.linkedin ?? DEFAULT_SUPERVISOR.linkedin,
          };
        }
      } catch {}
    }
    return DEFAULT_SUPERVISOR;
  });

  useEffect(() => {
    fetch("/api/admin/supervisor-info", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.info) {
          const merged: SupervisorInfo = {
            name: data.info.name || DEFAULT_SUPERVISOR.name,
            title: data.info.title || DEFAULT_SUPERVISOR.title,
            phone: data.info.phone || DEFAULT_SUPERVISOR.phone,
            email: data.info.email || DEFAULT_SUPERVISOR.email,
            linkedin: data.info.linkedin || DEFAULT_SUPERVISOR.linkedin,
          };
          setInfo(merged);
          if (typeof window !== "undefined") {
            localStorage.setItem("eelu_supervisor_card", JSON.stringify(merged));
          }
        }
      })
      .catch(() => {});
  }, []);

  const displayName = /^eng\./i.test(info.name.trim())
    ? info.name.trim()
    : `Eng. ${info.name.trim()}`;

  const displayTitle = info.title
    ? info.title.replace(/\s*&\s*Branch Supervisor/i, "").trim() || "Teaching Assistant"
    : "Teaching Assistant";

  const whatsappHref = buildWhatsAppHref(info.phone);
  const emailHref = info.email ? `mailto:${info.email.trim()}` : null;
  const linkedinHref =
    info.linkedin && /^https?:\/\//i.test(info.linkedin.trim())
      ? info.linkedin.trim()
      : null;

  return (
    <div
      className={`dark-preserve relative overflow-hidden rounded-[16px] border border-slate-400/20 shadow-[0_14px_36px_-14px_rgba(3,12,24,0.55)] min-h-[164px] flex items-center ${className}`}
      style={{
        backgroundColor: "#051629",
        fontFamily: "'Outfit', system-ui, sans-serif",
      }}
    >
      {/* Aswan Nile artwork positioned on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0"
        style={{
          backgroundImage: "url('/redesign/nile.webp')",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "right 56%",
          backgroundSize: "auto 142%",
        }}
      />

      {/* Smooth horizontal blending gradient (Desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden sm:block"
        style={{
          background:
            "linear-gradient(90deg, #051629 0%, #051629 48%, rgba(5, 22, 41, 0.84) 60%, rgba(5, 22, 41, 0.18) 78%, rgba(5, 22, 41, 0) 100%)",
        }}
      />

      {/* Stronger blending gradient on Mobile for text legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 sm:hidden"
        style={{
          background:
            "linear-gradient(90deg, #051629 0%, rgba(5, 22, 41, 0.94) 60%, rgba(5, 22, 41, 0.6) 100%)",
        }}
      />

      {/* Foreground real editable HTML content + clickable contact pills */}
      <div className="relative z-10 flex items-center gap-4 sm:gap-6 px-5 py-5 sm:px-9 w-full">
        <div
          aria-hidden="true"
          className="w-14 h-14 sm:w-[76px] sm:h-[76px] rounded-full border-2 border-[#FFBE38] flex items-center justify-center text-[#FFBE38] shrink-0 bg-[#051629]/50"
        >
          <GraduationCap className="w-7 h-7 sm:w-9 sm:h-9" strokeWidth={1.7} />
        </div>

        <div className="min-w-0">
          <span
            className="block text-[11px] sm:text-[12px] font-bold uppercase tracking-[0.18em]"
            style={{ color: "#FFBE38" }}
          >
            BRANCH SUPERVISOR
          </span>
          <h3
            className="mt-0.5 text-lg sm:text-[26px] lg:text-[29px] font-extrabold tracking-tight leading-tight"
            style={{ color: "#FFFFFF" }}
          >
            {displayName}
          </h3>
          <p
            className="mt-0.5 text-sm sm:text-[16px] font-medium"
            style={{ color: "#9CC0E6" }}
          >
            {displayTitle}
          </p>

          {/* Direct Contact Actions: WhatsApp, Email, LinkedIn */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                title={`WhatsApp: ${info.phone}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/12 hover:bg-emerald-500/25 hover:border-emerald-400 px-3 py-1 text-[12px] font-semibold transition-colors"
                style={{ color: "#6EE7B7" }}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp</span>
              </a>
            )}

            {emailHref && (
              <a
                href={emailHref}
                title={`Email: ${info.email}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FFBE38]/35 bg-[#FFBE38]/12 hover:bg-[#FFBE38]/25 hover:border-[#FFBE38] px-3 py-1 text-[12px] font-semibold transition-colors"
                style={{ color: "#FFD269" }}
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>Email</span>
              </a>
            )}

            {linkedinHref && (
              <a
                href={linkedinHref}
                target="_blank"
                rel="noopener noreferrer"
                title="LinkedIn Profile"
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-[#0A66C2]/20 hover:bg-[#0A66C2]/40 hover:border-sky-300 px-3 py-1 text-[12px] font-semibold transition-colors"
                style={{ color: "#7DD3FC" }}
              >
                <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span>LinkedIn</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
