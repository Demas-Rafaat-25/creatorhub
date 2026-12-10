import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Custom cacheLife profiles (used via cacheLife('creators'))
  cacheLife: {
    creators: {
      stale: 60, // 1 minute stale window
      revalidate: 300, // revalidate every 5 minutes
      expire: 3600, // hard expire after 1 hour
    },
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
