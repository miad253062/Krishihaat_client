import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
  },
  // Proxy the API through this origin so session cookies stay first-party
  // (browsers block third-party cookies between the two vercel.app domains).
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination:
          "https://krishihaatserver-theta.vercel.app/api/v1/:path*",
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
