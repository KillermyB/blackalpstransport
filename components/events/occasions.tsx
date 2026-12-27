"use client";

import { ArrowRight } from "lucide-react";
import { useLang } from "@/components/site/lang";
import Link from "@/components/ui/link";
import { useFacts } from "./facts";
import { reserveHref } from "./schedule";

/** Ce que les onglets de l'horaire ne proposent pas. Le nom part avec la demande. */
const others: [fr: string, en: string][] = [
  ["Fête privée ou spectacle", "Private party or show"],
  ["Enterrement de vie de garçon ou de jeune fille", "Stag or hen party"],
  ["Navette", "Shuttle"],
];

/** Dernier appel de la page, à la place de la bande commune : une ligne, une demande de réservation. */
export function Occasions() {
  const { lang, t } = useLang();
  const facts = useFacts();
  return (
    <section data-own-actions aria-labelledby="occasions-titre" className="bg-laque text-neige">
      <div className="wrap section-y">
        <h2 id="occasions-titre" className="display-xl" data-reveal>{t("Une autre occasion\u00A0?", "Another occasion?")}</h2>
        <ul className="mt-9 border-t border-neige/15 lg:mt-12" data-reveal>
          {others.map((names) => t(...names)).map((name) => (
            <li key={name} className="border-b border-neige/15">
              <Link href={reserveHref({ programme: name, ...facts }, lang)} className="trace-row flex items-center justify-between gap-x-6 py-5 lg:py-6">
                <span className="display-lg text-balance">{name}</span>
                <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
