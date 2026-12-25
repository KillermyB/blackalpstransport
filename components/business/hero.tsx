import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./business.css";

/** Plein écran : la Classe S au bord du lac, le titre posé sur la route. */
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
      <div className="wrap flex flex-col gap-x-12 gap-y-7 pb-10 pt-[46svh] lg:flex-row lg:items-end lg:justify-between lg:pb-14 lg:pt-40">
        <div>
          <h1 className="display-xl max-w-[25ch] lg:text-[clamp(2.5rem,4.5vw,4.25rem)]">
            Chauffeur privé pour vos déplacements d’affaires
          </h1>
          <p className="lead mt-4 max-w-[52ch] text-neige/85">En Valais et dans toute la Suisse, pour vous ou pour vos invités.</p>
        </div>
        <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:w-[17.5rem] lg:flex-col">
          <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">Réserver la Classe S</ButtonLink>
          <ButtonLink href="/reservation?type=mise-a-disposition&vehicule=classe-s" variant="ghost">Demander une journée</ButtonLink>
        </div>
      </div>
    </section>
  );
}
