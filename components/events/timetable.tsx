import { Composer } from "./composer";

/** La feuille de route de la journée, que le visiteur compose lui-même. */
export function Timetable() {
  return (
    <section id="horaire" aria-labelledby="horaire-titre" className="bg-neige">
      <div className="wrap section-y md:pt-44 lg:pt-48">
        <div className="grid items-end gap-x-16 gap-y-5 lg:grid-cols-[7fr_5fr]">
          <h2 id="horaire-titre" className="display-xl max-w-[13ch]" data-reveal>Composez votre horaire</h2>
          <p className="max-w-[46ch] text-granit">
            Partez d’un exemple, changez les heures et les lieux, puis envoyez-le-nous. Nous l’ajustons avec vous jusqu’à ce qu’il
            convienne.
          </p>
        </div>
        <Composer />
      </div>
    </section>
  );
}
