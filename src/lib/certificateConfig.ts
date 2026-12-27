export type CertificateType =
  | "COMPLETION"
  | "APPRECIATION"
  | "EXCELLENCE"
  | "LEADERSHIP";

export type WatermarkKey =
  | "data-analysis"
  | "ai"
  | "cyber-security"
  | "web-dev"
  | "programming"
  | "digital-marketing"
  | "academic";

export type SkillIconKey =
  | "database"
  | "python"
  | "code"
  | "globe"
  | "brain"
  | "shield"
  | "lock"
  | "terminal"
  | "chart"
  | "megaphone"
  | "cpu"
  | "layers"
  | "award"
  | "sparkles"
  | "git";

export interface CertificateSkill {
  label: string;
  icon: SkillIconKey;
}

export interface CertificateSignatory {
  id: string;
  name: string;
  role: string;
  order: number;
  enabled: boolean;
  signatureAssetId?: string | null;
  /** Resolved at runtime for authorized viewers; never hardcoded or traced. */
  signatureDataUrl?: string | null;
}

export interface TrackCertificatePreset {
  trackId?: string;
  trackName?: string;
  trainingHours: number;
  skills: CertificateSkill[];
  watermarkKey: WatermarkKey;
  appreciationText: string;
}

export interface CertificateMetadata {
  version: 2;
  certificateType: CertificateType;
  ribbonText: string;
  academicYear: string;
  introText: string;
  completionPrefix: string;
  displayTrackName: string;
  appreciationText: string;
  trainingHours: number | null;
  skills: CertificateSkill[];
  watermarkKey: WatermarkKey;
  showQr: boolean;
  signatories: CertificateSignatory[];
}

export interface CertificateRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string | null;
  trackId: string;
  trackName: string;
  certificateNo: string;
  issueDate: string;
  grade: string;
  supervisorName: string;
  chairName: string;
  createdAt?: string;
  metadata?: CertificateMetadata | null;
}

export interface ResolvedCertificateData {
  certificateNo: string;
  issueDate: string;
  studentName: string;
  academicYear: string;
  certificateType: CertificateType;
  ribbonText: string;
  introText: string;
  completionPrefix: string;
  displayTrackName: string;
  appreciationText: string;
  trainingHours: number | null;
  skills: CertificateSkill[];
  watermarkKey: WatermarkKey;
  showQr: boolean;
  signatories: CertificateSignatory[];
}

export const CERTIFICATE_TYPE_PRESETS: Record<
  CertificateType,
  {
    label: string;
    ribbonText: string;
    introText: string;
    completionPrefix: string;
    defaultGrade: string;
    defaultAppreciation: (trackLabel: string) => string;
  }
> = {
  COMPLETION: {
    label: "Certificate of Completion",
    ribbonText: "OF COMPLETION",
    introText: "This certificate is proudly presented to",
    completionPrefix: "For successfully completing the",
    defaultGrade: "Track Completion",
    defaultAppreciation: (trackLabel) =>
      `In recognition of your dedication, commitment, and passion for ${trackLabel}.`,
  },
  APPRECIATION: {
    label: "Certificate of Appreciation",
    ribbonText: "OF APPRECIATION",
    introText: "This certificate is proudly presented to",
    completionPrefix: "In sincere appreciation of your contributions to the",
    defaultGrade: "Appreciation Award",
    defaultAppreciation: (trackLabel) =>
      `In recognition of your valued effort, dedication, and inspiring impact in ${trackLabel}.`,
  },
  EXCELLENCE: {
    label: "Certificate of Excellence",
    ribbonText: "OF EXCELLENCE",
    introText: "This certificate is proudly presented to",
    completionPrefix: "For outstanding academic achievement in the",
    defaultGrade: "With Honors",
    defaultAppreciation: (trackLabel) =>
      `In recognition of your exceptional performance, distinction, and mastery in ${trackLabel}.`,
  },
  LEADERSHIP: {
    label: "Certificate of Leadership",
    ribbonText: "OF LEADERSHIP",
    introText: "This certificate is proudly presented to",
    completionPrefix: "For distinguished leadership and mentorship in the",
    defaultGrade: "Leadership Award",
    defaultAppreciation: (trackLabel) =>
      `In recognition of your visionary leadership, mentorship, and dedicated service in ${trackLabel}.`,
  },
};

