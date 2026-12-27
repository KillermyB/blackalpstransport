import { Photo } from "@/components/ui/photo";
import "./contact.css";

/** Entre l'ouverture et la carte, sans quitter la nuit : la photo sort du noir et y retourne. */
export function Granges() {
  return (
    <section className="granges bg-laque text-neige">
      <Photo name="v-montagnes" focus="50% 64%" sizes="(max-width: 1023px) 100vw, 68vw" className="granges-photo" />
      <div className="wrap granges-words">
        <div data-reveal>
          <h2 className="display-lg">Nous sommes <br className="max-sm:hidden" />à&nbsp;Granges</h2>
          <p className="mt-5 max-w-[34ch] text-neige/80">
            Le village est dans la plaine du Rhône, entre Sierre et Sion. Nous roulons en Valais, dans toute la Suisse et
            à l’étranger.
          </p>
        </div>
      </div>
    </section>
  );
}
