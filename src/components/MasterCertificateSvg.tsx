"use client";

import React, { useId } from "react";
import type {
  ResolvedCertificateData,
  SkillIconKey,
  WatermarkKey,
} from "@/lib/certificateConfig";

interface MasterCertificateSvgProps {
  data: ResolvedCertificateData;
  qrDataUrl?: string | null;
  logoHref?: string;
  className?: string;
  svgRef?: React.Ref<SVGSVGElement>;
}

/**
 * Splits a sentence cleanly into 1 or 2 balanced lines if it exceeds maxChars.
 */
function wrapTextTwoLines(text: string, maxChars = 76): string[] {
  const clean = (text || "").trim();
  if (!clean || clean.length <= maxChars) return [clean];
  const words = clean.split(/\s+/);
  const mid = Math.ceil(clean.length / 2);
  let line1 = "";
  let line2 = "";
  for (const w of words) {
    if (!line2 && (line1.length + w.length + 1 <= mid + 8 || !line1)) {
      line1 = line1 ? `${line1} ${w}` : w;
    } else {
      line2 = line2 ? `${line2} ${w}` : w;
    }
  }
  return line2 ? [line1, line2] : [line1];
}

/**
 * Dynamic font sizing so very long student names never clip or overlap the right watermark.
 */
function getStudentNameFontSize(name: string): number {
  const len = (name || "").trim().length;
  if (len <= 22) return 60;
  if (len <= 28) return 54;
  if (len <= 34) return 46;
  if (len <= 42) return 40;
  return 34;
}

function getTrackNameFontSize(track: string): number {
  const len = (track || "").trim().length;
  if (len <= 22) return 56;
  if (len <= 30) return 48;
  if (len <= 38) return 40;
  return 34;
}

/**
 * Crisp scalable vector icons for the Skills Covered pill.
 */
