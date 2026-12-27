"use client";

import { localize } from "@/lib/i18n";
import { useLang, useRoute } from "./lang";

/**
 * La même page dans l'autre langue. Un lien ordinaire : chaque langue a sa propre mise en page (`lang` de la page),
 * la page se recharge donc en entier. Ce qui est dans l'adresse suit (une étape de la réservation, un véhicule).
 * `full` : « English » en toutes lettres, sinon « EN ».
 */
export function LangLink({ full = false, className = "" }: { full?: boolean; className?: string }) {
  const { lang } = useLang();
  const other = lang === "fr" ? "en" : "fr";
  const name = other === "en" ? "English" : "Français";
  return (
    <a
      href={localize(other, useRoute())}
      hrefLang={other}
      lang={other}
      onClick={(e) => { e.currentTarget.search = location.search; e.currentTarget.hash = location.hash; }}
      className={className}
    >
      <span className="nav-label">{full ? name : <><span aria-hidden>{other.toUpperCase()}</span><span className="sr-only">{name}</span></>}</span>
    </a>
  );
}
