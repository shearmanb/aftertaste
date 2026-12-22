import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

// Built from the DB-free config: the proxy only verifies the JWT session
// cookie, so it must not pull lib/auth.ts (and with it Prisma/pg) into the
// proxy bundle, which runs on every matched request.
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/auth") || pathname === "/api/health") return NextResponse.next();

  // Check for the user, not just the object: a misconfigured session can be truthy.
  if (!req.auth?.user && !pathname.startsWith("/login")) {
    // A redirect here would make an expired session look like a successful save.
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Signed out" }, { status: 401 });
    return NextResponse.redirect(new URL("/login", req.nextUrl));
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons|manifest.json).*)"],
};
