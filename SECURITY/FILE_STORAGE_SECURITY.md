# File & Storage Security

**Upload Endpoint:** `POST /api/upload` (`src/app/api/upload/route.ts`)  
**Storage Backend:** Supabase Storage (`materials` bucket)

## 1. Implemented Application Controls
- **Authentication & Role Gate:** Restricted to authenticated staff (`ADMIN`, `CHAIR_PERSON`, `VICE_CHAIR`, `INSTRUCTOR`); students and unauthenticated callers receive `401`/`403`.
- **Rate Limiting:** 20 uploads per 10 minutes per authenticated user (`UPLOAD_BLOCKED` logged on excess).
- **File Size Limit:** Hard cap at 25 MB (`file.size > 25 * 1024 * 1024`).
- **MIME Blocklist:** Rejects `text/html`, `application/xhtml+xml`, `image/svg+xml`, `application/javascript`, `text/javascript`, `application/x-sh`, `application/x-msdownload`, `application/x-httpd-php`.
- **Extension Allowlist:** Strictly permits `pdf`, `ppt`, `pptx`, `doc`, `docx`, `xls`, `xlsx`, `txt`, `rtf`, `csv`, `png`, `jpg`, `jpeg`, `webp`, `zip`, `rar`, `7z`, `tar`, `gz`.
- **Executable Signature Screening (Added on This Branch):** Inspects leading bytes and rejects Windows PE (`MZ`), Linux ELF (`\x7fELF`), and script shebang (`#!`) payloads regardless of filename extension.
- **Safe `Content-Type` Mapping (Added on This Branch):** Forwards a normalized `Content-Type` derived strictly from the allowlisted extension rather than trusting client-supplied MIME headers.
- **Filename Sanitization & Entropy:** Strips non-`[a-zA-Z0-9._-]` characters and prepends 128-bit cryptographic random hex (`crypto.randomBytes(16).toString("hex")`) to prevent object enumeration and overwrites.
- **Certificate Signature Assets:** Stored server-side in `SystemSetting` (`cert_sig_asset:*`) and hydrated only for authorized certificate responses (`GET /api/certificates`), never returned by public `/api/certificates/verify`.

## 2. Pending Manual Supabase Configuration (`BLOCKED`)
> [!IMPORTANT]
> Storage bucket SQL policies were intentionally **not** modified automatically. Complete this review manually in the Supabase Dashboard.

1. Confirm `materials` bucket restricts `INSERT`/`UPDATE`/`DELETE` policies to `service_role` only (remove any `anon` or broad `authenticated` write policies).
2. Configure `SUPABASE_SERVICE_ROLE_KEY` as a server-only environment variable in Vercel (never `NEXT_PUBLIC_`). Remove reliance on the `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` fallback in `src/app/api/upload/route.ts` once `SUPABASE_SERVICE_ROLE_KEY` is confirmed in production.
3. Verify `materials` bucket MIME restriction & max file size (25 MB) at the bucket level in Supabase Storage settings.
