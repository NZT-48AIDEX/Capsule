import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Prisma server-only; client components should never import it.
  serverExternalPackages: ["@prisma/client", ".prisma/client"],
  // Explicitly configure Turbopack to avoid webpack config warnings.
  turbopack: {},
};

export default nextConfig;
