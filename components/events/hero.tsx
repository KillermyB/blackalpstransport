import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";
import { weddingDay } from "./schedule";
import "./events.css";

/** Les trois premiers départs de l'exemple, avec leur photo et leur retard en minutes sur le premier. */
const panels: { photo: PhotoName; focus: string; who: string; after: number }[] = [
  { photo: "sprinter-coteaux", focus: "50% 60%", who: "Les invités, en Sprinter", after: 0 },
  { photo: "s-porte-ouverte", focus: "55% 50%", who: "Les mariés, en Classe\u00A0S", after: 45 },
  { photo: "v-printemps", focus: "52% 70%", who: "Les témoins, en Classe\u00A0V", after: 135 },
];

export function EventsHero() {
  return (
    <section className="relative z-10 bg-laque text-neige max-md:overflow-x-clip max-md:pb-16">
      <div className="event-grid wrap pt-28 lg:pt-32">
        <div className="event-title">
          <h1 className="display-xl max-w-[24ch] lg:text-[clamp(2.75rem,4.7vw,4.5rem)]">Transport pour mariages, fêtes et événements</h1>
          <p className="lead mt-4 max-w-[46ch] text-neige/80">
            Un ou plusieurs véhicules avec chauffeur, en Valais et ailleurs, chacun à son heure.
          </p>
        </div>
        <div className="event-actions mt-6 flex gap-3 max-md:flex-wrap max-md:[&>*]:grow md:flex-col md:self-end">
          <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow">Réserver une date</ButtonLink>
          <ButtonLink href="/contact" variant="ghost">Décrire votre projet</ButtonLink>
        </div>

        <ul aria-label="Exemple pour un mariage : les premiers départs" className="departures mt-9 lg:mt-10">
          {panels.map((p, i) => (
            <li key={p.photo} className="departure relative" style={{ "--t": p.after } as CSSProperties}>
              <Photo
                name={p.photo}
                focus={p.focus}
                priority={i < 2}
                sizes="(max-width: 767px) 100vw, 40vw"
                className="aspect-[5/4] max-md:rounded-l-card md:aspect-auto md:h-[24rem] lg:h-[clamp(26rem,66svh,42rem)] md:rounded-card"
              />
              <div aria-hidden className="departure-shade max-md:rounded-tl-card md:rounded-t-card" />
              <div className="absolute inset-x-0 top-0 p-5 lg:p-6">
                <p className="display-lg nums whitespace-nowrap leading-none">{weddingDay[i].time}</p>
                <p className="mt-2 leading-snug">{p.who}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
