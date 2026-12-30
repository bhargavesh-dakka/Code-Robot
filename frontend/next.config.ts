import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev only: allow opening the dev server via 127.0.0.1 as well as localhost.
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    // Opt-in (ARCADE_WORKER_THREADS=1): run Tailwind's loader in worker threads instead of
    // child processes that talk over loopback TCP, for sandboxes that block local connections.
    ...(process.env.ARCADE_WORKER_THREADS
      ? { turbopackPluginRuntimeStrategy: "forceWorkerThreads" as const }
      : {}),
  },
  turbopack: {
    // Pin the workspace root so a stray lockfile higher up the tree cannot be picked instead.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The sandbox worker runs learner code, so its own CSP forbids every network request; only eval is allowed.
  async headers() {
    const noStore = [{ key: "Cache-Control", value: "no-store" }];
    return [
      {
        source: "/sandbox/worker.js",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; script-src 'unsafe-eval'" },
          ...noStore,
        ],
      },
      {
        // Pyodide needs wasm compilation and to read its own files, so same-origin requests stay allowed here.
        source: "/sandbox/python-worker.js",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval'; connect-src 'self'",
          },
          ...noStore,
        ],
      },
    ];
  },
  // The browser only ever calls relative /api/... URLs; Next proxies them to the backend.
  async rewrites() {
    const apiOrigin = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
    return [{ source: "/api/:path*", destination: `${apiOrigin}/api/:path*` }];
  },
};

export default nextConfig;
