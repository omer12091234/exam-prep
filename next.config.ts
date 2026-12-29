import type { NextConfig } from "next";

// GitHub Codespaces serves the forwarded port from https://<codespace>-3000.app.github.dev.
// Allow that origin for dev assets and Server Actions — only when running inside a
// Codespace, never on Vercel (it would let any *.app.github.dev page trigger actions).
const codespaceOrigins = process.env.CODESPACES === "true" ? ["*.app.github.dev"] : [];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The approval screen must not be framed by another site (clickjacking).
  // Not "no-referrer": that sends "Origin: null" with a plain form post, which Next.js rejects.
  headers: async () => [
    {
      source: "/oauth/:path*",
      headers: [
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
  allowedDevOrigins: codespaceOrigins,
  experimental: {
    serverActions: { allowedOrigins: codespaceOrigins },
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
