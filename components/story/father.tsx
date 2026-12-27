import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";
import "./story.css";

/** Le père : la même nuit que la couverture. La photo tient le bord gauche et se fond dans le noir partout ailleurs. */
export function Father() {
  return (
    <section aria-labelledby="pere-titre" className="bleed-frame bg-laque text-neige">
      <div className="flex flex-col-reverse pb-6 lg:grid lg:grid-cols-12 lg:pb-14">
        <figure className="lg:col-span-7">
          <Photo
            name="v-fleurs"
            focus="50% 62%"
            sizes="(max-width: 1023px) 100vw, 59vw"
            className="father-photo"
          />
        </figure>
        <div className="flex flex-col bleed-text gap-8 pb-6 pt-10 lg:col-span-5 lg:justify-center lg:gap-10 lg:py-24 lg:pl-[clamp(1rem,2vw,3rem)]!">
          <h2 id="pere-titre" className="display-lg max-w-[13ch] lg:text-[clamp(2.5rem,4.1vw,4.25rem)]">Mon père a plus de vingt ans de métier</h2>
          <div data-reveal className="max-w-[38ch] text-neige/80">
            <p>
              Il travaillait déjà dans le transport avant d’avoir sa propre entreprise. Au fil des années, il a
              renouvelé la flotte avec des véhicules haut de gamme.
            </p>
            <TextLink href="/flotte" className="mt-4 text-neige">Voir la flotte</TextLink>
          </div>
        </div>
      </div>
    </section>
  );
}
