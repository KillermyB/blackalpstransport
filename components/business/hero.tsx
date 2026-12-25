import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./business.css";

/** Plein écran : la Classe S au bord du lac, et deux mots posés sur la route. */
export function BusinessHero() {
  return (
    <section className="biz-hero relative isolate flex flex-col justify-end overflow-hidden bg-laque text-neige">
      <div className="biz-hero-photo -z-10">
        <Photo
          name="s-lac"
          priority
          quality={82}
          sizes="(max-width: 1023px) 180vw, 100vw"
          className="h-full"
          imgClassName="object-[46%_50%]! lg:object-[50%_100%]!"
        />
        <div aria-hidden className="biz-hero-shade" />
      </div>
      <div className="wrap pb-10 pt-[46svh] lg:pb-12 lg:pt-40">
        <h1>
          <span className="biz-title">Chauffeur <span className="biz-title-end">privé</span></span>{" "}
          <span className="display-md mt-3 block lg:mt-4">pour vos déplacements d’affaires</span>
        </h1>
        <div className="mt-5 flex flex-col gap-x-12 gap-y-6 lg:mt-3 lg:flex-row lg:items-end lg:justify-between">
          <p className="lead max-w-[52ch] text-neige/85">En Valais et dans toute la Suisse, pour vous ou pour vos invités.</p>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">Réserver la Classe S</ButtonLink>
            <ButtonLink href="/reservation?type=mise-a-disposition&vehicule=classe-s" variant="ghost">Demander une journée</ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
