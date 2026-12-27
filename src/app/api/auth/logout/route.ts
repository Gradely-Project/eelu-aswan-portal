import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/auth";
import { logSecurityEvent } from "@/lib/securityLog";

export async function POST() {
  logSecurityEvent("LOGOUT", {}, "SECURITY_INFO");
  const response = NextResponse.json({ success: true, message: "Logged out successfully." });
  response.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: new Date(0),
    maxAge: 0,
    path: "/",
  });
  return response;
}
