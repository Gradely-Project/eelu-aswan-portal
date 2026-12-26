"use client";

import type { ReactNode } from "react";
import { GraduationCap } from "lucide-react";

interface PortalBannerProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

/**
 * Compact internal page header banner matching UI_Reference `.banner`
 * with the Aswan Nile artwork crop and deep navy gradient overlay.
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
      className="sp-banner w-full border-b no-print"
      style={{ borderColor: "var(--sp-line)" }}
    >
      <div className="max-w-[1360px] w-[89%] mx-auto py-7 sm:py-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="sp-banner-eyebrow inline-flex items-center gap-2 text-[11.5px] sm:text-[12.5px] font-semibold uppercase tracking-[1.8px] text-[#ffc24b]">
            <GraduationCap className="w-[17px] h-[17px] shrink-0" strokeWidth={1.9} />
            <span className="truncate">{eyebrow}</span>
          </div>
          <h1 className="mt-1.5 text-[clamp(1.65rem,3vw,2.6rem)] font-bold leading-[1.1] tracking-[-0.03em] text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1.5 text-[13.5px] sm:text-[14.5px] text-[#d4dfef] max-w-2xl">
              {subtitle}
            </p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2.5 flex-wrap shrink-0">{actions}</div>}
      </div>
    </section>
  );
}
