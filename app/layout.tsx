import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { JsonLd } from "@/components/site/json-ld";
import { MobileBar } from "@/components/site/mobile-bar";
import { Logo } from "@/components/ui/logo";
import { RevealObserver } from "@/components/ui/reveal";
import { site } from "@/lib/site";
import "./globals.css";

const archivo = localFont({
  src: "./fonts/archivo-latin.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
  variable: "--font-archivo",
  display: "swap",
});

/** Tant que le domaine n'est pas basculé, les images de partage doivent partir de l'adresse vercel.app. */
const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = production?.endsWith(".vercel.app") ? `https://${production}` : site.url;

/** Marque JS actif, et décide de l'ouverture : une fois par visite, jamais sur la réservation, ni si les animations sont réduites, ni après une attente déjà longue. */
const boot = `(function(d){var c=d.classList;c.add('js');try{if(!sessionStorage.getItem('ba-intro')&&!['reservation','demande'].includes(location.pathname.split('/')[1])&&performance.now()<2500&&!matchMedia('(prefers-reduced-motion: reduce)').matches){c.add('intro');setTimeout(function(){c.remove('intro')},4000)}sessionStorage.setItem('ba-intro','1')}catch(e){}})(document.documentElement)`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Chauffeur privé en Valais | Black Alps Transport",
    template: "%s | Black Alps Transport",
  },
  description:
    "Chauffeur privé en Valais, en Suisse et à l’étranger\u00A0: aéroports, déplacements d’affaires, groupes jusqu’à 16 personnes et transport en fauteuil roulant.",
  openGraph: { type: "website", locale: "fr_CH", siteName: site.name, url: "./" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false, address: false, email: false },
};

export const viewport: Viewport = { themeColor: "#0a0a0a", colorScheme: "light", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr-CH" data-scroll-behavior="smooth" className={archivo.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
        <div className="loader" aria-hidden="true"><Logo size="large" className="h-auto w-[min(68vw,24rem)]" /></div>
        <a href="#contenu" className="skip-link fixed left-4 top-4 z-[60] -translate-y-24 rounded-control bg-neige px-4 py-3 font-medium text-laque focus:translate-y-0">
          Aller au contenu
        </a>
        <Header />
        <main id="contenu" tabIndex={-1} className="outline-none">{children}</main>
        <Footer />
        <MobileBar />
        <RevealObserver />
        <JsonLd />
      </body>
    </html>
  );
}
