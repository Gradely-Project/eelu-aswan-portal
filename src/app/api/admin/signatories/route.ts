import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/permissions";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

const DEFAULT_CONFIG = {
  showOfficialSeal: true,
  sealText: "Verified Branch Seal",
  reportSignatories: [
    { name: "Eng. Abdelrahman Mahmoud", role: "Software & Technology Director", order: 1, enabled: true },
    { name: "Eng. Mostafa Hassan", role: "Branch Chairperson", order: 2, enabled: true },
    { name: "Prof. Dr. Ahmed El-Sayed", role: "Academic Branch Supervisor", order: 3, enabled: true },
  ],
  certificateSignatories: [
    { name: "Mayar Ramadan", role: "Branch Chairwoman", order: 1, enabled: true },
    { name: "Mohamed Mahmoud", role: "Vice Supervisor Branch", order: 2, enabled: true },
    { name: "Eng. Abdelrahman Mahmoud", role: "Supervisor Branch", order: 3, enabled: true },
    { name: "Prof. Mohamed Nagdy", role: "Center Manager", order: 4, enabled: true },
  ],
};

export async function GET() {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const setting = await prisma.systemSetting.findUnique({
      where: { key: "signatories_config" },
    });

    if (!setting || !setting.value) {
      return NextResponse.json({ config: DEFAULT_CONFIG });
    }

    try {
      const parsed = JSON.parse(setting.value);
      return NextResponse.json({ config: { ...DEFAULT_CONFIG, ...parsed } });
    } catch {
      return NextResponse.json({ config: DEFAULT_CONFIG });
    }
  } catch (error) {
    console.error("GET /api/admin/signatories error:", error);
    return NextResponse.json({ config: DEFAULT_CONFIG });
  }
}

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error || NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (!["ADMIN", "CHAIR_PERSON"].includes(user.role)) {
      return NextResponse.json({ error: "Only administrators can customize report and certificate signatories." }, { status: 403 });
    }

    const body = await req.json();
    const { showOfficialSeal, sealText, reportSignatories, certificateSignatories } = body;

    const newConfig = {
      showOfficialSeal: typeof showOfficialSeal === "boolean" ? showOfficialSeal : true,
      sealText: String(sealText || "Verified Branch Seal").trim().substring(0, 100),
      reportSignatories: Array.isArray(reportSignatories) ? reportSignatories.slice(0, 10) : DEFAULT_CONFIG.reportSignatories,
      certificateSignatories: Array.isArray(certificateSignatories) ? certificateSignatories.slice(0, 10) : DEFAULT_CONFIG.certificateSignatories,
    };

    const setting = await prisma.systemSetting.upsert({
      where: { key: "signatories_config" },
      update: { value: JSON.stringify(newConfig) },
      create: { key: "signatories_config", value: JSON.stringify(newConfig) },
    });

    await logAudit({
      actorId: user.id,
      actorRole: user.role,
      action: "SIGNATORIES_UPDATED",
      resourceType: "SETTINGS",
      resourceId: "signatories_config",
    });

    return NextResponse.json({
      success: true,
      config: JSON.parse(setting.value),
      message: "Signatories and credentials updated successfully.",
    });
  } catch (error) {
    console.error("POST /api/admin/signatories error:", error);
    return NextResponse.json({ error: "Failed to save signatories configuration." }, { status: 500 });
  }
}
