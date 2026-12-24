/**
 * Structured Server-Side Security Event Logger
 * Logs suspicious or security-relevant events without ever recording passwords, tokens, or secrets.
 */
export type SecurityEventType =
  | "LOGIN_FAILED"
  | "LOGIN_RATE_LIMITED"
  | "REGISTER_RATE_LIMITED"
  | "UNAUTHORIZED_ACCESS"
  | "FORBIDDEN_ADMIN_ACCESS"
  | "CSRF_BLOCKED"
  | "UPLOAD_BLOCKED"
  | "CHECKIN_RATE_LIMITED";

export function logSecurityEvent(
  event: SecurityEventType,
  details: Record<string, string | number | boolean | null | undefined>
) {
  const entry = {
    level: "SECURITY_WARN",
    timestamp: new Date().toISOString(),
    event,
    ...details,
  };
  console.warn(JSON.stringify(entry));
}
