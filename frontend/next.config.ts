import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Opt-in (ARCADE_WORKER_THREADS=1): run Tailwind's loader in worker threads instead of
    // child processes that talk over loopback TCP, for sandboxes that block local connections.
    ...(process.env.ARCADE_WORKER_THREADS
      ? { turbopackPluginRuntimeStrategy: "forceWorkerThreads" as const }
      : {}),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The browser only ever calls relative /api/... URLs; Next proxies them to the backend.
  async rewrites() {
    const apiOrigin = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }];
  },
};

export default nextConfig;
