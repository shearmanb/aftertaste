import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client"],
  turbopack: {},
  // Serve cached/prerendered pages from the disk cache only — the in-memory
  // LRU layer (50MB default) isn't worth it for a single-user app.
  cacheMaxMemorySize: 0,
  experimental: {
    // Load route modules on first request instead of all at boot.
    preloadEntriesOnStart: false,
  },
  env: {
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
    NEXT_PUBLIC_COMMIT_SHA: process.env.RAILWAY_GIT_COMMIT_SHA?.slice(0, 7) ?? "local",
  },
};

export default nextConfig;
