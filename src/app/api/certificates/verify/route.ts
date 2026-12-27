import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { CertificateMetadata } from "@/lib/certificateConfig";

export const dynamic = "force-dynamic";

/**
 * Public certificate authenticity verification endpoint.
 * Returns ONLY safe verification fields — never student email, phone, or signature assets.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = (searchParams.get("code") || "").trim();

    if (!code || code.length < 6 || code.length > 64) {
      return NextResponse.json(
        { valid: false, error: "Please provide a valid Certificate ID." },
        { status: 400 }
      );
    }

    const cert = await prisma.certificate.findUnique({
      where: { certificateNo: code },
      select: {
        id: true,
        studentName: true,
        trackName: true,
        certificateNo: true,
        issueDate: true,
        grade: true,
        createdAt: true,
      },
    });

    if (!cert) {
      return NextResponse.json(
        { valid: false, error: "No official certificate matches this ID." },
        { status: 404 }
      );
    }

    const metaRow = await prisma.systemSetting.findUnique({
      where: { key: `cert_meta:${cert.id}` },
    });

    let meta: CertificateMetadata | null = null;
    if (metaRow?.value) {
      try {
        meta = JSON.parse(metaRow.value) as CertificateMetadata;
      } catch {
        meta = null;
      }
    }

    return NextResponse.json({
      valid: true,
      certificate: {
        certificateNo: cert.certificateNo,
        studentName: cert.studentName,
        trackName: meta?.displayTrackName || cert.trackName,
        certificateType: meta?.certificateType || "COMPLETION",
        ribbonText: meta?.ribbonText || "OF COMPLETION",
        academicYear: meta?.academicYear || null,
        issueDate: cert.issueDate,
        grade: cert.grade,
        trainingHours: meta?.trainingHours || null,
        skills: (meta?.skills || []).map((s) => s.label),
      },
    });
  } catch (err) {
    console.error("GET /api/certificates/verify error:", err);
    return NextResponse.json(
      { valid: false, error: "Verification service unavailable." },
      { status: 500 }
    );
  }
}
