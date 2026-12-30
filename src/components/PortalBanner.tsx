"use client";

import type { ReactNode } from "react";
import { GraduationCap } from "lucide-react";

interface PortalBannerProps {
  eyebrow: string;
  title: ReactNode;
  subtitle?: string;
  actions?: ReactNode;
}

/**
 * Compact internal page header banner matching the bright Aswan Nile panorama reference.
 * Preserves crisp white/gold contrast in both Light and Dark themes.
 */
export default function PortalBanner({
  eyebrow,
  title,
  subtitle,
  actions,
}: PortalBannerProps) {
  return (
    <section
      className="sp-banner dark-preserve w-full border-b no-print"
      style={{ borderColor: "var(--sp-line)" }}
    >
      <div className="portal-shell-container py-5 sm:py-6 min-h-[144px] sm:min-h-[168px] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="sp-banner-eyebrow inline-flex items-center gap-2 text-[11.5px] sm:text-[12.5px] font-bold uppercase tracking-[1.8px] text-[#ffc24b]">
            <GraduationCap className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
            <span className="truncate">{eyebrow}</span>
          </div>
          <h1 className="mt-1 text-[clamp(1.75rem,3vw,2.65rem)] font-extrabold leading-[1.08] tracking-[-0.03em] text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-[13.5px] text-[#d4dfef] max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>}
      </div>
    </section>
  );
}
