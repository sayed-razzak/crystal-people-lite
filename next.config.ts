import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

const publicDirectory = join(process.cwd(), "public");
const artwork = [
  "crystal.svg", "crystal-logo.webp", "cold-chain-operations.svg",
  ...readdirSync(join(publicDirectory, "avatars"), { withFileTypes: true })
    .filter((file) => file.isFile() && /^[a-z-]+\.svg$/.test(file.name))
    .map((file) => `avatars/${file.name}`),
].sort();
const artworkHash = createHash("sha256");
for (const file of artwork) artworkHash.update(file).update("\0").update(readFileSync(join(publicDirectory, file)));
const artworkVersion = artworkHash.digest("hex").slice(0, 16);
const unversioned = { key: "Cache-Control", value: "public, max-age=604800, must-revalidate" };
const immutable = { key: "Cache-Control", value: "public, max-age=31536000, immutable" };

const nextConfig: NextConfig = {
  distDir: process.env.CRYSTAL_PLAYWRIGHT_BUILD === "1" ? ".next/playwright" : ".next",
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  env: { NEXT_PUBLIC_ARTWORK_VERSION: artworkVersion },
  async headers() {
    return [{
      source: "/(.*)",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }, ...artwork.flatMap((file) => [
      { source: `/${file}`, headers: [unversioned] },
      { source: `/${file}`, has: [{ type: "query" as const, key: "v", value: artworkVersion }], headers: [immutable] },
    ])];
  },
};

export default nextConfig;
