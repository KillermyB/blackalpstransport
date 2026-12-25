import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  images: {
    // Photos de Black Alps Transport, hébergées pour l'instant avec l'ancien site.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "le-de.cdn-website.com",
        pathname: "/bbe340c823bd412893b9ddb4b3391806/**",
      },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [75, 82],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      {
        // Tant que le site vit sur une adresse vercel.app, il ne doit pas
        // concurrencer le site officiel dans Google.
        source: "/(.*)",
        has: [{ type: "host", value: ".*\\.vercel\\.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
