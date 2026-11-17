import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  output: "standalone",
  allowedDevOrigins: [
    "localhost",
    "127.0.0.1",
    "10.10.26.177",
    "192.168.10.78",
  ],
  turbopack: {
    root: path.resolve(__dirname, ".."),
  },
  async rewrites() {
    return [
      {
        source: "/charch/:path*",
        destination: "/church/:path*",
      },
      {
        source: "/charch",
        destination: "/church",
      },
    ];
  },
};

export default nextConfig;
