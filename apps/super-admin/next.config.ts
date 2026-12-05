import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import fs from "fs";
import path from "path";
import { parseEnv } from "util";

// One shared .env at the repo root serves every app, locally and on the server.
// Only keys that are not already set are filled in, so real environment variables win.
const rootEnvPath = path.resolve(__dirname, "../../.env");
if (fs.existsSync(rootEnvPath)) {
  const parsed = parseEnv(fs.readFileSync(rootEnvPath, "utf8"));
  for (const [key, value] of Object.entries(parsed)) {
    // NODE_ENV is owned by Next (dev vs build); never take it from .env.
    if (key === "NODE_ENV") continue;
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

// `next dev` uses API_URL_LOCAL; `next build` (the server) uses API_URL_PRODUCTION.
// Setting NEXT_PUBLIC_API_URL explicitly overrides both.
const resolveApiUrl = (phase: string) =>
  process.env.NEXT_PUBLIC_API_URL ||
  (phase === PHASE_DEVELOPMENT_SERVER
    ? process.env.API_URL_LOCAL
    : process.env.API_URL_PRODUCTION) ||
  "http://localhost:5000/api/v1";

const nextConfig: NextConfig = {
  reactCompiler: true,
  output: "standalone",
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "10.10.26.177",
    "192.168.10.78",
  ],
  turbopack: {
    root: path.resolve(__dirname, "../.."),
  },
  async rewrites() {
    return [
      {
        source: "/",
        destination: "/admin",
      },
      {
        source: "/churches/:path*",
        destination: "/admin/churches/:path*",
      },
      {
        source: "/churches",
        destination: "/admin/churches",
      },
      {
        source: "/users/:path*",
        destination: "/admin/users/:path*",
      },
      {
        source: "/users",
        destination: "/admin/users",
      },
      {
        source: "/media",
        destination: "/admin/media",
      },
      {
        source: "/notifications",
        destination: "/admin/notifications",
      },
      {
        source: "/feedback",
        destination: "/admin/feedback",
      },
      {
        source: "/legal",
        destination: "/admin/legal",
      },
      {
        source: "/api-keys",
        destination: "/admin/api-keys",
      },
      {
        source: "/login",
        destination: "/admin/login",
      },
    ];
  },
};

export default (phase: string): NextConfig => ({
  ...nextConfig,
  env: { NEXT_PUBLIC_API_URL: resolveApiUrl(phase) },
});
