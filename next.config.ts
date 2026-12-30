import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  // Ensure Vercel always bundles the server-read JSON datasets
  // (data/gh2-docs.json + data/rosetta-stone-seed.json) into each function.
  outputFileTracingIncludes: {
    "/api/hopper": ["./data/**/*"],
    "/api/v2/docs": ["./data/**/*"],
    "/docs/**": ["./data/**/*"],
    "/docs": ["./data/**/*"],
    "/rosetta": ["./data/**/*"],
    "/sitemap.xml": ["./data/**/*"],
    "/": ["./data/**/*", "./public/data/rosetta-stone.json"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
