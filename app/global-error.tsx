"use client";

import { useEffect } from "react";
import { site, telHref, whatsappHref } from "@/lib/site";

const link = { display: "inline-block", padding: "0.75rem 0", color: "inherit", textUnderlineOffset: "0.3em" } as const;

/** Dernier recours, quand la mise en page elle-même échoue : ni police ni feuille de style, mais un numéro à appeler. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="fr-CH">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", alignContent: "center", background: "#0a0a0a", color: "#ffffff", font: "1.125rem/1.6 system-ui, sans-serif" }}>
        <title>{`Page indisponible | ${site.name}`}</title>
        <main style={{ padding: "2rem", maxWidth: "36rem", margin: "0 auto" }}>
          <p style={{ margin: 0 }}>{site.name}</p>
          <h1 style={{ margin: "1rem 0", fontSize: "2.25rem", fontWeight: 400, lineHeight: 1.1 }}>La route est coupée</h1>
          <p>Le site ne s’affiche pas. Le problème vient de chez nous. Réessayez, ou appelez-nous si c’est urgent.</p>
          <button type="button" onClick={() => retry()} style={{ minHeight: "3rem", padding: "0 1.5rem", border: 0, borderRadius: 8, background: "#ffffff", color: "#0a0a0a", font: "inherit", cursor: "pointer" }}>
            Réessayer
          </button>
          <p style={{ display: "flex", flexWrap: "wrap", gap: "0 2rem", margin: "1rem 0 0" }}>
            <a href={telHref} style={link}>Appeler le {site.phone}</a>
            <a href={whatsappHref()} style={link}>Écrire sur WhatsApp</a>
          </p>
        </main>
      </body>
    </html>
  );
}
