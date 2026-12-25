import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";
import { SeasonsStage } from "./seasons-stage";
import { order, seasonAt, type SeasonId } from "./seasons-year";
import "./seasons.css";

const names: Record<SeasonId, string> = { printemps: "Printemps", ete: "Été", automne: "Automne", hiver: "Hiver" };

/** Une photo par saison, le véhicule toujours au même endroit du cadre. */
const photos: Record<SeasonId, { name: PhotoName; focus?: string }> = {
  printemps: { name: "v-printemps" },
  ete: { name: "sprinter-foret" },
  automne: { name: "v-automne" },
  hiver: { name: "v-hiver" },
};

/** Ce que la saison change pour le passager. Durée et capacité : lib/routes.ts et lib/fleet.ts. */
const texts: Record<SeasonId, [string, string]> = {
  printemps: [
    "Les arbres fleurissent en plaine, la neige tient encore sur les sommets.",
    "Crans-Montana est à 25\u00A0minutes de Granges\u00A0: prenez une veste, même par grand soleil.",
  ],
  ete: [
    "Les hauts cols ont rouvert.",
    "Une excursion peut partir par une vallée et revenir par une autre. Vous regardez le paysage, le chauffeur regarde la route.",
  ],
  automne: [
    "Après les vendanges, les vignes jaunissent et les forêts suivent.",
    "Pour une visite de cave, tout le monde goûte et personne ne reprend le volant.",
  ],
  hiver: [
    "Vous montez en station sans conduire sur la neige.",
    "La Classe\u00A0V a de la place pour les skis. S’il neige en altitude, prévoyez un peu de marge.",
  ],
};

/** L'année sur les routes du Valais, ouverte à la saison du jour (page régénérée chaque jour, voir app/page.tsx). */
export function Seasons() {
  const open = seasonAt(new Date());
  return (
    <section aria-labelledby="saisons-titre" className="seasons bg-neige">
      <div className="seasons-head">
        <h2 id="saisons-titre" className="display-lg">Les mêmes routes, quatre saisons</h2>
        <p className="mt-4 text-granit">
          Choisissez une saison<span className="seasons-js"> ou faites glisser la&nbsp;photo</span>.
        </p>
      </div>
      <SeasonsStage open={open} names={names}>
        {order.map((id) => (
          <div key={id} className="seasons-photo" data-season={id}>
            <Photo {...photos[id]} quality={82} sizes="(max-width: 1023px) 100vw, 66vw" className="h-full w-full" />
          </div>
        ))}
      </SeasonsStage>
      <div className="seasons-texts">
        {order.map((id) => (
          <div key={id} id={`saison-${id}`} className="seasons-text" data-season={id}>
            <p className="display-md">{texts[id][0]}</p>
            <p className="mt-3 max-w-[44ch] text-granit">{texts[id][1]}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
