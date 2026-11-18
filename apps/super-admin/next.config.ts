import type { NextConfig } from "next";
import path from "path";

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

export default nextConfig;
