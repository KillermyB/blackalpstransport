import type { NextConfig } from "next";
import { site, whatsappHref } from "./lib/site";

const dev = process.env.NODE_ENV === "development";

/**
 * Les pages sont statiques : les scripts en ligne de Next ne peuvent pas porter
 * de nonce, d'où 'unsafe-inline'. Le reste est limité au site lui-même ; les
 * photos distantes passent par /_next/image.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false,
  // Une page 404 entière : le site a deux mises en page racines, une par langue.
  experimental: { globalNotFound: true },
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
    // Les originaux font 1920 px au plus : au-delà, on paierait des copies identiques.
    // 1440 évite aux portables de charger l'original entier, presque deux fois plus de pixels.
    // 2560 ne sert qu'à la Classe V en automne, la seule photo plus grande (public/photos-hd).
    deviceSizes: [640, 750, 828, 1080, 1200, 1440, 1920, 2560],
    qualities: [75, 82],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  async redirects() {
    const to = (destination: string, ...sources: string[]) =>
      sources.map((source) => ({ source, destination, permanent: true }));
    return [
      // Les pages de l'ancien site ont gardé la même adresse ; seule /home était un doublon de l'accueil.
      ...to("/", "/home", "/index.html"),
      ...to("/reservation", "/reserver"),
      ...to("/en/booking", "/booking"),
      ...to("/privacy", "/confidentialite", "/protection-des-donnees"),
      // Les essais de page d'accueil, envoyés pour choisir : la une retenue est l'accueil.
      { source: "/variantes/:id*", destination: "/", permanent: false },
      // Adresses courtes à mettre sur une carte ou une story. Temporaires : le compte peut changer.
      { source: "/instagram", destination: site.instagram, permanent: false },
      { source: "/facebook", destination: site.facebook, permanent: false },
      { source: "/whatsapp", destination: whatsappHref(), permanent: false },
    ];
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
