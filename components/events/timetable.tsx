import { Composer } from "./composer";

/** La feuille de route de la journée, que le visiteur compose lui-même. */
export function Timetable() {
  return (
    <section data-own-actions aria-labelledby="horaire" className="bg-neige">
      <div className="wrap section-y">
        <div className="timetable">
          <h2 id="horaire" className="display-lg">Composez votre horaire</h2>
          <Composer />
        </div>
      </div>
    </section>
  );
}