export const WATERMARK_OPTIONS: Array<{ key: WatermarkKey; label: string }> = [
  { key: "data-analysis", label: "Data Analysis (Database, SQL & Python)" },
  { key: "ai", label: "Artificial Intelligence (Neural Brain & ML)" },
  { key: "cyber-security", label: "Cyber Security (Shield, Lock & Security)" },
  { key: "web-dev", label: "Web Development (Browser, HTML/CSS/JS)" },
  { key: "programming", label: "Programming (Terminal, Code & Algorithms)" },
  { key: "digital-marketing", label: "Digital Marketing (Growth & Analytics)" },
  { key: "academic", label: "General Academic (Branch Emblem)" },
];

export const SKILL_ICON_OPTIONS: Array<{ key: SkillIconKey; label: string }> = [
  { key: "database", label: "Database / SQL" },
  { key: "python", label: "Python" },
  { key: "code", label: "Code / HTML / CSS" },
  { key: "globe", label: "Web / Browser" },
  { key: "brain", label: "AI / ML Brain" },
  { key: "shield", label: "Security Shield" },
  { key: "lock", label: "Encryption / Lock" },
  { key: "terminal", label: "Terminal / CLI" },
  { key: "chart", label: "Analytics / Chart" },
  { key: "megaphone", label: "Marketing / Campaign" },
  { key: "cpu", label: "Systems / Hardware" },
  { key: "layers", label: "Architecture / Stack" },
  { key: "git", label: "Git / Collaboration" },
  { key: "sparkles", label: "Innovation / GenAI" },
  { key: "award", label: "Excellence / Badge" },
];

export function getDefaultAcademicYear(dateStr?: string): string {
  const d = dateStr ? new Date(dateStr) : new Date();
  const year = Number.isNaN(d.getTime()) ? new Date().getFullYear() : d.getFullYear();
  const month = Number.isNaN(d.getTime()) ? new Date().getMonth() : d.getMonth();
  // Academic year typically starts in September (month index 8)
  const startYear = month >= 8 ? year : year - 1;
  return `${startYear} – ${startYear + 1}`;
}

export function inferTrackPreset(trackName: string): TrackCertificatePreset {
  const n = (trackName || "").toLowerCase();

  if (n.includes("data") || n.includes("analy")) {
    return {
      trainingHours: 40,
      skills: [
        { label: "SQL", icon: "database" },
        { label: "Python", icon: "python" },
      ],
      watermarkKey: "data-analysis",
      appreciationText:
        "In recognition of your dedication, commitment, and passion for data analytics.",
    };
  }

  if (n.includes("ai") || n.includes("artificial") || n.includes("machine")) {
    return {
      trainingHours: 45,
      skills: [
        { label: "Python", icon: "python" },
        { label: "Machine Learning", icon: "brain" },
      ],
      watermarkKey: "ai",
      appreciationText:
        "In recognition of your dedication, innovation, and passion for artificial intelligence.",
    };
  }

  if (n.includes("cyber") || n.includes("secur")) {
    return {
      trainingHours: 40,
      skills: [
        { label: "Network Security", icon: "shield" },
        { label: "Penetration Testing", icon: "lock" },
      ],
      watermarkKey: "cyber-security",
      appreciationText:
        "In recognition of your dedication, vigilance, and passion for cyber security.",
    };
  }

  if (n.includes("web") || n.includes("front") || n.includes("full")) {
    return {
      trainingHours: 45,
      skills: [
        { label: "HTML & CSS", icon: "code" },
        { label: "JavaScript", icon: "globe" },
      ],
      watermarkKey: "web-dev",
      appreciationText:
        "In recognition of your dedication, creativity, and passion for web development.",
    };
  }

  if (n.includes("program") || n.includes("software") || n.includes("problem")) {
    return {
      trainingHours: 40,
      skills: [
        { label: "Algorithms", icon: "terminal" },
        { label: "Problem Solving", icon: "code" },
      ],
      watermarkKey: "programming",
      appreciationText:
        "In recognition of your dedication, analytical thinking, and passion for programming.",
    };
  }

  if (n.includes("market") || n.includes("brand") || n.includes("business")) {
    return {
      trainingHours: 35,
      skills: [
        { label: "Campaign Strategy", icon: "megaphone" },
        { label: "Analytics", icon: "chart" },
      ],
      watermarkKey: "digital-marketing",
      appreciationText:
        "In recognition of your dedication, creativity, and passion for digital marketing.",
    };
  }

  const cleanDomain = (trackName || "technology").replace(/\s+track$/i, "").trim().toLowerCase();
  return {
    trainingHours: 40,
    skills: [
      { label: "Core Foundations", icon: "layers" },
      { label: "Applied Projects", icon: "code" },
    ],
    watermarkKey: "academic",
    appreciationText: `In recognition of your dedication, commitment, and passion for ${cleanDomain}.`,
  };
}

