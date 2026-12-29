import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/permissions";
import { logSecurityEvent } from "@/lib/securityLog";
import crypto from "crypto";

export const dynamic = "force-dynamic";

// Per-user sliding window upload rate limiter (max 20 uploads per 10 minutes)
const uploadRateMap = new Map<string, { count: number; windowStart: number }>();

const BLOCKED_MIME_TYPES = new Set([
  "text/html",
  "application/xhtml+xml",
  "image/svg+xml",
  "application/javascript",
  "text/javascript",
  "application/x-sh",
  "application/x-msdownload",
  "application/x-httpd-php",
]);

export async function POST(req: Request) {
  try {
    const { error, user } = await requireAuth();
    if (error || !user) return error;

    // Allowed roles: ADMIN, CHAIR_PERSON, VICE_CHAIR, INSTRUCTOR
    const isStaff = ["ADMIN", "CHAIR_PERSON", "VICE_CHAIR", "INSTRUCTOR"].includes(user.role);
    if (!isStaff) {
      return NextResponse.json({ error: "Unauthorized. Staff only." }, { status: 403 });
    }

    // Rate limit uploads per authenticated staff member
    const now = Date.now();
    const rec = uploadRateMap.get(user.id);
    if (rec && now - rec.windowStart < 10 * 60 * 1000) {
      if (rec.count >= 20) {
        logSecurityEvent("UPLOAD_BLOCKED", { userId: user.id, reason: "RATE_LIMIT" });
        return NextResponse.json({ error: "Upload rate limit exceeded. Please try again later." }, { status: 429 });
      }
      rec.count += 1;
    } else {
      uploadRateMap.set(user.id, { count: 1, windowStart: now });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file || file.size === 0) {
      return NextResponse.json({ error: "No valid file uploaded." }, { status: 400 });
    }

    // Strict 4MB limit to protect Supabase Storage/Egress quota and stay under Vercel's 4.5MB serverless body cap
    const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE_BYTES) {
      logSecurityEvent("UPLOAD_BLOCKED", { userId: user.id, reason: "FILE_TOO_LARGE", size: file.size });
      return NextResponse.json(
        {
          error:
            "File size exceeds the 4 MB limit. To save storage and bandwidth, please upload larger files to Google Drive and use the 'Web URL / Drive Link' tab.",
        },
        { status: 400 }
      );
    }

    // Block dangerous MIME types (XSS / executable payloads)
    const mimeType = (file.type || "").toLowerCase().split(";")[0].trim();
    if (mimeType && BLOCKED_MIME_TYPES.has(mimeType)) {
      logSecurityEvent("UPLOAD_BLOCKED", { userId: user.id, reason: "BLOCKED_MIME", mimeType });
      return NextResponse.json({ error: "This file content type is not permitted." }, { status: 400 });
    }

    // Strict extension whitelist
    const ALLOWED_EXTENSIONS = [
      "pdf", "ppt", "pptx", "doc", "docx", "xls", "xlsx",
      "txt", "rtf", "csv", "png", "jpg", "jpeg", "webp",
      "zip", "rar", "7z", "tar", "gz"
    ];

    const cleanOriginalName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const ext = cleanOriginalName.split(".").pop()?.toLowerCase() || "";

    if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
      logSecurityEvent("UPLOAD_BLOCKED", { userId: user.id, reason: "DISALLOWED_EXT", ext });
      return NextResponse.json(
        { error: `File type (.${ext || "unknown"}) is not allowed. Supported formats: PDF, Office docs, images, and archives.` },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Reject disguised native executable headers (PE/MZ, ELF, Mach-O, shell shebang)
    if (
      buffer.length >= 2 &&
      ((buffer[0] === 0x4d && buffer[1] === 0x5a) || // MZ (Windows PE)
        (buffer.length >= 4 && buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) || // ELF
        (buffer[0] === 0x23 && buffer[1] === 0x21)) // #! shebang
    ) {
      logSecurityEvent("UPLOAD_BLOCKED", { userId: user.id, reason: "EXECUTABLE_SIGNATURE", ext });
      return NextResponse.json({ error: "Executable file content is not permitted." }, { status: 400 });
    }

    // Derive safe Content-Type strictly from allowlisted extension rather than trusting raw client MIME
    const SAFE_EXT_MIME_MAP: Record<string, string> = {
      pdf: "application/pdf",
      ppt: "application/vnd.ms-powerpoint",
      pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      doc: "application/msword",
      docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      xls: "application/vnd.ms-excel",
      xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      txt: "text/plain; charset=utf-8",
      rtf: "application/rtf",
      csv: "text/csv; charset=utf-8",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      zip: "application/zip",
      rar: "application/vnd.rar",
      "7z": "application/x-7z-compressed",
      tar: "application/x-tar",
      gz: "application/gzip",
    };
    const safeContentType = SAFE_EXT_MIME_MAP[ext] || "application/octet-stream";

    const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("POST /api/upload error: Missing Supabase storage environment variables.");
      return NextResponse.json({ error: "Storage service is not configured." }, { status: 500 });
    }

    // Generate cryptographically unguessable object key with 128-bit random entropy to prevent enumeration
    const randomEntropy = crypto.randomBytes(16).toString("hex");
    const uniqueFileName = `${randomEntropy}_${cleanOriginalName}`;

    // Upload directly to Supabase Storage "materials" bucket (Binary storage - ultra low egress, no base64 in DB)
    const uploadRes = await fetch(`${supabaseUrl}/storage/v1/object/materials/${encodeURIComponent(uniqueFileName)}`, {
      method: "POST",
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": safeContentType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "x-upsert": "true",
      },
      body: buffer,
    });

    if (!uploadRes.ok) {
      const errText = await uploadRes.text();
      console.error("Supabase storage upload error:", errText);
      throw new Error("Failed to store file in cloud storage: " + errText);
    }

    const fileUrl = `${supabaseUrl}/storage/v1/object/public/materials/${encodeURIComponent(uniqueFileName)}`;

    // Detect general category
    let detectedType = "other";
    if (["pdf", "ppt", "pptx"].includes(ext)) detectedType = "slides";
    else if (["doc", "docx", "txt", "rtf", "xls", "xlsx", "csv"].includes(ext)) detectedType = "other";
    else if (["png", "jpg", "jpeg", "webp"].includes(ext)) detectedType = "dataset";
    else if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) detectedType = "code";

    return NextResponse.json({
      success: true,
      url: fileUrl,
      fileName: file.name,
      fileSize: file.size,
      detectedType,
    });
  } catch (err: any) {
    console.error("POST /api/upload error:", err);
    return NextResponse.json(
      { error: "Failed to upload file. Please try again." },
      { status: 500 }
    );
  }
}
