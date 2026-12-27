import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Edge-compatible HS256 JWT verification using Web Crypto API (no Node dependencies).
 */
async function verifyEdgeJwt(token: string): Promise<{ role?: string } | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const secret = process.env.JWT_SECRET;
    if (!secret && process.env.NODE_ENV === "production") return null;
    const keyMaterial = secret || "dev-only-local-jwt-secret-change-in-prod";

    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      "raw",
      enc.encode(keyMaterial),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const data = enc.encode(`${parts[0]}.${parts[1]}`);
    const sigBase64 = parts[2].replace(/-/g, "+").replace(/_/g, "/");
    const sigPadded = sigBase64 + "=".repeat((4 - (sigBase64.length % 4)) % 4);
    const sigBytes = Uint8Array.from(atob(sigPadded), (c) => c.charCodeAt(0));

    const valid = await crypto.subtle.verify("HMAC", key, sigBytes, data);
    if (!valid) return null;

    const payloadBase64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payloadPadded = payloadBase64 + "=".repeat((4 - (payloadBase64.length % 4)) % 4);
    const payload = JSON.parse(atob(payloadPadded)) as { role?: string; exp?: number };

    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. CSRF & CORS Origin Enforcement for all state-changing API requests
  if (pathname.startsWith("/api/") && STATE_CHANGING_METHODS.has(request.method)) {
    const origin = request.headers.get("origin");
    const referer = request.headers.get("referer");
    const host = request.headers.get("host");

    if (host) {
      const checkUrl = origin || referer;
      if (checkUrl) {
        try {
          const parsed = new URL(checkUrl);
          if (parsed.host !== host) {
            console.warn(
              JSON.stringify({
                level: "SECURITY_WARN",
                timestamp: new Date().toISOString(),
                event: "CSRF_BLOCKED",
                pathname,
                origin: parsed.host,
                expectedHost: host,
              })
            );
            return NextResponse.json(
              { error: "Forbidden: Cross-site request blocked." },
              { status: 403 }
            );
          }
        } catch {
          return NextResponse.json({ error: "Forbidden: Invalid origin header." }, { status: 403 });
        }
      }
    }
    return NextResponse.next();
  }

  // 2. Page Route Authentication & Admin Role Protection
  const sessionToken = request.cookies.get("branch_session")?.value;

  const protectedRoutes = [
    "/dashboard",
    "/admin",
    "/attendance",
    "/sessions",
    "/tasks",
    "/schedules",
    "/report",
    "/halls",
    "/certificates",
    "/analytics",
    "/leaderboard",
    "/announcements",
    "/settings",
  ];

  const isProtected = protectedRoutes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );

  if (isProtected && !sessionToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Strictly restrict /admin/* and /settings* pages at the Edge to executive roles only
  if (
    (pathname === "/admin" ||
      pathname.startsWith("/admin/") ||
      pathname === "/settings" ||
      pathname.startsWith("/settings/")) &&
    sessionToken
  ) {
    const payload = await verifyEdgeJwt(sessionToken);
    if (!payload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!["ADMIN", "CHAIR_PERSON", "VICE_CHAIR"].includes(payload.role || "")) {
      console.warn(
        JSON.stringify({
          level: "SECURITY_WARN",
          timestamp: new Date().toISOString(),
          event: "FORBIDDEN_ADMIN_ACCESS",
          pathname,
          role: payload.role || "UNKNOWN",
        })
      );
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // Allow visiting /login even if a previous session cookie exists so users can sign in or switch accounts cleanly
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/dashboard/:path*",
    "/dashboard",
    "/admin/:path*",
    "/attendance/:path*",
    "/sessions/:path*",
    "/tasks/:path*",
    "/schedules/:path*",
    "/report/:path*",
    "/halls/:path*",
    "/certificates/:path*",
    "/analytics/:path*",
    "/analytics",
    "/leaderboard/:path*",
    "/leaderboard",
    "/announcements/:path*",
    "/announcements",
    "/settings/:path*",
    "/settings",
    "/login",
    "/register",
  ],
};
