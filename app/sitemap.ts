import type { MetadataRoute } from "next";
import { mainNav, services, site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/reservation",
    ...services.map((s) => s.href),
    ...mainNav.map((n) => n.href),
    "/privacy",
    "/mentions-legales",
  ];
  return paths.map((path) => ({ url: `${site.url}${path}` }));
}
