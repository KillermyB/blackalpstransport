import { Composer } from "./composer";

/** La feuille de route de la journée, que le visiteur compose lui-même. */
export function Timetable() {
  return (
    <section id="horaire" aria-labelledby="horaire-titre" className="bg-neige">
      <div className="wrap section-y md:pt-44 lg:pt-48">
        <h2 id="horaire-titre" className="display-xl max-w-[13ch]" data-reveal>Composez votre horaire</h2>
        <Composer />
      </div>
    </section>
  );
}