function SkillVectorIcon({
  icon,
  x,
  y,
  size = 32,
}: {
  icon: SkillIconKey;
  x: number;
  y: number;
  size?: number;
}) {
  const s = size / 24;
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`}>
      {icon === "database" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="12" cy="5" rx="8" ry="3.2" fill="#EBF1F8" />
          <path d="M4 5v14c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V5" />
          <path d="M4 10c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2" />
          <path d="M4 15c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2" />
        </g>
      )}
      {icon === "python" && (
        <g>
          <path
            d="M11.8 2.2c-4.2 0-4 1.8-4 1.8v2.2h4.2v.8H6.2S3 6.7 3 11.4c0 4.6 2.8 4.4 2.8 4.4h1.7v-2.1s-.1-2.8 2.7-2.8h4.2s2.4 0 2.4-2.3V4.5s.4-2.3-5-2.3zm-2.3 1.3a.9.9 0 110 1.8.9.9 0 010-1.8z"
            fill="#1D4E7A"
          />
          <path
            d="M12.2 21.8c4.2 0 4-1.8 4-1.8v-2.2H12v-.8h5.8s3.2.3 3.2-4.4c0-4.6-2.8-4.4-2.8-4.4h-1.7v2.1s.1 2.8-2.7 2.8H9.6s-2.4 0-2.4 2.3v4.1s-.4 2.3 5 2.3zm2.3-1.3a.9.9 0 110-1.8.9.9 0 010 1.8z"
            fill="#D49B2A"
          />
        </g>
      )}
      {icon === "code" && (
        <g stroke="#0A1E3A" strokeWidth="2.1" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="8 6 2 12 8 18" />
          <polyline points="16 6 22 12 16 18" />
          <line x1="14" y1="4" x2="10" y2="20" stroke="#C88D22" />
        </g>
      )}
      {icon === "globe" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9.5" fill="#EBF1F8" />
          <ellipse cx="12" cy="12" rx="4.2" ry="9.5" />
          <line x1="2.5" y1="12" x2="21.5" y2="12" />
          <path d="M4.2 7.5h15.6M4.2 16.5h15.6" stroke="#C88D22" strokeWidth="1.5" />
        </g>
      )}
      {icon === "brain" && (
        <g stroke="#0A1E3A" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9.5 3.5a3.5 3.5 0 00-3.4 4.3A3.5 3.5 0 004 11a3.5 3.5 0 001.5 2.9A3.5 3.5 0 008.5 20h2V3.5h-1z" fill="#EBF1F8" />
          <path d="M14.5 3.5a3.5 3.5 0 013.4 4.3A3.5 3.5 0 0120 11a3.5 3.5 0 01-1.5 2.9A3.5 3.5 0 0115.5 20h-2V3.5h1z" fill="#EBF1F8" />
          <circle cx="8.5" cy="9" r="1.1" fill="#C88D22" stroke="none" />
          <circle cx="15.5" cy="9" r="1.1" fill="#C88D22" stroke="none" />
          <circle cx="8.5" cy="14.5" r="1.1" fill="#C88D22" stroke="none" />
          <circle cx="15.5" cy="14.5" r="1.1" fill="#C88D22" stroke="none" />
        </g>
      )}
      {icon === "shield" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2.5l8 3.2v6.1c0 5-3.4 8.6-8 10.2-4.6-1.6-8-5.2-8-10.2V5.7l8-3.2z" fill="#EBF1F8" />
          <polyline points="8.8 12.2 11 14.5 15.5 9.8" stroke="#C88D22" strokeWidth="2.2" />
        </g>
      )}
      {icon === "lock" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" fill="#EBF1F8" />
          <path d="M8 10.5V7.5a4 4 0 018 0v3" />
          <circle cx="12" cy="15.5" r="1.4" fill="#C88D22" stroke="none" />
        </g>
      )}
      {icon === "terminal" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2.5" y="4" width="19" height="16" rx="2.5" fill="#EBF1F8" />
          <polyline points="6.5 9 10 12 6.5 15" stroke="#C88D22" strokeWidth="2.1" />
          <line x1="12" y1="15" x2="17" y2="15" />
        </g>
      )}
      {icon === "chart" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 20h18" />
          <rect x="5" y="12" width="3.2" height="8" rx="0.8" fill="#EBF1F8" />
          <rect x="10.4" y="8" width="3.2" height="12" rx="0.8" fill="#C88D22" stroke="#B07A18" />
          <rect x="15.8" y="4.5" width="3.2" height="15.5" rx="0.8" fill="#0A1E3A" />
        </g>
      )}
      {icon === "megaphone" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 13.5v-3l12-4.5v12L4 13.5z" fill="#EBF1F8" />
          <path d="M7.5 14.8l1.2 4.7a1.3 1.3 0 002.5-.5l-.7-3.5" />
          <path d="M19 9.5a3.5 3.5 0 010 5" stroke="#C88D22" strokeWidth="2.1" />
        </g>
      )}
      {icon === "cpu" && (
        <g stroke="#0A1E3A" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <rect x="6" y="6" width="12" height="12" rx="2" fill="#EBF1F8" />
          <rect x="9.5" y="9.5" width="5" height="5" fill="#C88D22" stroke="none" />
          <path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5" />
        </g>
      )}
      {icon === "layers" && (
        <g stroke="#C88D22" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 3 21 7.8 12 12.6 3 7.8 12 3" fill="#FDF3DC" />
          <polyline points="3 12.4 12 17.2 21 12.4" />
          <polyline points="3 16.8 12 21.6 21 16.8" />
        </g>
      )}
      {icon === "git" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6.5" cy="6" r="2.5" fill="#EBF1F8" />
          <circle cx="17.5" cy="6" r="2.5" fill="#FDF3DC" stroke="#C88D22" />
          <circle cx="6.5" cy="18" r="2.5" fill="#EBF1F8" />
          <path d="M6.5 8.5v7M17.5 8.5c0 4-11 2-11 7" />
        </g>
      )}
      {icon === "sparkles" && (
        <g fill="#C88D22" stroke="#0A1E3A" strokeWidth="1.2" strokeLinejoin="round">
          <path d="M12 2.5l2.1 6.4 6.4 2.1-6.4 2.1L12 19.5l-2.1-6.4-6.4-2.1 6.4-2.1L12 2.5z" />
          <circle cx="19" cy="5.5" r="1.4" fill="#0A1E3A" stroke="none" />
        </g>
      )}
      {icon === "award" && (
        <g stroke="#0A1E3A" strokeWidth="1.9" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="9" r="5.8" fill="#FDF3DC" stroke="#C88D22" />
          <polyline points="8.5 14 7.5 21.5 12 19 16.5 21.5 15.5 14" />
        </g>
      )}
    </g>
  );
}

/**
 * Right-side subtle track-specific watermark matching the reference's soft steel-blue + gold-orbit aesthetic.
 */
function TrackWatermark({ watermarkKey }: { watermarkKey: WatermarkKey }) {
  return (
    <g transform="translate(1075, 255)" opacity="0.92" aria-hidden="true">
      {/* Subtle tilted warm-gold orbit ring matching reference */}
      <ellipse
        cx="175"
        cy="170"
        rx="185"
        ry="72"
        transform="rotate(-24 175 170)"
        fill="none"
        stroke="#DFBA6A"
        strokeWidth="4"
        opacity="0.34"
      />
      <ellipse
        cx="175"
        cy="170"
        rx="165"
        ry="58"
        transform="rotate(-24 175 170)"
        fill="none"
        stroke="#C5D1DF"
        strokeWidth="1.5"
        opacity="0.35"
      />

      {watermarkKey === "data-analysis" && (
        <g>
          {/* Database cylinder */}
          <g transform="translate(65, 45)" opacity="0.46">
            <path
              d="M10 34 v118 c0 16 36 28 80 28 s80-12 80-28 V34"
              fill="#B9C7D8"
              stroke="#7A8FA8"
              strokeWidth="4"
            />
            <ellipse cx="90" cy="34" rx="80" ry="26" fill="#D4DFEC" stroke="#7A8FA8" strokeWidth="4" />
            <path d="M10 74 c0 16 36 28 80 28 s80-12 80-28" fill="none" stroke="#7A8FA8" strokeWidth="3.5" />
            <path d="M10 114 c0 16 36 28 80 28 s80-12 80-28" fill="none" stroke="#7A8FA8" strokeWidth="3.5" />
          </g>
          {/* Code window </> */}
          <g transform="translate(185, 102)" opacity="0.48">
            <rect x="0" y="0" width="142" height="106" rx="14" fill="#E6EEF6" stroke="#7A8FA8" strokeWidth="4" />
            <line x1="0" y1="28" x2="142" y2="28" stroke="#7A8FA8" strokeWidth="3" />
            <circle cx="18" cy="14" r="4" fill="#7A8FA8" />
            <circle cx="32" cy="14" r="4" fill="#7A8FA8" />
            <circle cx="46" cy="14" r="4" fill="#7A8FA8" />
            <text
              x="71"
              y="80"
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
              fontSize="36"
              fill="#687F9B"
            >
              &lt;/&gt;
            </text>
          </g>
          {/* SQL badge */}
          <g transform="translate(46, 212)" opacity="0.52">
            <rect x="0" y="0" width="84" height="46" rx="10" fill="#E8EFF7" stroke="#7A8FA8" strokeWidth="3.5" />
            <text
              x="42"
              y="32"
              textAnchor="middle"
              fontFamily="Outfit, sans-serif"
              fontWeight="700"
              fontSize="24"
              fill="#6B829D"
            >
              SQL
            </text>
          </g>
          {/* Python emblem */}
          <g transform="translate(148, 178) scale(3.7)" opacity="0.58">
            <path
              d="M11.8 2.2c-4.2 0-4 1.8-4 1.8v2.2h4.2v.8H6.2S3 6.7 3 11.4c0 4.6 2.8 4.4 2.8 4.4h1.7v-2.1s-.1-2.8 2.7-2.8h4.2s2.4 0 2.4-2.3V4.5s.4-2.3-5-2.3zm-2.3 1.3a.9.9 0 110 1.8.9.9 0 010-1.8z"
              fill="#6E85A1"
            />
            <path
              d="M12.2 21.8c4.2 0 4-1.8 4-1.8v-2.2H12v-.8h5.8s3.2.3 3.2-4.4c0-4.6-2.8-4.4-2.8-4.4h-1.7v2.1s.1 2.8-2.7 2.8H9.6s-2.4 0-2.4 2.3v4.1s-.4 2.3 5 2.3zm2.3-1.3a.9.9 0 110-1.8.9.9 0 010 1.8z"
              fill="#8AA0B8"
            />
          </g>
        </g>
      )}

      {watermarkKey === "ai" && (
        <g transform="translate(55, 45)" opacity="0.48">
          {/* Stylized neural brain */}
          <path
            d="M115 28 C78 28 52 54 52 88 C36 98 28 118 34 138 C24 156 30 182 48 194 C54 220 78 238 110 238 L122 238 L122 28 Z"
            fill="#CBD7E6"
            stroke="#6F86A2"
            strokeWidth="4"
          />
          <path
            d="M133 28 C170 28 196 54 196 88 C212 98 220 118 214 138 C224 156 218 182 200 194 C194 220 170 238 138 238 L126 238 L126 28 Z"
            fill="#DDE6F2"
            stroke="#6F86A2"
            strokeWidth="4"
          />
          {/* Neural nodes & links */}
          <g stroke="#5D7491" strokeWidth="3">
            <line x1="82" y1="88" x2="124" y2="112" />
            <line x1="166" y1="88" x2="124" y2="112" />
            <line x1="74" y1="148" x2="124" y2="112" />
            <line x1="176" y1="148" x2="124" y2="112" />
            <line x1="94" y1="196" x2="156" y2="196" />
          </g>
          {[
            [82, 88],
            [166, 88],
            [124, 112],
            [74, 148],
            [176, 148],
            [94, 196],
            [156, 196],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="9" fill="#E8EFF7" stroke="#5D7491" strokeWidth="3.5" />
          ))}
          <rect x="195" y="196" width="68" height="40" rx="10" fill="#E8EFF7" stroke="#7A8FA8" strokeWidth="3.5" />
          <text x="229" y="224" textAnchor="middle" fontFamily="Outfit, sans-serif" fontWeight="800" fontSize="22" fill="#687F9B">
            AI
          </text>
        </g>
      )}

      {watermarkKey === "cyber-security" && (
        <g transform="translate(65, 42)" opacity="0.48">
          <path
            d="M112 16 L206 52 V128 C206 188 166 232 112 254 C58 232 18 188 18 128 V52 Z"
            fill="#D4DFEC"
            stroke="#6E85A1"
            strokeWidth="4.5"
          />
          <path
            d="M112 42 L182 68 V126 C182 172 152 206 112 224 C72 206 42 172 42 126 V68 Z"
            fill="#E9F0F8"
            stroke="#859BB4"
            strokeWidth="2.5"
          />
          {/* Padlock inside shield */}
          <rect x="78" y="122" width="68" height="58" rx="10" fill="#B9C8DA" stroke="#5E7693" strokeWidth="4" />
          <path d="M92 122 V102 a20 20 0 0 1 40 0 v20" fill="none" stroke="#5E7693" strokeWidth="4.5" />
          <circle cx="112" cy="148" r="7" fill="#5E7693" />
          <line x1="112" y1="155" x2="112" y2="167" stroke="#5E7693" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {watermarkKey === "web-dev" && (
        <g transform="translate(42, 62)" opacity="0.48">
          <rect x="10" y="14" width="230" height="162" rx="16" fill="#DCE6F2" stroke="#6E85A1" strokeWidth="4" />
          <line x1="10" y1="48" x2="240" y2="48" stroke="#6E85A1" strokeWidth="3.5" />
          <circle cx="32" cy="31" r="5" fill="#6E85A1" />
          <circle cx="50" cy="31" r="5" fill="#6E85A1" />
          <circle cx="68" cy="31" r="5" fill="#6E85A1" />
          <text x="125" y="126" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="54" fill="#637A96">
            &lt;/&gt;
          </text>
          <rect x="160" y="142" width="110" height="62" rx="12" fill="#ECF2F9" stroke="#6E85A1" strokeWidth="3.5" />
          <text x="215" y="182" textAnchor="middle" fontFamily="Outfit, sans-serif" fontWeight="700" fontSize="22" fill="#637A96">
            HTML · JS
          </text>
        </g>
      )}

      {watermarkKey === "programming" && (
        <g transform="translate(50, 56)" opacity="0.48">
          <rect x="14" y="16" width="224" height="164" rx="16" fill="#D6E1EE" stroke="#6E85A1" strokeWidth="4" />
          <line x1="14" y1="48" x2="238" y2="48" stroke="#6E85A1" strokeWidth="3" />
          <text x="126" y="128" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="56" fill="#637A96">
            &#123; ; &#125;
          </text>
          <rect x="150" y="148" width="116" height="58" rx="12" fill="#ECF2F9" stroke="#6E85A1" strokeWidth="3.5" />
          <text x="208" y="185" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="24" fill="#637A96">
            &gt;_ DEV
          </text>
        </g>
      )}

      {watermarkKey === "digital-marketing" && (
        <g transform="translate(52, 56)" opacity="0.48">
          {/* Analytics bar chart */}
          <rect x="16" y="142" width="38" height="72" rx="6" fill="#CBD7E6" stroke="#6E85A1" strokeWidth="3.5" />
          <rect x="68" y="104" width="38" height="110" rx="6" fill="#DCE6F2" stroke="#6E85A1" strokeWidth="3.5" />
          <rect x="120" y="64" width="38" height="150" rx="6" fill="#BAC8DA" stroke="#6E85A1" strokeWidth="3.5" />
          <path d="M26 116 L88 76 L142 38 L216 26" fill="none" stroke="#637A96" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="194 16 218 25 206 48" fill="none" stroke="#637A96" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="210" cy="148" r="46" fill="#E8EFF7" stroke="#6E85A1" strokeWidth="3.5" />
          <circle cx="210" cy="148" r="24" fill="none" stroke="#6E85A1" strokeWidth="3" />
          <circle cx="210" cy="148" r="8" fill="#6E85A1" />
        </g>
      )}

      {watermarkKey === "academic" && (
        <g transform="translate(65, 48)" opacity="0.44">
          <circle cx="115" cy="115" r="96" fill="#DCE6F2" stroke="#6E85A1" strokeWidth="4" />
          <circle cx="115" cy="115" r="76" fill="none" stroke="#859BB4" strokeWidth="2.5" strokeDasharray="7 6" />
          <polygon points="115 58 190 92 115 126 40 92" fill="#B9C8DA" stroke="#5E7693" strokeWidth="3.5" />
          <path d="M72 108 v36 c0 14 20 24 43 24 s43-10 43-24 v-36" fill="none" stroke="#5E7693" strokeWidth="4" />
        </g>
      )}
    </g>
  );
}

/**
 * Golden Laurel Branch SVG (mirrored for left & right of academic year)
 */
function GoldenLaurel({
  x,
  y,
  flip = false,
  gradId,
}: {
  x: number;
  y: number;
  flip?: boolean;
  gradId: string;
}) {
  return (
    <g
      transform={`translate(${x}, ${y}) ${flip ? "scale(-1, 1)" : ""}`}
      fill={`url(#${gradId})`}
    >
      <path d="M0 0 C-14 -12 -18 -34 -8 -54" fill="none" stroke={`url(#${gradId})`} strokeWidth="2.6" strokeLinecap="round" />
      <ellipse cx="-16" cy="-10" rx="8.5" ry="3.6" transform="rotate(-24 -16 -10)" />
      <ellipse cx="-21" cy="-23" rx="9" ry="3.7" transform="rotate(-12 -21 -23)" />
      <ellipse cx="-20" cy="-37" rx="8.5" ry="3.5" transform="rotate(6 -20 -37)" />
      <ellipse cx="-14" cy="-49" rx="7.5" ry="3.2" transform="rotate(24 -14 -49)" />
      <ellipse cx="-4" cy="-16" rx="7.5" ry="3.2" transform="rotate(28 -4 -16)" />
      <ellipse cx="-8" cy="-30" rx="8" ry="3.4" transform="rotate(34 -8 -30)" />
      <ellipse cx="-6" cy="-43" rx="7" ry="3" transform="rotate(42 -6 -43)" />
    </g>
  );
}

