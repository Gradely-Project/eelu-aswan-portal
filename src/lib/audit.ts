import { prisma } from "./prisma";

/**
 * Privacy-conscious audit logging.
 *
 * Rules:
 *  - store only identifiers (actor id, resource id), never names / emails / phones;
 *  - metadata is a small JSON object, never credentials, tokens or personal data;
 *  - logging must never break the business operation (all errors swallowed).
 */
export interface AuditEntry {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  outcome?: "SUCCESS" | "FAILURE" | "DENIED";
  metadata?: Record<string, unknown>;
}

export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    const metadata = entry.metadata ? JSON.stringify(entry.metadata).slice(0, 1000) : null;
    await prisma.auditLog.create({
      data: {
        actorId: entry.actorId ?? null,
        actorRole: entry.actorRole ?? null,
        action: entry.action,
        resourceType: entry.resourceType,
        resourceId: entry.resourceId ?? null,
        outcome: entry.outcome ?? "SUCCESS",
        metadata,
      },
    });
  } catch (error) {
    console.error("audit log failed:", error);
  }
}
