import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    unoptimized: true,
  },
  outputFileTracingIncludes: {
    "/api/hopper": ["./data/gh2-docs.json", "./data/rosetta-stone-seed.json"],
    "/docs/[category]/[slug]": ["./data/gh2-docs.json"],
    "/rosetta": ["./data/gh2-docs.json", "./data/rosetta-stone-seed.json"],
    "/": ["./data/gh2-docs.json"],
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
