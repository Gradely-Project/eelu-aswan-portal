import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/permissions";

export const dynamic = "force-dynamic";

const SIG_ASSET_PREFIX = "cert_sig_asset:";
const TRACK_PRESETS_KEY = "cert_track_presets";
const MAX_SIGNATURE_DATA_URL_LEN = 550_000; // ~400KB base64 PNG/WebP

const DEFAULT_CONFIG = {
  showOfficialSeal: true,
  sealText: "Verified Branch Seal",
  reportSignatories: [
    {
      id: "rep-1",
      name: "Eng. Abdelrahman Mahmoud",
      role: "Software & Technology Director",
      order: 1,
      enabled: true,
    },
    {
      id: "rep-2",
      name: "Eng. Mostafa Hassan",
      role: "Branch Chairperson",
      order: 2,
      enabled: true,
    },
    {
      id: "rep-3",
      name: "Prof. Dr. Ahmed El-Sayed",
      role: "Academic Branch Supervisor",
      order: 3,
      enabled: true,
    },
  ],
  certificateSignatories: [
    {
      id: "sig-1",
      name: "Mayar Ramadan",
      role: "Branch Chairwoman",
      order: 1,
      enabled: true,
      signatureAssetId: null,
    },
    {
      id: "sig-2",
      name: "Mohamed Mahmoud",
      role: "Vice Supervisor Branch",
      order: 2,
      enabled: true,
      signatureAssetId: null,
    },
    {
      id: "sig-3",
      name: "Eng. Abdelrahman Mahmoud",
      role: "Branch Supervisor",
      order: 3,
      enabled: true,
      signatureAssetId: null,
    },
    {
      id: "sig-4",
      name: "Prof. Mohamed Nagdy",
      role: "Center Manager",
      order: 4,
      enabled: true,
      signatureAssetId: null,
    },
  ],
};

function isValidSignatureImageDataUrl(val: unknown): val is string {
  if (typeof val !== "string") return false;
  if (val.length > MAX_SIGNATURE_DATA_URL_LEN) return false;
  // Strictly allow transparent PNG or WebP (never SVG to prevent XSS)
  return /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(val);
}

