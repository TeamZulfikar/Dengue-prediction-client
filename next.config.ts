import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["recharts", "react-redux"],
  serverExternalPackages: ["web-push"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
