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
  // Security headers for every route
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY", // Prevents embedding inside external <iframe> elements
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff", // Forces the browser to adhere to the declared Content-Type
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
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
