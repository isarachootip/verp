import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Turbopack is the default builder in Next.js 16 — no flags needed.
};

export default nextConfig;
