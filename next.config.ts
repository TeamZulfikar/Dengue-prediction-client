import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(__dirname),
  transpilePackages: ["recharts", "react-redux"],
  serverExternalPackages: ["web-push"],
  images: {
    unoptimized: true,
  },
  webpack: (config) => {
    config.resolve.alias["use-sync-external-store/with-selector.js$"] =
      path.resolve(__dirname, "src/lib/use-sync-external-store-shim.js");
    return config;
  },
};

export default nextConfig;
