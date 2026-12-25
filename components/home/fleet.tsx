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
      <p className="mt-2 text-granit">{typo(v.capacity)}</p>
      <ButtonLink href={`/flotte#${id}`} variant="outline" className="mt-6">Voir {withArticle[id]}</ButtonLink>
    </div>
  );
}

/** Le plafond étoilé de la Classe V ouvre la flotte, les trois autres véhicules suivent sur une double page claire. */
export function Fleet() {
  const van = vehicleById("classe-v");
  return (
    <section aria-labelledby="flotte-titre" className="fleet">
      <article className="fleet-night bg-laque text-neige">
        <h2 id="flotte-titre" className="fleet-heading display-lg">Notre flotte Mercedes, de la berline au minibus</h2>
        <h3 className="fleet-van"><span className="sr-only">Mercedes </span>Classe V</h3>
        <Photo name="v-ciel-etoile" focus="50% 0%" quality={82} imgClassName="grayscale" sizes="100vw" className="fleet-sky" />
        <div className="fleet-van-text">
          <p className="text-neige/80">{typo(van.capacity)}</p>
          <ButtonLink href="/flotte#plafond" variant="snow">Allumer le plafond étoilé</ButtonLink>
        </div>
      </article>

      <div className="fleet-day bg-neige">
        <article className="fleet-s">
          <Photo name="s-porte-ouverte" focus="50% 58%" quality={82} sizes="(max-width: 767px) 100vw, 66vw" className="fleet-s-main" />
          <Card id="classe-s" className="fleet-s-text" />
        </article>

        <article data-reveal className="fleet-bus">
          <Photo name="sprinter-hiver" focus="50% 65%" quality={82} sizes="(max-width: 767px) 92vw, 60vw" className="fleet-bus-photo" />
          <Card id="sprinter" className="fleet-bus-text" />
        </article>

        <article data-reveal className="fleet-pmr">
          <Photo name="pmr-rampe" focus="40% 58%" quality={82} sizes="(max-width: 767px) 92vw, 32vw" className="fleet-pmr-photo rounded-card" />
          <Card id="pmr" className="fleet-pmr-text" />
        </article>
      </div>
    </section>
  );
}
