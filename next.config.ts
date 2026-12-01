import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: { ignoreDuringBuilds: true },
  // Pin the workspace root (the home dir has another lockfile).
  outputFileTracingRoot: import.meta.dirname,
  experimental: {
    // Allow longer-running agent streams.
    proxyTimeout: 600_000,
  },
};

export default nextConfig;
