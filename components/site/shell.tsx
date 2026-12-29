import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Logo } from "@/components/ui/logo";
import { localeOf, ogLocale, pick, type Lang } from "@/lib/i18n";
import { homeDescription } from "@/lib/page-meta";
import { site } from "@/lib/site";
import { Footer } from "./footer";
import { Header } from "./header";
import { JsonLd } from "./json-ld";
import { LangProvider } from "./lang";
import { MobileBar } from "./mobile-bar";
import { PageArrival } from "./page-arrival";
import "../../app/globals.css";

/** Archivo réduite à ce que le site affiche : graisses 300 à 600, largeurs 100 à 125 %. En dehors, le navigateur simulerait la lettre. */
const archivo = localFont({
  src: "../../app/fonts/archivo-large.woff2",
  weight: "300 600",
  declarations: [{ prop: "font-stretch", value: "100% 125%" }],
  adjustFontFallback: false,
  variable: "--font-archivo",
  display: "swap",
});

/** Tant que le domaine n'est pas basculé, les images de partage doivent partir de l'adresse vercel.app. */
const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = production?.endsWith(".vercel.app") ? `https://${production}` : site.url;

/** Marque JS actif, et décide de l'ouverture : une fois par visite, jamais sur la réservation, ni si les animations sont réduites, ni après une attente déjà longue. `reprise` : une réservation rechargée en cours de route (booking.css). */
const boot = `(function(d){var c=d.classList;c.add('js');if(/[?&](etape|envoyee)=/.test(location.search))c.add('reprise');try{if(!sessionStorage.getItem('ba-intro')&&!/^\\/(reservation|demande|en\\/booking)(\\/|$)/.test(location.pathname)&&performance.now()<2500&&!matchMedia('(prefers-reduced-motion: reduce)').matches){c.add('intro');setTimeout(function(){c.remove('intro')},4000)}sessionStorage.setItem('ba-intro','1')}catch(e){}})(document.documentElement);(function(d){var c=d.documentElement.classList,off=function(){c.remove('photo-d-abord')};c.add('photo-d-abord');
d.addEventListener('load',function(e){if(e.target.fetchPriority==='high')off()},true);d.addEventListener('error',function(e){if(e.target.fetchPriority==='high')off()},true);
['scroll','wheel','touchmove','keydown'].forEach(function(t){addEventListener(t,off,{once:true,passive:true})});
d.addEventListener('DOMContentLoaded',function(){var i=d.querySelector('img[fetchpriority=high]');if(!i||i.complete)off()});setTimeout(off,5000)})(document)`;

/** Les métadonnées communes à toutes les pages d'une langue. */
export const siteMeta = (lang: Lang): Metadata => ({
  metadataBase: new URL(siteUrl),
  title: {
    default: pick(lang)("Chauffeur privé en Valais | Black Alps Transport", "Private chauffeur in Valais, Switzerland | Black Alps Transport"),
    template: "%s | Black Alps Transport",
  },
  description: homeDescription(lang),
  openGraph: { type: "website", locale: ogLocale[lang], siteName: site.name, url: "./" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false, address: false, email: false },
});

export const viewport: Viewport = { themeColor: "#0a0a0a", colorScheme: "light", viewportFit: "cover" };

/** La page entière, de `<html>` au pied de page. Chaque langue a sa mise en page racine : app/(fr) et app/(en). */
export function Shell({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={localeOf[lang]} className={archivo.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        {/* Deux fois le même rideau, chacun coupé d'un côté de la route : il s'ouvre au milieu (globals.css). */}
        <div className="loader" aria-hidden="true"><div><Logo size="stacked" /></div><div><Logo size="stacked" /></div></div>
        <a href="#contenu" className="skip-link fixed left-4 top-4 z-[60] -translate-y-24 rounded-control bg-neige px-4 py-3 font-medium text-laque focus:translate-y-0">
          {pick(lang)("Aller au contenu", "Skip to content")}
        </a>
        <LangProvider lang={lang}>
          <Header />
          <main id="contenu" tabIndex={-1} className="bg-neige outline-none">{children}</main>
          <Footer lang={lang} />
          <MobileBar />
          <PageArrival />
          <JsonLd />
        </LangProvider>
      </body>
    </html>
  );
}
