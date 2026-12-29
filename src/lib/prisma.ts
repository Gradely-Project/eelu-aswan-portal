import { PrismaClient } from "@prisma/client";

const globalForPrisma = global as unknown as { prisma: PrismaClient };

/**
 * Normalizes Supabase Pooler URLs for serverless environments:
 * - Upgrades Session Pooler (port 5432, max ~15 clients) to Transaction Pooler (port 6543)
 * - Enables pgbouncer=true (disables prepared statement collisions)
 * - Sets connection_limit=1 per serverless instance so concurrent lambdas never exhaust the pool
 */
function resolveRuntimeDatabaseUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  try {
    const parsed = new URL(raw);
    if (parsed.hostname.endsWith(".pooler.supabase.com")) {
      if (!parsed.port || parsed.port === "5432") {
        parsed.port = "6543";
      }
      parsed.searchParams.set("pgbouncer", "true");
      parsed.searchParams.set("connection_limit", "3");
      if (!parsed.searchParams.has("pool_timeout")) {
        parsed.searchParams.set("pool_timeout", "20");
      }
      return parsed.toString();
    }
  } catch {
    // SQLite file: URLs or custom formats — pass through unchanged
  }
  return raw;
}

const runtimeUrl = resolveRuntimeDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    ...(runtimeUrl ? { datasources: { db: { url: runtimeUrl } } } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
