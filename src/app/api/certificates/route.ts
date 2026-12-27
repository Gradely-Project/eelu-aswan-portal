import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/securityLog";
import type {
  CertificateMetadata,
  CertificateSignatory,
  TrackCertificatePreset,
} from "@/lib/certificateConfig";

export const dynamic = "force-dynamic";

const CERT_META_PREFIX = "cert_meta:";
const SIG_ASSET_PREFIX = "cert_sig_asset:";
const TRACK_PRESETS_KEY = "cert_track_presets";

async function loadSignatureAssetsMap(assetIds: string[]): Promise<Map<string, string>> {
  const uniqueIds = Array.from(new Set(assetIds.filter(Boolean)));
  const map = new Map<string, string>();
  if (uniqueIds.length === 0) return map;

  const rows = await prisma.systemSetting.findMany({
    where: {
      key: { in: uniqueIds.map((id) => `${SIG_ASSET_PREFIX}${id}`) },
    },
  });

  for (const row of rows) {
    const id = row.key.slice(SIG_ASSET_PREFIX.length);
    if (row.value && row.value.startsWith("data:image/")) {
      map.set(id, row.value);
    }
  }
  return map;
}

export async function GET(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    let certificates: Array<{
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
      createdAt: Date;
    }> = [];
    let students: Array<{
      id: string;
      name: string;
      email: string;
      role: string;
      trackTeamRole: string | null;
      assignedTrackId: string | null;
      enrollments: Array<{ track: { id: string; name: string } }>;
    }> | undefined;
    let isReadOnly = false;

    if (user.role === "STUDENT") {
      // Student: strictly their own issued certificates only
      certificates = await prisma.certificate.findMany({
        where: { studentId: user.id },
        orderBy: { createdAt: "desc" },
      });
    } else if (user.role === "INSTRUCTOR") {
      // Instructor/Head: Read-only access strictly to certificates issued in their assigned track (AC-15)
      isReadOnly = true;
      if (!user.assignedTrackId) {
        return NextResponse.json({
          certificates: [],
          isReadOnly,
          trackPresets: {},
        });
      }
      certificates = await prisma.certificate.findMany({
        where: { trackId: user.assignedTrackId },
        orderBy: { createdAt: "desc" },
      });
    } else {
      const isExec = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(user.role);
      if (!isExec) {
        return NextResponse.json(
          { error: "Access restricted to Executive Leadership." },
          { status: 403 }
        );
      }

      const { searchParams } = new URL(req.url);
      const trackId = searchParams.get("trackId");
      const whereClause: { trackId?: string } = {};
      if (trackId && trackId !== "ALL") {
        whereClause.trackId = trackId;
      }

      certificates = await prisma.certificate.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
      });

      students = await prisma.user.findMany({
        where: {
          role: { in: ["STUDENT", "INSTRUCTOR"] },
          status: "APPROVED",
          ...(trackId && trackId !== "ALL"
            ? {
                OR: [
                  { enrollments: { some: { trackId } } },
                  { assignedTrackId: trackId },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          trackTeamRole: true,
          assignedTrackId: true,
          enrollments: {
            include: { track: { select: { id: true, name: true } } },
          },
        },
        orderBy: { name: "asc" },
      });
    }

    // Load immutable per-certificate metadata snapshots & track presets in one batch
    const metaKeys = certificates.map((c) => `${CERT_META_PREFIX}${c.id}`);
    const settingsRows =
      metaKeys.length > 0
        ? await prisma.systemSetting.findMany({
            where: { key: { in: [...metaKeys, TRACK_PRESETS_KEY] } },
          })
        : await prisma.systemSetting.findMany({
            where: { key: TRACK_PRESETS_KEY },
          });

    const metaMap = new Map<string, CertificateMetadata>();
    let trackPresets: Record<string, TrackCertificatePreset> = {};
    const neededSigAssetIds: string[] = [];

    for (const row of settingsRows) {
      if (row.key === TRACK_PRESETS_KEY) {
        try {
          trackPresets = JSON.parse(row.value);
        } catch {
          trackPresets = {};
        }
      } else if (row.key.startsWith(CERT_META_PREFIX)) {
        const certId = row.key.slice(CERT_META_PREFIX.length);
        try {
          const parsed = JSON.parse(row.value) as CertificateMetadata;
          metaMap.set(certId, parsed);
          (parsed.signatories || []).forEach((s) => {
            if (s.signatureAssetId) neededSigAssetIds.push(s.signatureAssetId);
          });
        } catch {
          // Ignore malformed metadata
        }
      }
    }

    // Resolve signature image data URLs only for authorized certificates in this response
    const sigAssetMap = await loadSignatureAssetsMap(neededSigAssetIds);

    const enrichedCertificates = certificates.map((cert) => {
      const meta = metaMap.get(cert.id) || null;
      if (meta && Array.isArray(meta.signatories)) {
        const hydratedSigs: CertificateSignatory[] = meta.signatories.map((s) => ({
          ...s,
          signatureDataUrl:
            s.signatureDataUrl ||
            (s.signatureAssetId ? sigAssetMap.get(s.signatureAssetId) || null : null),
        }));
        return {
          ...cert,
          metadata: {
            ...meta,
            signatories: hydratedSigs,
          },
        };
      }
      return { ...cert, metadata: meta };
    });

    if (user.role === "STUDENT") {
      return NextResponse.json({ certificates: enrichedCertificates, trackPresets });
    }
    if (user.role === "INSTRUCTOR") {
      return NextResponse.json({
        certificates: enrichedCertificates,
        isReadOnly,
        trackPresets,
      });
    }

    return NextResponse.json({
      certificates: enrichedCertificates,
      students,
      trackPresets,
    });
  } catch (error) {
    console.error("GET /api/certificates error:", error);
    return NextResponse.json(
      { error: "Failed to load certificates." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const isExec = ["ADMIN", "CHAIR_PERSON"].includes(user.role);
    if (!isExec) {
      return NextResponse.json(
        { error: "Only the Main Administrator and Chairperson can issue certificates." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      studentId,
      studentIds,
      trackId,
      grade,
      issueDate,
      supervisorName,
      chairName,
      metadata,
    } = body as {
      studentId?: string;
      studentIds?: string[];
      trackId?: string;
      grade?: string;
      issueDate?: string;
      supervisorName?: string;
      chairName?: string;
      metadata?: Partial<CertificateMetadata>;
    };

    const targetIds: string[] = Array.isArray(studentIds) && studentIds.length > 0
      ? Array.from(new Set(studentIds.filter((id) => typeof id === "string" && id.trim())))
      : studentId
      ? [studentId]
      : [];

    if (targetIds.length === 0 || !trackId) {
      return NextResponse.json(
        { error: "Please select at least one recipient and a track." },
        { status: 400 }
      );
    }

    if (targetIds.length > 100) {
      return NextResponse.json(
        { error: "Batch issuance is limited to 100 certificates per request." },
        { status: 400 }
      );
    }

    const [recipients, track] = await Promise.all([
      prisma.user.findMany({ where: { id: { in: targetIds } } }),
      prisma.track.findUnique({ where: { id: trackId } }),
    ]);

    if (!track || recipients.length === 0) {
      return NextResponse.json(
        { error: "Selected recipient(s) or Track not found." },
        { status: 404 }
      );
    }

    const resolvedIssueDate = issueDate || new Date().toISOString().split("T")[0];
    const trackCode =
      track.name.replace(/[^A-Za-z]/g, "").substring(0, 3).toUpperCase() || "ENG";
    const yearNum = new Date(resolvedIssueDate).getFullYear() || new Date().getFullYear();

    // Sanitize & freeze signatories snapshot (strip raw base64 from cert_meta; keep signatureAssetId reference)
    const cleanSignatories: CertificateSignatory[] = Array.isArray(metadata?.signatories)
      ? metadata!.signatories
          .filter((s) => s && s.enabled !== false && String(s.name || "").trim().length > 0)
          .slice(0, 5)
          .map((s, i) => ({
            id: String(s.id || `sig_${i + 1}`),
            name: String(s.name || "").trim().slice(0, 80),
            role: String(s.role || "").trim().slice(0, 80),
            order: typeof s.order === "number" ? s.order : i + 1,
            enabled: true,
            signatureAssetId: s.signatureAssetId ? String(s.signatureAssetId) : null,
          }))
      : [];

    const frozenMeta: CertificateMetadata | null = metadata
      ? {
          version: 2,
          certificateType: metadata.certificateType || "COMPLETION",
          ribbonText: String(metadata.ribbonText || "OF COMPLETION").trim().slice(0, 40),
          academicYear: String(metadata.academicYear || `${yearNum} – ${yearNum + 1}`)
            .trim()
            .slice(0, 24),
          introText: String(
            metadata.introText || "This certificate is proudly presented to"
          )
            .trim()
            .slice(0, 120),
          completionPrefix: String(
            metadata.completionPrefix || "For successfully completing the"
          )
            .trim()
            .slice(0, 120),
          displayTrackName: String(
            metadata.displayTrackName ||
              (/track$/i.test(track.name) ? track.name : `${track.name} Track`)
          )
            .trim()
            .slice(0, 80),
          appreciationText: String(metadata.appreciationText || "")
            .trim()
            .slice(0, 220),
          trainingHours:
            typeof metadata.trainingHours === "number" && metadata.trainingHours > 0
              ? Math.min(2000, Math.round(metadata.trainingHours))
              : null,
          skills: Array.isArray(metadata.skills)
            ? metadata.skills
                .filter((sk) => sk && String(sk.label || "").trim().length > 0)
                .slice(0, 5)
                .map((sk) => ({
                  label: String(sk.label).trim().slice(0, 40),
                  icon: sk.icon || "code",
                }))
            : [],
          watermarkKey: metadata.watermarkKey || "academic",
          showQr: metadata.showQr !== false,
          signatories: cleanSignatories,
        }
      : null;

    const createdCertificates = [];

    for (let idx = 0; idx < recipients.length; idx++) {
      const student = recipients[idx];
      const suffix = `${Date.now().toString().slice(-4)}${Math.floor(
        10 + Math.random() * 90
      )}${idx > 0 ? idx : ""}`;
      const certNo = `EELU-ASW-${trackCode}-${yearNum}-${suffix}`;

      const cert = await prisma.certificate.create({
        data: {
          studentId: student.id,
          studentName: student.name,
          studentEmail: student.email,
          trackId: track.id,
          trackName: track.name,
          certificateNo: certNo,
          grade: grade || "Track Completion",
          issueDate: resolvedIssueDate,
          supervisorName:
            supervisorName ||
            cleanSignatories[0]?.name ||
            "Eng. Abdelrahman Mahmoud",
          chairName:
            chairName ||
            cleanSignatories[cleanSignatories.length - 1]?.name ||
            "EELU Aswan Branch Board",
        },
      });

      if (frozenMeta) {
        await prisma.systemSetting.upsert({
          where: { key: `${CERT_META_PREFIX}${cert.id}` },
          update: { value: JSON.stringify(frozenMeta) },
          create: {
            key: `${CERT_META_PREFIX}${cert.id}`,
            value: JSON.stringify(frozenMeta),
          },
        });
      }

      createdCertificates.push({ ...cert, metadata: frozenMeta });
    }

    logSecurityEvent(
      "CERT_ISSUED",
      {
        actorId: user.id,
        trackId: track.id,
        count: createdCertificates.length,
      },
      "SECURITY_INFO"
    );

    return NextResponse.json({
      success: true,
      certificate: createdCertificates[0],
      certificates: createdCertificates,
      count: createdCertificates.length,
      message:
        createdCertificates.length === 1
          ? `Official certificate for ${createdCertificates[0].studentName} generated successfully (#${createdCertificates[0].certificateNo}).`
          : `${createdCertificates.length} official certificates generated successfully for ${track.name}.`,
    });
  } catch (error) {
    console.error("POST /api/certificates error:", error);
    return NextResponse.json(
      { error: "Failed to issue certificate." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    const isExec = ["ADMIN", "CHAIR_PERSON"].includes(user.role);
    if (!isExec) {
      return NextResponse.json({ error: "Access restricted." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Certificate ID is required." },
        { status: 400 }
      );
    }

    await prisma.certificate.delete({ where: { id } });
    await prisma.systemSetting
      .delete({ where: { key: `${CERT_META_PREFIX}${id}` } })
      .catch(() => null);

    logSecurityEvent(
      "CERT_REVOKED",
      {
        actorId: user.id,
        certificateId: id,
      },
      "SECURITY_WARN"
    );

    return NextResponse.json({
      success: true,
      message: "Certificate revoked successfully.",
    });
  } catch (err) {
    console.error("DELETE /api/certificates error:", err);
    return NextResponse.json(
      { error: "Failed to delete certificate." },
      { status: 500 }
    );
  }
}
