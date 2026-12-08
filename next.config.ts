import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.CRYSTAL_PLAYWRIGHT_BUILD === "1" ? ".next/playwright" : ".next",
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default nextConfig;
