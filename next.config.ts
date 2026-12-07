import type { NextConfig } from "next";

// cacheComponents is intentionally disabled: every app page is per-user and
// reads the Supabase auth cookie, so the classic dynamic rendering model is
// simpler and avoids static-shell validation errors on session reads.
const nextConfig: NextConfig = {
  // The Docker image sets NEXT_OUTPUT=standalone to get a self-contained
  // server (.next/standalone/server.js). Other builds keep the default, so
  // `pnpm start` and hosted platforms behave as before.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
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
