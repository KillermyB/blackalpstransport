import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";
import "./story.css";

/** Le père : la photo part du bord gauche, sous le noir de la couverture. */
export function Father() {
  return (
    <section aria-labelledby="pere-titre" className="bleed-frame bg-neige">
      <div className="flex flex-col-reverse lg:grid lg:grid-cols-12">
        <figure className="lg:col-span-7">
          <Photo
            name="v-automne-profil"
            focus="50% 82%"
            sizes="(max-width: 1023px) 100vw, 59vw"
            className="aspect-square lg:aspect-[1/0.92]"
          />
          <figcaption className="small bleed-text pt-3 text-granit">
            Classe&nbsp;V parmi les feuilles d’automne.
          </figcaption>
        </figure>
        <div className="flex flex-col bleed-text gap-8 py-16 lg:col-span-5 lg:justify-between lg:pb-9 lg:pl-[clamp(2.5rem,5vw,6rem)]! lg:pt-20">
          <h2 id="pere-titre" className="display-lg max-w-[13ch] lg:text-[clamp(2.5rem,4.1vw,4.25rem)]">Mon père a plus de vingt ans de métier</h2>
          <div data-reveal className="max-w-[38ch]">
            <p>
              Il travaillait déjà dans le transport quand il s’est mis à son compte, en 2014. Au fil des années, il a
              renouvelé la flotte avec des véhicules haut de gamme.
            </p>
            <p className="mt-4">
              Nous roulons aujourd’hui en Mercedes&nbsp;: Classe&nbsp;S, Classe&nbsp;V, Sprinter et Sprinter adapté au
              fauteuil roulant.
            </p>
            <TextLink href="/flotte" className="mt-4">Voir la flotte</TextLink>
          </div>
        </div>
      </div>
    </section>
  );
}