export default function MasterCertificateSvg({
  data,
  qrDataUrl,
  logoHref = "/logo_icon.png",
  className = "w-full h-auto block",
  svgRef,
}: MasterCertificateSvgProps) {
  const uid = useId().replace(/:/g, "");
  const navyCornerId = `navyCorner_${uid}`;
  const goldRibbonId = `goldRibbon_${uid}`;
  const goldBorderId = `goldBorder_${uid}`;
  const goldTextId = `goldText_${uid}`;
  const goldBarId = `goldBar_${uid}`;
  const silkWaveId = `silkWave_${uid}`;
  const clipBorderId = `clipBorder_${uid}`;

  const nameFontSize = getStudentNameFontSize(data.studentName);
  const trackFontSize = getTrackNameFontSize(data.displayTrackName);
  const appreciationLines = wrapTextTwoLines(data.appreciationText, 78);

  // Build Skills & Hours pill items dynamically
  const hasHours = typeof data.trainingHours === "number" && data.trainingHours > 0;
  const skills = (data.skills || []).filter((s) => s.label && s.label.trim().length > 0).slice(0, 4);
  const showSkillsPill = hasHours || skills.length > 0;

  // Dynamic layout for the horizontal Skills & Hours pill (x=152..1333, width=1181)
  const pillX = 152;
  const pillY = 678;
  const pillW = 1181;
  const pillH = 92;

  type PillSegment =
    | { kind: "hours"; widthWeight: number }
    | { kind: "skillsHeader"; widthWeight: number }
    | { kind: "skill"; label: string; icon: SkillIconKey; widthWeight: number };

  const pillSegments: PillSegment[] = [];
  if (hasHours) pillSegments.push({ kind: "hours", widthWeight: 1.25 });
  if (skills.length > 0) {
    pillSegments.push({ kind: "skillsHeader", widthWeight: 1.15 });
    skills.forEach((sk) => {
      const weight = Math.max(0.85, Math.min(1.45, 0.72 + sk.label.length * 0.042));
      pillSegments.push({ kind: "skill", label: sk.label, icon: sk.icon, widthWeight: weight });
    });
  }
  const totalWeight = pillSegments.reduce((acc, s) => acc + s.widthWeight, 0) || 1;
  let runningX = pillX + 18;
  const innerPillW = pillW - 36;
  const positionedSegments = pillSegments.map((seg) => {
    const w = (seg.widthWeight / totalWeight) * innerPillW;
    const startX = runningX;
    runningX += w;
    return { ...seg, startX, width: w, centerX: startX + w / 2 };
  });

  // Dynamic 1–5 signatory columns (x=66..1419, width=1353)
  const sigs = (data.signatories || []).slice(0, 5);
  const sigCount = sigs.length;
  const sigAreaX = sigCount <= 2 ? 220 : sigCount === 3 ? 130 : 66;
  const sigAreaW = 1485 - sigAreaX * 2;
  const sigColW = sigCount > 0 ? sigAreaW / sigCount : sigAreaW;
  const sigNameSize = sigCount >= 5 ? 19.5 : sigCount === 4 ? 21 : 23;
  const sigRoleSize = sigCount >= 5 ? 16.5 : sigCount === 4 ? 17.5 : 19;

  // Compute track name dash positions dynamically based on estimated text width
  const estTrackW = Math.min(820, Math.max(260, data.displayTrackName.length * (trackFontSize * 0.56)));
  const trackLeftDashEnd = Math.max(260, 742.5 - estTrackW / 2 - 26);
  const trackRightDashStart = Math.min(1225, 742.5 + estTrackW / 2 + 26);

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1485 1050"
      width="100%"
      className={className}
      role="img"
      aria-label={`Official EELU Aswan Certificate for ${data.studentName}`}
      style={{
        backgroundColor: "#FFFFFF",
        colorScheme: "light",
        display: "block",
      }}
    >
      <defs>
        {/* Deep Institutional Navy Gradient for Corner Ribbons */}
        <linearGradient id={navyCornerId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#031326" />
          <stop offset="55%" stopColor="#07213F" />
          <stop offset="100%" stopColor="#0B2E54" />
        </linearGradient>

        {/* Rich Metallic Gold Gradient for Corner Curves & Ribbon */}
        <linearGradient id={goldRibbonId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#B8801C" />
          <stop offset="28%" stopColor="#F4D374" />
          <stop offset="55%" stopColor="#D89F2F" />
          <stop offset="82%" stopColor="#F7DC88" />
          <stop offset="100%" stopColor="#AA7417" />
        </linearGradient>

        {/* Metallic Gold Horizontal Bar Gradient */}
        <linearGradient id={goldBarId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#D69C2B" />
          <stop offset="26%" stopColor="#F4D376" />
          <stop offset="55%" stopColor="#E6AE39" />
          <stop offset="82%" stopColor="#F4CE6A" />
          <stop offset="100%" stopColor="#CE9122" />
        </linearGradient>

        {/* Metallic Gold Border Gradient */}
        <linearGradient id={goldBorderId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#C99229" />
          <stop offset="35%" stopColor="#EBC662" />
          <stop offset="65%" stopColor="#C28922" />
          <stop offset="100%" stopColor="#E7C15E" />
        </linearGradient>

        {/* Rich Gold Typography Fill */}
        <linearGradient id={goldTextId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#BE8A22" />
          <stop offset="50%" stopColor="#A67418" />
          <stop offset="100%" stopColor="#8F6111" />
        </linearGradient>

        {/* Subtle Silk Wave Gradient */}
        <linearGradient id={silkWaveId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#EEF2F7" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#F5F7FA" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#E8EEF5" stopOpacity="0.8" />
        </linearGradient>

        <clipPath id={clipBorderId}>
          <rect x="0" y="0" width="1485" height="1050" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipBorderId})`}>
        {/* 1. Pure White Paper Background */}
        <rect x="0" y="0" width="1485" height="1050" fill="#FFFFFF" />

        {/* 2. Subtle Gray Flowing Silk Curves (Matching Reference) */}
        <path
          d="M0 540 C260 440 460 510 740 430 C1050 340 1280 220 1485 110 L1485 360 C1230 460 980 540 690 610 C400 680 180 710 0 780 Z"
          fill={`url(#${silkWaveId})`}
        />
        <path
          d="M0 780 C310 690 590 740 940 650 C1190 585 1360 510 1485 450 L1485 730 C1260 800 960 870 610 920 C330 960 150 970 0 990 Z"
          fill="#F4F6FA"
          opacity="0.72"
        />
        <path
          d="M0 640 C280 560 540 600 840 520 C1120 445 1320 350 1485 260"
          fill="none"
          stroke="#E4EAF2"
          strokeWidth="2.5"
          opacity="0.75"
        />
        <path
          d="M0 845 C320 770 660 810 990 720 C1220 658 1370 590 1485 530"
          fill="none"
          stroke="#E6ECF3"
          strokeWidth="2"
          opacity="0.7"
        />

        {/* 3. Subtle Right-Side Track-Specific Watermark */}
        <TrackWatermark watermarkKey={data.watermarkKey} />

        {/* 4. Thin Rounded Metallic Gold Outer Border */}
        <rect
          x="19"
          y="19"
          width="1447"
          height="1012"
          rx="28"
          ry="28"
          fill="none"
          stroke={`url(#${goldBorderId})`}
          strokeWidth="3.5"
        />

        {/* 5. Top-Left Navy & Gold Sweeping Corner Decoration */}
        <g>
          {/* Outer metallic gold sweeping ribbon */}
          <path
            d="M0 0 L470 0 C375 58 320 155 245 225 C170 295 82 325 0 412 Z"
            fill={`url(#${goldRibbonId})`}
          />
          {/* Deep navy curved corner over gold ribbon */}
          <path
            d="M0 0 L432 0 C342 54 294 144 222 210 C150 276 72 296 0 368 Z"
            fill={`url(#${navyCornerId})`}
          />
          {/* Subtle inner gold highlight curve inside navy corner */}
          <path
            d="M0 342 C68 278 144 258 210 198 C276 138 322 52 406 0"
            fill="none"
            stroke="#E5B952"
            strokeWidth="2.2"
            opacity="0.55"
          />
          {/* Corner border accent frame inside top-left navy */}
          <path
            d="M19 325 L19 47 A28 28 0 0 1 47 19 L385 19"
            fill="none"
            stroke={`url(#${goldBorderId})`}
            strokeWidth="3"
            opacity="0.9"
          />

          {/* Official EELU Aswan Student Branch Logo Lockup (Top-Left) */}
          <g transform="translate(42, 54)">
            {/* Crisp white rounded emblem preserving official logo_icon.png contrast on dark navy */}
            <rect x="0" y="2" width="76" height="80" rx="14" fill="#FFFFFF" />
            <image
              href={logoHref}
              x="6"
              y="7"
              width="64"
              height="70"
              preserveAspectRatio="xMidYMid meet"
            />
            {/* Thin vertical gold divider */}
            <line x1="92" y1="6" x2="92" y2="82" stroke="#EAB844" strokeWidth="2.4" />
            {/* Official Branch Wordmark */}
            <text
              x="108"
              y="33"
              fontFamily="'Outfit', 'Inter', sans-serif"
              fontWeight="800"
              fontSize="28"
              fill="#FFFFFF"
              letterSpacing="1.2"
            >
              EELU
            </text>
            <text
              x="108"
              y="62"
              fontFamily="'Outfit', 'Inter', sans-serif"
              fontWeight="800"
              fontSize="29"
              fill="#F1BE48"
              letterSpacing="0.4"
            >
              Aswan
            </text>
            <text
              x="108"
              y="81"
              fontFamily="'Outfit', 'Inter', sans-serif"
              fontWeight="500"
              fontSize="14.5"
              fill="#E5EDF6"
              letterSpacing="0.4"
            >
              Student Branch
            </text>
          </g>
        </g>

        {/* 6. Bottom-Right Mirrored Navy & Gold Sweeping Corner Decoration */}
        <g>
          {/* Metallic gold sweeping accent */}
          <path
            d="M1135 1050 C1215 998 1300 976 1380 940 C1428 918 1460 894 1485 864 L1485 1050 Z"
            fill={`url(#${goldRibbonId})`}
          />
          {/* Deep navy lower curve */}
          <path
            d="M1175 1050 C1248 1008 1322 990 1398 958 C1438 940 1465 918 1485 894 L1485 1050 Z"
            fill={`url(#${navyCornerId})`}
          />
          {/* Corner border accent frame inside bottom-right navy */}
          <path
            d="M1466 914 L1466 1003 A28 28 0 0 1 1438 1031 L1195 1031"
            fill="none"
            stroke={`url(#${goldBorderId})`}
            strokeWidth="3"
            opacity="0.9"
          />
        </g>

        {/* 7. Academic Year Centered Between Golden Laurels */}
        <g>
          <GoldenLaurel x={576} y={106} gradId={goldRibbonId} />
          <line x1="594" y1="80" x2="646" y2="80" stroke="#C89128" strokeWidth="2.4" strokeLinecap="round" />
          <text
            x="742.5"
            y="91"
            textAnchor="middle"
            fontFamily="'Outfit', 'Inter', sans-serif"
            fontWeight="700"
            fontSize="31"
            fill="#B57E1D"
            letterSpacing="1.2"
          >
            {data.academicYear}
          </text>
          <line x1="839" y1="80" x2="891" y2="80" stroke="#C89128" strokeWidth="2.4" strokeLinecap="round" />
          <GoldenLaurel x={909} y={106} flip gradId={goldRibbonId} />
        </g>

        {/* 8. Large Navy Serif CERTIFICATE Heading */}
        <text
          x="742.5"
          y="196"
          textAnchor="middle"
          fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
          fontWeight="800"
          fontSize="88"
          fill="#091D38"
          letterSpacing="5.5"
        >
          CERTIFICATE
        </text>

        {/* 9. Metallic Gold Parallelogram Ribbon Containing OF COMPLETION (or Type) */}
        <g>
          <polygon
            points="495,213 1020,213 990,262 465,262"
            fill={`url(#${goldBarId})`}
          />
          <text
            x="742.5"
            y="246"
            textAnchor="middle"
            fontFamily="'Outfit', 'Inter', sans-serif"
            fontWeight="700"
            fontSize="24.5"
            fill="#091D38"
            letterSpacing="8.5"
          >
            {data.ribbonText.toUpperCase()}
          </text>
        </g>

        {/* 10. Centered Introductory Line */}
        <text
          x="742.5"
          y="314"
          textAnchor="middle"
          fontFamily="'Outfit', 'Inter', sans-serif"
          fontWeight="400"
          fontSize="27"
          fill="#102847"
        >
          {data.introText}
        </text>

        {/* 11. Large Bold Gold Serif Student Full Name */}
        <text
          x="742.5"
          y="404"
          textAnchor="middle"
          fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
          fontWeight="700"
          fontSize={nameFontSize}
          fill={`url(#${goldTextId})`}
          letterSpacing="0.5"
        >
          {data.studentName}
        </text>

        {/* 12. Golden Horizontal Divider with Centered Star Medal */}
        <g>
          <polygon points="340,446 706,443.5 706,448.5" fill={`url(#${goldBarId})`} />
          <polygon points="1145,446 779,443.5 779,448.5" fill={`url(#${goldBarId})`} />

          {/* Centered Rosette Star Medal with Dual Ribbons */}
          <g transform="translate(742.5, 446)">
            {/* Dual downward ribbons */}
            <polygon points="-13,14 -20,38 -9,31 -2,38 0,18" fill="#C6881F" />
            <polygon points="13,14 20,38 9,31 2,38 0,18" fill="#DF9F2B" />
            {/* Outer serrated/gold medallion ring */}
            <circle cx="0" cy="0" r="22" fill={`url(#${goldRibbonId})`} stroke="#B87E1A" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="16.5" fill="#FFFDF7" stroke="#D59B2C" strokeWidth="1.8" />
            {/* 5-Point Star */}
            <polygon
              points="0,-10.5 3.1,-3.6 10.5,-3 4.8,1.9 6.6,9.2 0,5.2 -6.6,9.2 -4.8,1.9 -10.5,-3 -3.1,-3.6"
              fill="#D49626"
            />
          </g>
        </g>

        {/* 13. Completion Prefix Line */}
        <text
          x="742.5"
          y="514"
          textAnchor="middle"
          fontFamily="'Outfit', 'Inter', sans-serif"
          fontWeight="400"
          fontSize="26"
          fill="#102847"
        >
          {data.completionPrefix}
        </text>

        {/* 14. Large Navy Serif Track Name Flanked by Gold Tapered Dashes */}
        <g>
          <polygon
            points={`${Math.max(180, trackLeftDashEnd - 95)},568 ${trackLeftDashEnd},565.5 ${trackLeftDashEnd},570.5`}
            fill={`url(#${goldBarId})`}
          />
          <text
            x="742.5"
            y="584"
            textAnchor="middle"
            fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
            fontWeight="800"
            fontSize={trackFontSize}
            fill="#091C36"
            letterSpacing="0.4"
          >
            {data.displayTrackName}
          </text>
          <polygon
            points={`${Math.min(1305, trackRightDashStart + 95)},568 ${trackRightDashStart},565.5 ${trackRightDashStart},570.5`}
            fill={`url(#${goldBarId})`}
          />
        </g>

        {/* 15. Elegant Italic Appreciation Sentence */}
        {appreciationLines.length === 1 ? (
          <text
            x="742.5"
            y="642"
            textAnchor="middle"
            fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
            fontStyle="italic"
            fontWeight="500"
            fontSize="24"
            fill="#142C4B"
          >
            {appreciationLines[0]}
          </text>
        ) : (
          <g>
            <text
              x="742.5"
              y="632"
              textAnchor="middle"
              fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
              fontStyle="italic"
              fontWeight="500"
              fontSize="21.5"
              fill="#142C4B"
            >
              {appreciationLines[0]}
            </text>
            <text
              x="742.5"
              y="658"
              textAnchor="middle"
              fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
              fontStyle="italic"
              fontWeight="500"
              fontSize="21.5"
              fill="#142C4B"
            >
              {appreciationLines[1]}
            </text>
          </g>
        )}

        {/* 16. Gold Outlined Horizontal Training Hours & Skills Covered Pill */}
        {showSkillsPill && (
          <g>
            <rect
              x={pillX}
              y={pillY}
              width={pillW}
              height={pillH}
              rx={pillH / 2}
              ry={pillH / 2}
              fill="#FFFDF8"
              stroke="#D39C2F"
              strokeWidth="2.2"
            />
            {positionedSegments.map((seg, idx) => {
              const showLeftDivider = idx > 0;
              return (
                <g key={idx}>
                  {showLeftDivider && (
                    <line
                      x1={seg.startX}
                      y1={pillY + 18}
                      x2={seg.startX}
                      y2={pillY + pillH - 18}
                      stroke="#DFBA6A"
                      strokeWidth="1.8"
                    />
                  )}

                  {seg.kind === "hours" && (
                    <g transform={`translate(${seg.centerX - 102}, ${pillY + 21})`}>
                      {/* Gold clock icon */}
                      <circle cx="24" cy="25" r="22" fill="none" stroke="#C98E23" strokeWidth="3.2" />
                      <polyline
                        points="24 13 24 25 32 30"
                        fill="none"
                        stroke="#C98E23"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <text
                        x="60"
                        y="17"
                        fontFamily="'Outfit', 'Inter', sans-serif"
                        fontWeight="700"
                        fontSize="19"
                        fill="#0A1E3A"
                      >
                        Training Hours
                      </text>
                      <text
                        x="60"
                        y="47"
                        fontFamily="'Playfair Display', Georgia, serif"
                        fontWeight="800"
                        fontSize="30"
                        fill="#B87A19"
                      >
                        {data.trainingHours} Hours
                      </text>
                    </g>
                  )}

                  {seg.kind === "skillsHeader" && (
                    <g transform={`translate(${seg.centerX - 96}, ${pillY + 24})`}>
                      <SkillVectorIcon icon="layers" x={0} y={4} size={38} />
                      <text
                        x="50"
                        y="30"
                        fontFamily="'Outfit', 'Inter', sans-serif"
                        fontWeight="700"
                        fontSize="23"
                        fill="#0A1E3A"
                      >
                        Skills Covered
                      </text>
                    </g>
                  )}

                  {seg.kind === "skill" && (
                    <g>
                      {(() => {
                        const fontSize =
                          skills.length >= 4
                            ? 19
                            : seg.label.length > 14
                            ? 20
                            : 24;
                        const iconSize = skills.length >= 4 ? 32 : 38;
                        const estLabelW = seg.label.length * (fontSize * 0.56);
                        const groupW = iconSize + 12 + estLabelW;
                        const gx = seg.centerX - groupW / 2;
                        return (
                          <g transform={`translate(${gx}, ${pillY + (pillH - iconSize) / 2})`}>
                            <SkillVectorIcon icon={seg.icon} x={0} y={0} size={iconSize} />
                            <text
                              x={iconSize + 12}
                              y={iconSize / 2 + fontSize * 0.34}
                              fontFamily="'Outfit', 'Inter', sans-serif"
                              fontWeight="700"
                              fontSize={fontSize}
                              fill="#0A1E3A"
                            >
                              {seg.label}
                            </text>
                          </g>
                        );
                      })()}
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* 17. Dynamic Signature Section (1 to 5 Signatories Evenly Distributed) */}
        {sigCount > 0 && (
          <g>
            {sigs.map((sig, idx) => {
              const colX = sigAreaX + idx * sigColW;
              const centerX = colX + sigColW / 2;
              const lineHalfW = Math.min(110, sigColW * 0.41);
              const showVerticalDivider = idx > 0;
              const nameText = sig.name || "";
              const roleText = sig.role || "";
              const adjustedNameSize =
                nameText.length > 24 ? Math.max(15.5, sigNameSize - 3) : sigNameSize;
              const adjustedRoleSize =
                roleText.length > 26 ? Math.max(14, sigRoleSize - 2.5) : sigRoleSize;

              return (
                <g key={sig.id || idx}>
                  {showVerticalDivider && (
                    <line
                      x1={colX}
                      y1="824"
                      x2={colX}
                      y2="936"
                      stroke="#DFBA6A"
                      strokeWidth="1.6"
                    />
                  )}

                  {/* Authorized Transparent Signature Image (ONLY if uploaded by Main Admin) */}
                  {sig.signatureDataUrl ? (
                    <image
                      href={sig.signatureDataUrl}
                      x={centerX - lineHalfW + 8}
                      y="796"
                      width={(lineHalfW - 8) * 2}
                      height="64"
                      preserveAspectRatio="xMidYMax meet"
                    />
                  ) : null}

                  {/* Thin Gold Horizontal Signature Line */}
                  <line
                    x1={centerX - lineHalfW}
                    y1="868"
                    x2={centerX + lineHalfW}
                    y2="868"
                    stroke="#C79028"
                    strokeWidth="1.8"
                  />

                  {/* Signatory Full Name (Bold Navy) */}
                  <text
                    x={centerX}
                    y="898"
                    textAnchor="middle"
                    fontFamily="'Outfit', 'Inter', sans-serif"
                    fontWeight="700"
                    fontSize={adjustedNameSize}
                    fill="#091D38"
                  >
                    {nameText}
                  </text>

                  {/* Signatory Position (Italic Navy) */}
                  <text
                    x={centerX}
                    y="926"
                    textAnchor="middle"
                    fontFamily="'Playfair Display', Georgia, serif"
                    fontStyle="italic"
                    fontWeight="500"
                    fontSize={adjustedRoleSize}
                    fill="#223B59"
                  >
                    {roleText}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* 18. Discreet Verification ID, Date & Optional Scannable QR Code (Bottom-Left) */}
        <g transform="translate(44, 964)">
          {data.showQr && qrDataUrl && (
            <g>
              <rect
                x="0"
                y="0"
                width="52"
                height="52"
                rx="6"
                fill="#FFFFFF"
                stroke="#D8B362"
                strokeWidth="1.2"
              />
              <image
                href={qrDataUrl}
                x="3"
                y="3"
                width="46"
                height="46"
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          )}
          <text
            x={data.showQr && qrDataUrl ? 62 : 0}
            y="22"
            fontFamily="'JetBrains Mono', monospace"
            fontWeight="600"
            fontSize="12.5"
            fill="#566A82"
          >
            Certificate ID: {data.certificateNo}
          </text>
          <text
            x={data.showQr && qrDataUrl ? 62 : 0}
            y="42"
            fontFamily="'Outfit', 'Inter', sans-serif"
            fontWeight="500"
            fontSize="12"
            fill="#75889E"
          >
            Issued {data.issueDate} · Verify at EELU Aswan Student Branch Portal
          </text>
        </g>
      </g>
    </svg>
  );
}
