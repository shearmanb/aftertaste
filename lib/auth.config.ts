import type { NextAuthConfig } from "next-auth";

// Shared NextAuth options with no database imports. The proxy builds its
// `auth` from this alone so Prisma/pg never end up in the proxy bundle —
// JWT session checks only need the secret. The Credentials provider (which
// does hit the database) lives in lib/auth.ts.
export const authConfig = {
  trustHost: true,
  providers: [],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
} satisfies NextAuthConfig;
