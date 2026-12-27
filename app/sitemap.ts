import type { MetadataRoute } from "next";
import { langs, routes } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

/** Chaque page dans les deux langues, chacune avec l'adresse de l'autre. */
export default function sitemap(): MetadataRoute.Sitemap {
  return langs.flatMap((lang) =>
    routes.map((route) => {
      const { canonical, languages } = alternates(lang, route);
      return { url: canonical, alternates: { languages } };
    }),
  );
}
