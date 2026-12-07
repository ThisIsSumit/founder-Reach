import type { NextConfig } from "next";

// cacheComponents is intentionally disabled: every app page is per-user and
// reads the Supabase auth cookie, so the classic dynamic rendering model is
// simpler and avoids static-shell validation errors on session reads.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
