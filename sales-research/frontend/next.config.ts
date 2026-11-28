import type { NextConfig } from "next";

// API calls to /api/* and /sales-research/* are proxied by route handlers in
// src/app/api and src/app/sales-research (see src/lib/backend-proxy.ts), which add
// a Google ID token for the backend. BACKEND_URL is read at runtime, not build time.
const nextConfig: NextConfig = {
  reactStrictMode: false,
  output: "standalone",
  // The backend serves some routes with a trailing slash (e.g. /sales-research/). Keep the
  // path exactly as the browser sent it so the proxy and FastAPI never redirect in a loop.
  skipTrailingSlashRedirect: true,
};

export default nextConfig;
