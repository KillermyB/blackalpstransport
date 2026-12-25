import { ArrowRight } from "lucide-react";
import { TextLink } from "@/components/service/text-link";
import { weddingDay } from "./schedule";

const head = "py-3 text-left font-normal text-granit";

/** La feuille de route complète de l'exemple, comme un tableau de départs.
    Les rôles sont explicites : la mise en grille ferait perdre la sémantique du tableau. */
export function Timetable() {
  return (
    <section className="bg-neige">
      <div className="wrap section-y md:pt-44 lg:pt-52">
        <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[7fr_5fr]">
          <h2 className="display-lg max-w-[16ch]" data-reveal>Un horaire pour toute la journée</h2>
          <p className="max-w-[46ch] text-granit">
            Dites-nous où ont lieu la cérémonie, les photos et le repas. Nous vous proposons les véhicules et un horaire, que nous ajustons
            avec vous jusqu’à ce qu’il convienne.
          </p>
        </div>

        <table role="table" aria-describedby="exemple-horaire" className="timetable mt-12 block lg:mt-16" data-reveal>
          <thead role="rowgroup" className="border-t border-encre max-lg:sr-only">
            <tr role="row">
              <th role="columnheader" scope="col" className={head}>Départ</th>
              <th role="columnheader" scope="col" className={head}>Pour</th>
              <th role="columnheader" scope="col" className={head}>Véhicule</th>
              <th role="columnheader" scope="col" className={head}>Trajet</th>
            </tr>
          </thead>
          <tbody role="rowgroup" className="border-t border-encre lg:border-encre/15">
            {weddingDay.map((d) => (
              <tr key={d.time} role="row" className="border-b border-encre/15 py-5 lg:py-7">
                <th role="rowheader" scope="row" className="nums whitespace-nowrap text-left text-[1.375rem] font-[380] leading-none tracking-[-0.01em] [font-stretch:115%] max-lg:row-span-3 lg:text-[2.75rem] lg:font-[340] lg:tracking-[-0.02em] lg:[font-stretch:125%]">
                  {d.time}
                </th>
                <td role="cell" className="max-lg:order-2 max-lg:col-start-2 max-lg:mt-1 lg:pr-8">{d.who}</td>
                <td role="cell" className="text-granit max-lg:order-3 max-lg:col-start-2">{d.vehicle}</td>
                <td role="cell" className="display-md max-lg:order-1 max-lg:col-start-2">
                  <span className="flex flex-wrap items-center gap-x-3">
                    {d.from}
                    <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="shrink-0 text-granit" />
                    <span className="sr-only">vers</span>
                    {d.to}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-6 flex flex-wrap items-baseline justify-between gap-x-12 gap-y-3">
          <p id="exemple-horaire" className="max-w-[56ch] text-granit">
            Exemple pour un mariage avec trois véhicules. Votre horaire dépendra de votre programme.
          </p>
          <TextLink href="/reservation?type=mise-a-disposition&vehicule=classe-s">Réserver la Classe S pour un mariage</TextLink>
        </div>
      </div>
    </section>
  );
}
