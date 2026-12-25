import { typo, withArticle } from "@/components/fleet/details";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import "./fleet.css";

/** Nom et capacité d'un véhicule, et un seul lien vers sa présentation. */
function Card({ id, className }: { id: VehicleId; className: string }) {
  const v = vehicleById(id);
  return (
    <div className={className}>
      <h3 className="display-lg">{v.name}</h3>
      <p className="mt-2 text-brume">{typo(v.capacity)}</p>
      <ButtonLink href={`/flotte#${id}`} variant="ghost" className="mt-6">Voir {withArticle[id]}</ButtonLink>
    </div>
  );
}

/** Une seule nuit : le bas de la photo de la Classe V se fond dans le noir, et les trois autres véhicules suivent sans changer de fond. */
export function Fleet() {
  const van = vehicleById("classe-v");
  return (
    <section aria-labelledby="flotte-titre" className="fleet bg-laque text-neige">
      <article className="fleet-van">
        <h2 id="flotte-titre" className="fleet-heading display-lg">Notre flotte Mercedes, de la berline au minibus</h2>
        <h3 className="fleet-van-name"><span className="sr-only">Mercedes </span>Classe V</h3>
        <Photo name="v-ciel-etoile" focus="50% 0%" quality={82} imgClassName="grayscale" sizes="100vw" className="fleet-sky" />
        <div className="fleet-van-text">
          <p className="text-neige/80">{typo(van.capacity)}</p>
          <ButtonLink href="/flotte#plafond" variant="snow">Allumer le plafond étoilé</ButtonLink>
        </div>
      </article>

      <div className="fleet-others wrap">
        <article data-reveal className="fleet-s">
          <Photo name="s-porte-ouverte" focus="50% 62%" quality={82} sizes="(max-width: 767px) 92vw, 60vw" className="fleet-photo rounded-card" />
          <Card id="classe-s" className="fleet-text" />
        </article>
        <article data-reveal className="fleet-bus">
          <Photo name="sprinter-hiver" focus="50% 65%" quality={82} sizes="(max-width: 767px) 92vw, 52vw" className="fleet-photo rounded-card" />
          <Card id="sprinter" className="fleet-text" />
        </article>
        <article data-reveal className="fleet-pmr">
          <Photo name="pmr-rampe" focus="40% 62%" quality={82} sizes="(max-width: 767px) 92vw, 36vw" className="fleet-photo rounded-card" />
          <Card id="pmr" className="fleet-text" />
        </article>
      </div>
    </section>
  );
}
