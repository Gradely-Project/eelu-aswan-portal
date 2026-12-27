"use client";

import { useEffect, useState } from "react";
import { GraduationCap, Mail, ExternalLink } from "lucide-react";

interface SupervisorInfo {
  name: string;
  title: string;
  email?: string;
  linkedin?: string;
}

const DEFAULT_SUPERVISOR: SupervisorInfo = {
  name: "Eng. Abdelrahman Mahmoud",
  title: "Branch Supervisor · Teaching Assistant",
};

export default function PortalFooter() {
  const [supervisor, setSupervisor] = useState<SupervisorInfo>(DEFAULT_SUPERVISOR);

  useEffect(() => {
    fetch("/api/admin/supervisor-info", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.info?.name) {
          setSupervisor({
            name: d.info.name,
            title: d.info.title || DEFAULT_SUPERVISOR.title,
            email: d.info.email,
            linkedin: d.info.linkedin,
          });
        }
      })
      .catch(() => {});
  }, []);

  return (
    <footer
      className="w-full border-t mt-auto no-print pb-20 sm:pb-0"
      style={{
        backgroundColor: "var(--sp-bg)",
        borderColor: "var(--sp-line)",
        color: "var(--sp-muted)",
      }}
    >
      <div className="portal-shell-container py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-gold)",
            }}
          >
            <GraduationCap className="w-4 h-4" />
          </span>
          <div>
            <p className="font-semibold text-[var(--sp-ink)]">
              EELU Aswan Student Branch
            </p>
            <p className="text-[11px] text-[var(--sp-muted)]">
              Egyptian E-Learning University · Academic Portal
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:text-right">
          <div>
            <p className="font-semibold text-[var(--sp-ink)]">
              {supervisor.name}
            </p>
            <p className="text-[11px] text-[var(--sp-muted)]">
              {supervisor.title}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {supervisor.email && (
              <a
                href={`mailto:${supervisor.email}`}
                title={`Email ${supervisor.name}`}
                aria-label={`Email ${supervisor.name}`}
                className="w-8 h-8 rounded-lg border flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-gold)] hover:border-[#ffbe38]/60 transition-colors"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
            )}
            {supervisor.linkedin && (
              <a
                href={supervisor.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                title={`${supervisor.name} on LinkedIn`}
                aria-label={`${supervisor.name} on LinkedIn`}
                className="w-8 h-8 rounded-lg border flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-gold)] hover:border-[#ffbe38]/60 transition-colors"
                style={{
                  backgroundColor: "var(--sp-panel)",
                  borderColor: "var(--sp-line)",
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
