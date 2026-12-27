import { ButtonLink } from "@/components/ui/button";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import { pick, type Lang } from "@/lib/i18n";
import type { PhotoName } from "@/lib/media";
import { newClasseS, typo, withArticle } from "./details";
import { StarryCeiling } from "./starry-ceiling";
import { Zoom } from "./zoom";
import "./vehicles.css";

/* Une seule nuit d'un bout à l'autre de la page : aucun changement de fond, et une mise en page par véhicule. */

const Title = ({ id, lang }: { id: VehicleId; lang: Lang }) => {
  const [brand, ...model] = vehicleById(id, lang).name.split(" ");
  return <h2 id={`${id}-titre`} className="display-xl"><span className="block">{brand}</span> {model.join("\u00A0")}</h2>;
};

const Book = ({ id, lang }: { id: VehicleId; lang: Lang }) => (
  <ButtonLink href={`/reservation?vehicule=${id}`} variant="snow">{pick(lang)("Réserver", "Book")} {withArticle(id, lang)}</ButtonLink>
);

/** Classe S : une affiche. La voiture sort du noir, son nom posé sur le capot ; puis on monte, et elle repart. */
export function ClasseS({ lang }: { lang: Lang }) {
  return (
    <section id="classe-s" aria-labelledby="classe-s-titre" data-own-actions className="bg-laque text-neige">
      <div className="berline">
        <div className="berline-name"><Title id="classe-s" lang={lang} /></div>
        <p className="berline-text lead text-neige/80">{newClasseS(lang)}</p>
        <div className="berline-book"><Book id="classe-s" lang={lang} /></div>
        <div data-reveal className="berline-car">
          <Zoom lang={lang} name="s-face" focus="50% 0%" soft sizes="(max-width: 1023px) 100vw, 50vw" className="h-full" photoClassName="berline-photo" />
        </div>
      </div>
      <div className="wrap berline-pair">
        <Zoom lang={lang} name="s-interieur-arriere" focus="50% 52%" sizes="46vw" />
        <Zoom lang={lang} name="s-route" focus="50% 26%" sizes="46vw" />
      </div>
    </section>
  );
}

/** Classe V : la nuit dans l'habitacle. Le plafond s'allume quand on arrive dessous, puis on voit le salon et la route. */
export function ClasseV({ lang }: { lang: Lang }) {
  return (
    <section id="classe-v" aria-labelledby="classe-v-titre" data-own-actions className="van bg-laque text-neige">
      <StarryCeiling auto className="van-open" />
      <div className="van-text">
        <Title id="classe-v" lang={lang} />
        <p className="lead mt-4 max-w-[26ch] text-neige/80">{typo(vehicleById("classe-v", lang).description)}</p>
        <div className="mt-8"><Book id="classe-v" lang={lang} /></div>
      </div>
      <Zoom lang={lang} name="v-interieur-clair" sizes="(max-width: 1023px) 92vw, 38vw" className="van-inside" />
      <Zoom lang={lang} name="v-automne-face" focus="50% 78%" sizes="(max-width: 1023px) 92vw, 53vw" className="van-face" />
    </section>
  );
}

/** Sprinter : la route sur toute la largeur, qui sort du noir et y retourne ; puis tout le groupe assis. */
export function Sprinter({ lang }: { lang: Lang }) {
  return (
    <section id="sprinter" aria-labelledby="sprinter-titre" data-own-actions className="bg-laque text-neige">
      <div className="bus">
        <Zoom lang={lang} name="sprinter-prairie" focus="50% 62%" soft sizes="(max-width: 639px) 110vw, 100vw" className="bus-road" photoClassName="bus-photo" />
        <div className="wrap bus-text">
          <Title id="sprinter" lang={lang} />
          <p className="lead mt-4 max-w-[24ch] text-neige/80">{typo(vehicleById("sprinter", lang).description)}</p>
          <div className="mt-8"><Book id="sprinter" lang={lang} /></div>
        </div>
      </div>
      <div className="wrap">
        <Zoom lang={lang} name="sprinter-interieur" focus="50% 52%" sizes="92vw" className="bus-inside" />
      </div>
    </section>
  );
}

function Access({ lang, name, title, focus }: { lang: Lang; name: PhotoName; title: string; focus: string }) {
  return (
    <figure>
      <Zoom lang={lang} name={name} focus={focus} sizes="(max-width: 767px) 92vw, (max-width: 1023px) 46vw, 31vw" className="aspect-[3/4]" />
      <figcaption className="lead mt-3">{title}</figcaption>
    </figure>
  );
}

/** Sprinter adapté : le nom, le bouton et les deux façons de monter à bord, d'un seul regard. */
export function Adapted({ lang }: { lang: Lang }) {
  return (
    <section id="pmr" aria-labelledby="pmr-titre" data-own-actions className="bg-laque text-neige">
      <div className="wrap adapted">
        <div className="adapted-text">
          <div>
            <Title id="pmr" lang={lang} />
            <p className="lead mt-4 max-w-[24ch] text-neige/80">{typo(vehicleById("pmr", lang).tagline)}</p>
          </div>
          <Book id="pmr" lang={lang} />
        </div>
        <Access lang={lang} name="pmr-rampe" title={pick(lang)("À l’arrière, la plateforme", "At the back, the lift")} focus="50% 58%" />
        <Access lang={lang} name="pmr-lateral" title={pick(lang)("Sur le côté, le marchepied", "At the side, the step")} focus="50% 60%" />
      </div>
    </section>
  );
}
