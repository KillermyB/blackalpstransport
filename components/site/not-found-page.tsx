import type { Metadata } from "next";
import { ArrowRight, Phone } from "lucide-react";
import Link from "@/components/ui/link";
import { exitRow, RoadEnd } from "@/components/story/road-end";
import { localize, ogLocale, pick, type Lang } from "@/lib/i18n";
import { phoneIn, site, telHref } from "@/lib/site";

/** `openGraph` remplace celui du site en entier : sans lui, l'adresse partagée serait celle, interne, de cette page. */
export const notFoundMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Page introuvable", "Page not found"),
  description: pick(lang)("Cette page n’existe pas, ou elle a changé d’adresse.", "This page doesn’t exist, or its address has changed."),
  openGraph: { type: "website", locale: ogLocale[lang], siteName: site.name, url: localize(lang, "/") },
});

export function NotFoundPage({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <RoadEnd
      road="fin"
      title={t(["La route", "s’arrête ici"], ["The road", "ends here"])}
      text={
        <>
          <p>{t("Cette page n’existe pas, ou elle a changé d’adresse.", "This page doesn’t exist, or its address has changed.")}</p>
          <p className="mt-3 text-granit">{t("À Täsch aussi, les voitures s’arrêtent\u00A0: la suite vers Zermatt se fait en train.", "Cars stop at Täsch too: the rest of the way to Zermatt is by train.")}</p>
        </>
      }
    >
      <nav aria-label={t("Pages utiles", "Useful pages")}>
        <ul className="border-t border-encre/20">
          <li><Link href="/" className={exitRow}>{t("Retour à l’accueil", "Back to the home page")} <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
          <li><Link href="/reservation" className={exitRow}>{t("Réserver un trajet", "Book a ride")} <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
          <li>
            <a href={telHref} className={`${exitRow} nums`}>
              <span><span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}</span> <Phone aria-hidden size={20} strokeWidth={1.5} />
            </a>
          </li>
        </ul>
      </nav>
    </RoadEnd>
  );
}
