import Link from "next/link";
import { bookingHref, typo, withArticle } from "@/components/fleet/details";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import "./fleet.css";

function Actions({ id, dark = false, more, className = "" }: { id: VehicleId; dark?: boolean; more?: string; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-6 gap-y-2 ${className}`}>
      <ButtonLink href={bookingHref(id)} variant={dark ? "snow" : "black"}>Réserver {withArticle[id]}</ButtonLink>
      <Link
        href={`/flotte#${id}`}
        className={`inline-flex min-h-11 items-center underline underline-offset-4 transition-colors duration-200 ${
          dark ? "decoration-neige/40 hover:decoration-neige" : "decoration-encre/30 hover:decoration-encre"
        }`}
      >
        {more ?? <>Voir en détail<span className="sr-only">&nbsp;: {vehicleById(id).name}</span></>}
      </Link>
    </div>
  );
}

/** Nom, usage et capacité d'un véhicule sur fond clair. */
function Intro({ id, className }: { id: VehicleId; className: string }) {
  const v = vehicleById(id);
  return (
    <div className={className}>
      <h3 className="display-lg">{v.name}</h3>
      <p className="lead mt-3 max-w-[26ch] text-granit">{typo(v.tagline)}</p>
      <p className="mt-3 font-medium">{typo(v.capacity)}</p>
    </div>
  );
}

const caption = "small mt-3 text-granit";

/** Le plafond étoilé de la Classe V ouvre la flotte, les trois autres véhicules suivent sur une double page claire. */
export function Fleet() {
  const van = vehicleById("classe-v");
  return (
    <section aria-labelledby="flotte-titre" className="fleet">
      <article className="fleet-night bg-laque text-neige">
        <h2 id="flotte-titre" className="fleet-heading display-lg">Notre flotte Mercedes, de la berline au minibus</h2>
        <h3 className="fleet-van"><span className="sr-only">Mercedes </span>Classe V</h3>
        <Photo name="v-ciel-etoile" focus="50% 0%" quality={82} sizes="100vw" className="fleet-sky" />
        <div className="fleet-van-text">
          <p className="lead max-w-[24ch]">{typo(van.tagline)}</p>
          <p className="max-w-[42ch] text-neige/80">
            {typo(van.description)} <span className="whitespace-nowrap font-medium text-neige">{typo(van.capacity)}.</span>
          </p>
          <Actions id="classe-v" dark more="Allumer le plafond étoilé" />
        </div>
      </article>

      <div className="fleet-day bg-neige">
        <article className="fleet-s">
          <figure className="fleet-s-main">
            <Photo name="s-porte-ouverte" focus="50% 58%" quality={82} sizes="(max-width: 767px) 100vw, 66vw" className="fleet-s-lake" />
            <figcaption className={caption}>La Classe S, porte arrière ouverte, montagnes en fond.</figcaption>
          </figure>
          <Intro id="classe-s" className="fleet-s-intro" />
          <Actions id="classe-s" className="fleet-s-actions" />
          <Photo name="s-interieur-arriere" focus="50% 62%" quality={82} sizes="(max-width: 767px) 36vw, 24vw" className="fleet-s-inner rounded-card" />
        </article>

        <article data-reveal className="fleet-bus">
          <figure>
            <Photo name="sprinter-coteaux" focus="50% 42%" quality={82} sizes="(max-width: 767px) 92vw, 60vw" className="fleet-bus-photo" />
            <figcaption className={caption}>Devant des vignes d’automne et des sommets.</figcaption>
          </figure>
          <div className="fleet-bus-text">
            <Intro id="sprinter" className="min-w-0" />
            <Actions id="sprinter" />
          </div>
        </article>

        <article data-reveal className="fleet-pmr">
          <Photo name="pmr-rampe" focus="40% 58%" quality={82} sizes="(max-width: 767px) 44vw, 32vw" className="fleet-pmr-photo rounded-card" />
          <Intro id="pmr" className="fleet-pmr-intro" />
          <Actions id="pmr" className="fleet-pmr-actions" />
        </article>
      </div>
    </section>
  );
}
