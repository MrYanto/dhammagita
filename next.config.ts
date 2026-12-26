import type { NextConfig } from "next";

// Cache Components stays off on purpose: pages are rebuilt in the background, and when
// YouTube fails or the daily quota is used up, visitors keep seeing the last good page.
const nextConfig: NextConfig = {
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
