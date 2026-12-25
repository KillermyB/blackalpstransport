import Link from "next/link";
import type { ReactNode } from "react";
import { bookingHref, typo, withArticle } from "@/components/fleet/details";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import "./fleet.css";

function Text({ id, dark = false, className = "", big = false }: { id: VehicleId; dark?: boolean; big?: boolean; className?: string }) {
  const v = vehicleById(id);
  return (
    <div className={className}>
      <h3 className={big ? "display-xl" : "display-lg"}>{v.name}</h3>
      <p className={`lead mt-3 max-w-[32ch] ${dark ? "text-neige/80" : "text-granit"}`}>{typo(v.tagline)}</p>
      {big && <p className={`mt-4 max-w-[44ch] ${dark ? "text-neige/80" : "text-granit"}`}>{typo(v.description)}</p>}
      <p className="mt-4 font-medium">{typo(v.capacity)}</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
        <ButtonLink href={bookingHref(id)} variant={dark ? "snow" : "black"}>Réserver {withArticle[id]}</ButtonLink>
        <Link
          href={`/flotte#${id}`}
          aria-label={`Voir ${withArticle[id]} en détail`}
          className={`inline-flex min-h-11 items-center underline underline-offset-4 transition-colors duration-200 ${
            dark ? "decoration-neige/40 hover:decoration-neige" : "decoration-encre/30 hover:decoration-encre"
          }`}
        >
          Voir en détail
        </Link>
      </div>
    </div>
  );
}

/** Extérieur + intérieur : à faire glisser sur téléphone, posés dans la grille sur ordinateur. */
function Pair({ label, children }: { label: string; children: ReactNode }) {
  return <div tabIndex={0} role="group" aria-label={`Photos : ${label}`} className="fleet-pair">{children}</div>;
}

export function Fleet() {
  return (
    <section aria-labelledby="flotte-titre" className="bg-neige">
      <div className="wrap pb-[clamp(4.5rem,8vw,7.5rem)] pt-[clamp(4.5rem,9vw,8.5rem)]">
        <h2 id="flotte-titre" data-reveal className="display-xl max-w-[20ch]">
          Quatre Mercedes, de la berline au minibus de seize places
        </h2>

        <article data-reveal className="mt-10 grid gap-y-7 lg:mt-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-10">
          <Pair label="Mercedes Classe S">
            <Photo name="s-face" focus="50% 0%" quality={82} sizes="(max-width: 767px) 80vw, 50vw" className="aspect-[3/4] rounded-card lg:aspect-auto lg:min-h-[min(60vw,50rem)] lg:col-span-7 lg:row-span-2" />
            <Photo name="s-interieur-arriere" focus="50% 62%" quality={82} sizes="(max-width: 767px) 80vw, 32vw" className="aspect-[3/4] rounded-card lg:order-last lg:col-span-4 lg:col-start-9 lg:row-start-2 lg:aspect-auto lg:min-h-96" />
          </Pair>
          <Text id="classe-s" className="lg:col-span-4 lg:col-start-9 lg:row-start-1" />
        </article>
      </div>

      <article className="relative bg-laque text-neige">
        <Photo
          name="v-ciel-etoile"
          focus="50% 20%"
          quality={82}
          sizes="(max-width: 1023px) 100vw, 55vw"
          className="aspect-[3/4] sm:aspect-square lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[54%]"
        />
        <div data-reveal className="wrap flex flex-col gap-10 py-12 lg:min-h-[min(72vw,68rem)] lg:justify-between lg:py-20">
          <div className="lg:w-[42%]">
            <Text id="classe-v" dark big />
          </div>
          <Photo name="v-automne-face" focus="50% 70%" quality={82} sizes="(max-width: 1023px) 92vw, 28vw" className="aspect-[4/5] rounded-card sm:max-w-96 lg:w-[32%] lg:max-w-none" />
        </div>
      </article>

      <div className="wrap section-y grid gap-x-8 gap-y-16 lg:grid-cols-2 xl:gap-x-16">
        <article data-reveal className="fleet-duo">
          <Pair label="Mercedes Sprinter">
            <Photo name="sprinter-coteaux" quality={82} sizes="(max-width: 767px) 80vw, 46vw" className="fleet-duo-main aspect-[3/4] rounded-card" />
            <Photo name="sprinter-interieur" quality={82} sizes="(max-width: 767px) 80vw, 20vw" className="fleet-duo-inner aspect-[3/4] rounded-card" />
          </Pair>
          <Text id="sprinter" className="fleet-duo-text" />
        </article>
        <article data-reveal className="fleet-duo lg:mt-28">
          <Pair label="Sprinter adapté">
            <Photo name="pmr-rampe" quality={82} sizes="(max-width: 767px) 80vw, 46vw" className="fleet-duo-main aspect-[3/4] rounded-card" />
            <Photo name="pmr-exterieur" quality={82} sizes="(max-width: 767px) 80vw, 20vw" className="fleet-duo-inner aspect-[3/4] rounded-card" />
          </Pair>
          <Text id="pmr" className="fleet-duo-text" />
        </article>
      </div>
    </section>
  );
}
