import type { NextConfig } from "next";

/**
 * The browser calls /api/v1 on this site and Next forwards it to the backend.
 * Login uses httpOnly cookies, so they must belong to this site: browsers such
 * as Safari drop cookies that come from another domain.
 */
const BACKEND_API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

const nextConfig: NextConfig = {
  /** The backend returns people to these two paths after a payment problem. */
  async redirects() {
    return [
      {
        source: "/payment/failed",
        destination: "/payment/fail?reason=failed",
        permanent: false,
      },
      {
        source: "/payment/cancelled",
        destination: "/payment/fail?reason=cancelled",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      { source: "/api/v1/:path*", destination: `${BACKEND_API_URL}/:path*` },
    ];
  },
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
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