export function formatTrackDisplayName(trackName: string): string {
  const clean = (trackName || "").trim();
  if (!clean) return "Training Track";
  return /track$/i.test(clean) ? clean : `${clean} Track`;
}

export function inferCertificateTypeFromGrade(grade?: string): CertificateType {
  const g = (grade || "").toLowerCase();
  if (g.includes("lead")) return "LEADERSHIP";
  if (g.includes("apprec")) return "APPRECIATION";
  if (g.includes("honor") || g.includes("excel")) return "EXCELLENCE";
  return "COMPLETION";
}

export function resolveCertificateRenderData(
  cert: CertificateRecord,
  fallbackSignatories: CertificateSignatory[] = [],
  trackPresets?: Record<string, TrackCertificatePreset>
): ResolvedCertificateData {
  const meta = cert.metadata;
  const preset =
    (trackPresets && (trackPresets[cert.trackId] || trackPresets[cert.trackName])) ||
    inferTrackPreset(cert.trackName);

  if (meta && meta.version === 2) {
    const activeSigs = (meta.signatories || [])
      .filter((s) => s.enabled !== false && (s.name || "").trim().length > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .slice(0, 5);

    return {
      certificateNo: cert.certificateNo,
      issueDate: cert.issueDate,
      studentName: cert.studentName,
      academicYear: meta.academicYear || getDefaultAcademicYear(cert.issueDate),
      certificateType: meta.certificateType || "COMPLETION",
      ribbonText:
        meta.ribbonText ||
        CERTIFICATE_TYPE_PRESETS[meta.certificateType || "COMPLETION"].ribbonText,
      introText: meta.introText || "This certificate is proudly presented to",
      completionPrefix: meta.completionPrefix || "For successfully completing the",
      displayTrackName: meta.displayTrackName || formatTrackDisplayName(cert.trackName),
      appreciationText: meta.appreciationText || preset.appreciationText,
      trainingHours:
        typeof meta.trainingHours === "number" && meta.trainingHours > 0
          ? meta.trainingHours
          : null,
      skills: Array.isArray(meta.skills) ? meta.skills.slice(0, 5) : [],
      watermarkKey: meta.watermarkKey || preset.watermarkKey,
      showQr: meta.showQr !== false,
      signatories: activeSigs,
    };
  }

  // Legacy certificate issued before v2 metadata: preserve historical supervisor/chair or configured fallback
  const certType = inferCertificateTypeFromGrade(cert.grade);
  const typePreset = CERTIFICATE_TYPE_PRESETS[certType];
  const activeFallback = fallbackSignatories
    .filter((s) => s.enabled !== false && (s.name || "").trim().length > 0)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, 5);

  const legacySignatories: CertificateSignatory[] =
    activeFallback.length > 0
      ? activeFallback
      : [
          {
            id: "legacy-sup",
            name: cert.supervisorName || "Eng. Abdelrahman Mahmoud",
            role: "Branch Supervisor",
            order: 1,
            enabled: true,
          },
          {
            id: "legacy-chair",
            name: cert.chairName || "Branch Board",
            role: "Branch Leadership",
            order: 2,
            enabled: true,
          },
        ];

  return {
    certificateNo: cert.certificateNo,
    issueDate: cert.issueDate,
    studentName: cert.studentName,
    academicYear: getDefaultAcademicYear(cert.issueDate),
    certificateType: certType,
    ribbonText: typePreset.ribbonText,
    introText: typePreset.introText,
    completionPrefix: typePreset.completionPrefix,
    displayTrackName: formatTrackDisplayName(cert.trackName),
    appreciationText: preset.appreciationText,
    trainingHours: preset.trainingHours,
    skills: preset.skills,
    watermarkKey: preset.watermarkKey,
    showQr: true,
    signatories: legacySignatories,
  };
}
