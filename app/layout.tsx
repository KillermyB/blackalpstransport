import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { JsonLd } from "@/components/site/json-ld";
import { MobileBar } from "@/components/site/mobile-bar";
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

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Chauffeur privé en Valais | Black Alps Transport",
    template: "%s | Black Alps Transport",
  },
  description:
    "Chauffeur privé en Valais, en Suisse et à l’étranger\u00A0: aéroports, déplacements d’affaires, groupes jusqu’à 16 personnes et transport en fauteuil roulant.",
  openGraph: { type: "website", locale: "fr_CH", siteName: site.name },
};

export const viewport: Viewport = { themeColor: "#0b0d0f", colorScheme: "light" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr-CH" data-scroll-behavior="smooth" className={archivo.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <a href="#contenu" className="fixed left-4 top-4 z-[60] -translate-y-24 rounded-control bg-neige px-4 py-3 font-medium text-laque focus:translate-y-0">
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
