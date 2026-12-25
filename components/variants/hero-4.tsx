import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";
import "./hero-4.css";

/** Un trajet dans l'ordre : la maison, le départ, la route, l'arrivée. */
const plates: { id: string; name: PhotoName; focus: string; sizes: string; caption: string; first?: boolean }[] = [
  { id: "home", name: "v-jardin", focus: "38% 52%", sizes: "(max-width: 767px) 34vw, 23vw", caption: "Au départ, dans la cour d’un jardin.", first: true },
  { id: "leave", name: "s-route", focus: "50% 78%", sizes: "(max-width: 767px) 1px, 15vw", caption: "La Classe S, face à la montagne." },
  { id: "road", name: "v-automne", focus: "50% 53%", sizes: "(max-width: 767px) 70vw, 33vw", caption: "Sur la route, une forêt d’automne.", first: true },
  { id: "arrival", name: "s-hotel", focus: "80% 50%", sizes: "(max-width: 767px) 1px, (max-width: 1023px) 34vw, 15vw", caption: "À l’arrivée, l’entrée d’un hôtel." },
];

/**
 * Double page d'un magazine photo : les deux lignes du titre sont décalées,
 * et les photos se logent dans les creux.
 */
export function Hero4() {
  return (
    <section className="h4 bg-neige text-encre">
      <div className="h4-page wrap">
        <h1 className="h4-title">
          <span className="h4-line">Chauffeur </span>
          <span className="h4-line">en&nbsp;Valais</span>
        </h1>
        {plates.map((p) => (
          <figure key={p.id} className={`h4-plate h4-${p.id}`}>
            <Photo name={p.name} focus={p.focus} sizes={p.sizes} quality={82} priority={p.first} className="h4-photo" />
            <figcaption className="h4-caption small text-granit">{p.caption}</figcaption>
          </figure>
        ))}
        <div className="h4-text">
          <p>Une entreprise familiale et une flotte Mercedes, de la berline au minibus de seize places.</p>
          <ButtonLink href="/reservation" variant="black" className="h4-book">Réserver un trajet</ButtonLink>
        </div>
      </div>
    </section>
  );
}
