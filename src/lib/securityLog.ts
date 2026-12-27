/**
 * Structured Server-Side Security & Administrative Audit Logger
 * Logs security-relevant and privileged lifecycle events without ever recording passwords, tokens, or secrets.
 */
export type SecurityEventType =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILED"
  | "LOGIN_RATE_LIMITED"
  | "LOGOUT"
  | "REGISTER_RATE_LIMITED"
  | "PASSWORD_CHANGED"
  | "PASSWORD_RESET"
  | "STUDENT_STATUS_CHANGED"
  | "STUDENT_DELETED"
  | "ROLE_CHANGED"
  | "CONFIG_UPDATED"
  | "CERT_ISSUED"
  | "CERT_REVOKED"
  | "UNAUTHORIZED_ACCESS"
  | "FORBIDDEN_ADMIN_ACCESS"
  | "CSRF_BLOCKED"
  | "UPLOAD_BLOCKED"
  | "CHECKIN_RATE_LIMITED";

export type SecurityLogLevel = "SECURITY_INFO" | "SECURITY_WARN";

export function logSecurityEvent(
  event: SecurityEventType,
  details: Record<string, string | number | boolean | null | undefined>,
  level: SecurityLogLevel = "SECURITY_WARN"
) {
  const entry = {
    level,
    timestamp: new Date().toISOString(),
    event,
    ...details,
  };
  if (level === "SECURITY_INFO") {
    console.info(JSON.stringify(entry));
  } else {
    console.warn(JSON.stringify(entry));
  }
}
