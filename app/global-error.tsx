"use client";

import { useEffect } from "react";
import { localeOf, pick } from "@/lib/i18n";
import { phoneIn, site, telHref, whatsappHref } from "@/lib/site";

const link = { display: "inline-block", padding: "0.75rem 0", color: "inherit", textUnderlineOffset: "0.3em" } as const;

/** Dernier recours, quand la mise en page elle-même échoue : ni police ni feuille de style, mais un numéro à appeler. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Hors de toute mise en page : la langue se lit dans l'adresse.
  const lang = typeof window !== "undefined" && /^\/en(\/|$)/.test(window.location.pathname) ? "en" : "fr";
  const t = pick(lang);
  return (
    <html lang={localeOf[lang]}>
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", alignContent: "center", background: "#0a0a0a", color: "#ffffff", font: "1.125rem/1.6 system-ui, sans-serif" }}>
        <title>{`${t("Page indisponible", "Page unavailable")} | ${site.name}`}</title>
        <main style={{ padding: "2rem", maxWidth: "36rem", margin: "0 auto" }}>
          <p style={{ margin: 0 }}>{site.name}</p>
          <h1 style={{ margin: "1rem 0", fontSize: "2.25rem", fontWeight: 400, lineHeight: 1.1 }}>{t("La route est coupée", "The road is closed")}</h1>
          <p>{t("Le site ne s’affiche pas. Le problème vient de chez nous. Réessayez, ou appelez-nous si c’est urgent.", "The site is not loading. The problem is on our side. Try again, or call us if it’s urgent.")}</p>
          <button type="button" onClick={() => retry()} style={{ minHeight: "3rem", padding: "0 1.5rem", border: 0, borderRadius: 8, background: "#ffffff", color: "#0a0a0a", font: "inherit", cursor: "pointer" }}>
            {t("Réessayer", "Try again")}
          </button>
          <p style={{ display: "flex", flexWrap: "wrap", gap: "0 2rem", margin: "1rem 0 0" }}>
            <a href={telHref} style={link}>{t("Appeler le", "Call")} {phoneIn(lang)}</a>
            <a href={whatsappHref()} style={link}>{t("Écrire sur WhatsApp", "Message us on WhatsApp")}</a>
          </p>
        </main>
      </body>
    </html>
  );
}
