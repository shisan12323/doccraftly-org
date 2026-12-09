import type { NextConfig } from "next";

const config: NextConfig = {
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  env: {
    NEXT_PUBLIC_BASE_URL: process.env.NEXT_PUBLIC_BASE_URL || "https://doccraftly.org",
    NEXT_PUBLIC_ANYWAY_ENABLED: process.env.NEXT_PUBLIC_ANYWAY_ENABLED || "true",
  },
  experimental: {
    cpus: 1,
  },
  poweredByHeader: false,
  devIndicators: false,
  images: {
    unoptimized: true,
  },
};

export default config;
