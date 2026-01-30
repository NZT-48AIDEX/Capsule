import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Prevent Prisma from being bundled into client (works with both webpack and Turbopack)
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  webpack: (config, { isServer }) => {
    // Prevent Prisma from being bundled into client
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        "@prisma/client": false,
        ".prisma/client": false,
      };
      config.externals = config.externals || [];
      config.externals.push("@prisma/client");
    }
    return config;
  },
};

export default nextConfig;