export async function GET() {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const [setting, presetsRow] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: "signatories_config" } }),
      prisma.systemSetting.findUnique({ where: { key: TRACK_PRESETS_KEY } }),
    ]);

    let config = DEFAULT_CONFIG;
    if (setting?.value) {
      try {
        config = { ...DEFAULT_CONFIG, ...JSON.parse(setting.value) };
      } catch {
        config = DEFAULT_CONFIG;
      }
    }

    let trackPresets = {};
    if (presetsRow?.value) {
      try {
        trackPresets = JSON.parse(presetsRow.value);
      } catch {
        trackPresets = {};
      }
    }

    // Hydrate authorized signature images from protected SystemSetting storage
    const sigs = Array.isArray(config.certificateSignatories)
      ? config.certificateSignatories
      : DEFAULT_CONFIG.certificateSignatories;

    const assetIds = sigs
      .map((s: { signatureAssetId?: string | null }) => s.signatureAssetId)
      .filter((id: string | null | undefined): id is string => Boolean(id));

    const assetMap = new Map<string, string>();
    if (assetIds.length > 0) {
      const assetRows = await prisma.systemSetting.findMany({
        where: {
          key: { in: assetIds.map((id) => `${SIG_ASSET_PREFIX}${id}`) },
        },
      });
      for (const row of assetRows) {
        assetMap.set(row.key.slice(SIG_ASSET_PREFIX.length), row.value);
      }
    }

    const hydratedSigs = sigs.map(
      (
        s: {
          id?: string;
          name: string;
          role: string;
          order?: number;
          enabled?: boolean;
          signatureAssetId?: string | null;
        },
        idx: number
      ) => ({
        id: s.id || `sig-${idx + 1}`,
        name: s.name,
        role: s.role,
        order: typeof s.order === "number" ? s.order : idx + 1,
        enabled: s.enabled !== false,
        signatureAssetId: s.signatureAssetId || null,
        signatureDataUrl: s.signatureAssetId
          ? assetMap.get(s.signatureAssetId) || null
          : null,
      })
    );

    return NextResponse.json({
      config: {
        ...config,
        certificateSignatories: hydratedSigs,
      },
      trackPresets,
    });
  } catch (error) {
    console.error("GET /api/admin/signatories error:", error);
    return NextResponse.json({ config: DEFAULT_CONFIG, trackPresets: {} });
  }
}

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user)
      return error || NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!["ADMIN", "CHAIR_PERSON"].includes(user.role)) {
      return NextResponse.json(
        {
          error:
            "Only administrators can customize report and certificate signatories.",
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      showOfficialSeal,
      sealText,
      reportSignatories,
      certificateSignatories,
      trackPresets,
    } = body;

    // Optional: save track certificate presets (hours, skills, watermark, appreciation text)
    if (trackPresets && typeof trackPresets === "object") {
      await prisma.systemSetting.upsert({
        where: { key: TRACK_PRESETS_KEY },
        update: { value: JSON.stringify(trackPresets) },
        create: { key: TRACK_PRESETS_KEY, value: JSON.stringify(trackPresets) },
      });
    }

    // Only update signatories config if provided
    if (
      certificateSignatories !== undefined ||
      reportSignatories !== undefined ||
      showOfficialSeal !== undefined
    ) {
      const rawCertSigs = Array.isArray(certificateSignatories)
        ? certificateSignatories.slice(0, 10)
        : DEFAULT_CONFIG.certificateSignatories;

      const sanitizedCertSigs = [];
      for (let i = 0; i < rawCertSigs.length; i++) {
        const s = rawCertSigs[i];
        const sigId = String(s.id || `sig_${Date.now()}_${i}`)
          .replace(/[^a-zA-Z0-9_-]/g, "")
          .slice(0, 48);

        let signatureAssetId: string | null = s.signatureAssetId
          ? String(s.signatureAssetId)
              .replace(/[^a-zA-Z0-9_-]/g, "")
              .slice(0, 48)
          : null;

        // If Main Admin uploaded a new transparent PNG/WebP signature image, store it securely
        if (s.signatureDataUrl === null) {
          signatureAssetId = null;
        } else if (isValidSignatureImageDataUrl(s.signatureDataUrl)) {
          const assetKeyId = signatureAssetId || `${sigId}_${Date.now()}`;
          await prisma.systemSetting.upsert({
            where: { key: `${SIG_ASSET_PREFIX}${assetKeyId}` },
            update: { value: s.signatureDataUrl },
            create: {
              key: `${SIG_ASSET_PREFIX}${assetKeyId}`,
              value: s.signatureDataUrl,
            },
          });
          signatureAssetId = assetKeyId;
        }

        sanitizedCertSigs.push({
          id: sigId,
          name: String(s.name || "").trim().slice(0, 80),
          role: String(s.role || "").trim().slice(0, 80),
          order: typeof s.order === "number" ? s.order : i + 1,
          enabled: s.enabled !== false,
          signatureAssetId,
        });
      }

      const existingRow = await prisma.systemSetting.findUnique({
        where: { key: "signatories_config" },
      });
      let existingParsed = DEFAULT_CONFIG;
      if (existingRow?.value) {
        try {
          existingParsed = { ...DEFAULT_CONFIG, ...JSON.parse(existingRow.value) };
        } catch {
          existingParsed = DEFAULT_CONFIG;
        }
      }

      const newConfig = {
        showOfficialSeal:
          typeof showOfficialSeal === "boolean"
            ? showOfficialSeal
            : existingParsed.showOfficialSeal,
        sealText:
          sealText !== undefined
            ? String(sealText || "Verified Branch Seal").trim().slice(0, 100)
            : existingParsed.sealText,
        reportSignatories: Array.isArray(reportSignatories)
          ? reportSignatories.slice(0, 10)
          : existingParsed.reportSignatories,
        certificateSignatories:
          certificateSignatories !== undefined
            ? sanitizedCertSigs
            : existingParsed.certificateSignatories,
      };

      await prisma.systemSetting.upsert({
        where: { key: "signatories_config" },
        update: { value: JSON.stringify(newConfig) },
        create: {
          key: "signatories_config",
          value: JSON.stringify(newConfig),
        },
      });
    }

    // Re-read hydrated response via GET logic
    const refreshed = await GET();
    const payload = await refreshed.json();

    return NextResponse.json({
      success: true,
      config: payload.config,
      trackPresets: payload.trackPresets,
      message: "Certificate signatories and configuration saved successfully.",
    });
  } catch (error) {
    console.error("POST /api/admin/signatories error:", error);
    return NextResponse.json(
      { error: "Failed to save signatories configuration." },
      { status: 500 }
    );
  }
}
