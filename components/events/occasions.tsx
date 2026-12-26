"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useFacts } from "./facts";
import { reserveHref } from "./schedule";

/** Ce que les onglets de l'horaire ne proposent pas. Le nom part avec la demande. */
const others = ["Fête privée ou spectacle", "Enterrement de vie de garçon ou de jeune fille", "Navette"];

/** Dernier appel de la page, à la place de la bande commune : une ligne, une demande de réservation. */
export function Occasions() {
  const facts = useFacts();
  return (
    <section data-own-actions aria-labelledby="occasions-titre" className="bg-laque text-neige">
      <div className="wrap section-y">
        <div className="flex flex-col gap-x-12 gap-y-5 lg:flex-row lg:items-end lg:justify-between" data-reveal>
          <h2 id="occasions-titre" className="display-xl shrink-0">Une autre occasion&nbsp;?</h2>
          <p className="lead max-w-[30ch] text-neige/80">Dites-nous laquelle, nous vous répondons avec un prix.</p>
        </div>
        <ul className="mt-9 border-t border-neige/15 lg:mt-12" data-reveal>
          {others.map((name) => (
            <li key={name} className="border-b border-neige/15">
              <Link href={reserveHref({ programme: name, ...facts })} className="trace-row flex items-center justify-between gap-x-6 py-5 lg:py-6">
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
