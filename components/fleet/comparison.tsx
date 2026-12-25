import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { fleet } from "@/lib/fleet";
import { bookingHref, details, withArticle } from "./details";

const label = "text-granit sm:hidden";
const cell = "flex justify-between gap-6 py-1.5 text-right sm:table-cell sm:py-5 sm:pr-6 sm:text-left sm:align-baseline";

/** Un seul tableau : en lignes sur ordinateur, en fiches sur téléphone (rôles explicites pour les lecteurs d'écran). */
export function Comparison() {
  return (
    <section aria-labelledby="comparer" className="bg-neige">
      <div className="wrap section-y">
        <h2 id="comparer" className="display-lg max-w-[18ch]">Quel véhicule pour votre trajet&nbsp;?</h2>
        <table role="table" aria-labelledby="comparer" className="mt-10 block w-full border-b border-encre/15 sm:table lg:mt-14">
          <thead role="rowgroup" className="hidden sm:table-header-group">
            <tr role="row" className="text-left text-granit">
              {["Véhicule", "Passagers", "Fauteuil roulant", "Idéal pour"].map((h) => (
                <th key={h} role="columnheader" scope="col" className="pb-4 pr-6 font-normal">{h}</th>
              ))}
              <th role="columnheader" scope="col" className="pb-4"><span className="sr-only">Réservation</span></th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="block sm:table-row-group">
            {fleet.map((v) => {
              const d = details[v.id];
              return (
                <tr key={v.id} role="row" className="block border-t border-encre/15 py-5 sm:table-row sm:py-0">
                  <th role="rowheader" scope="row" className="block pb-2 text-left text-[1.1875rem] font-medium sm:table-cell sm:py-5 sm:pr-6 sm:align-baseline sm:text-[1.0625rem]">
                    {v.name}
                  </th>
                  <td role="cell" className={`${cell} nums`}><span aria-hidden className={label}>Passagers</span>{d.passengers}</td>
                  <td role="cell" className={cell}><span aria-hidden className={label}>Fauteuil roulant</span>{d.wheelchair}</td>
                  <td role="cell" className={cell}><span aria-hidden className={`${label} shrink-0`}>Idéal pour</span>{d.idealFor}</td>
                  <td role="cell" className="block sm:table-cell sm:align-baseline">
                    <Link
                      href={bookingHref(v.id)}
                      aria-label={`Réserver ${withArticle[v.id]}`}
                      className="inline-flex min-h-11 items-center gap-2 font-medium underline decoration-encre/30 underline-offset-4 transition-colors duration-200 hover:decoration-encre"
                    >
                      Réserver <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
