import "@/lib/env";
import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
    // Single-user app — a few connections is plenty (pg defaults to 10).
    max: 5,
  });
  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error"] : [],
  });
}

// Cache on globalThis in production too: Next.js compiles separate server
// bundles (route handlers, SSR pages), each of which would otherwise
// instantiate its own PrismaClient and pg pool in the same process.
export const prisma = globalForPrisma.prisma ?? (globalForPrisma.prisma = createPrismaClient());
