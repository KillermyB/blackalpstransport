import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";
import { formatTime } from "@/components/booking/dates";
import { ComposeLink } from "./compose-link";
import { weddingDay } from "./schedule";
import "./events.css";

/** Les trois premiers départs de l'exemple, avec leur photo et leur retard en minutes sur le premier. */
const panels: { photo: PhotoName; focus: string; sizes: string; who: string; after: number }[] = [
  { photo: "sprinter-soir", focus: "28% 62%", sizes: "31vw", who: "Les invités, en Sprinter", after: 0 },
  { photo: "s-porte-ouverte", focus: "55% 50%", sizes: "38vw", who: "Les mariés, en Classe\u00A0S", after: 45 },
  { photo: "v-printemps", focus: "50% 62%", sizes: "25vw", who: "La famille, en Classe\u00A0V", after: 135 },
];

export function EventsHero() {
  return (
    <section className="event-hero bg-laque text-neige">
      <div className="event-layout wrap">
        <h1 className="event-heading">Transport pour mariages, fêtes et événements</h1>
        <div className="event-intro">
          <p className="event-lead lead text-neige/80">Un ou plusieurs véhicules avec chauffeur en Valais, chacun à son heure.</p>
          <div className="event-actions flex shrink-0 flex-wrap gap-3 max-md:[&>*]:grow">
            <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow">Réserver une date</ButtonLink>
            <ComposeLink />
          </div>
        </div>

        <ul aria-label={"Exemple pour un mariage\u00A0: les premiers départs"} className="departures">
          {panels.map((p, i) => (
            <li key={p.photo} className="departure" style={{ "--t": p.after } as CSSProperties}>
              <Photo name={p.photo} focus={p.focus} priority={i < 2} sizes={`(max-width: 767px) 100vw, ${p.sizes}`} className="departure-photo" />
              <div aria-hidden className="departure-shade" />
              <div className="absolute inset-x-0 top-0 p-5 lg:p-6">
                <p className="departure-time nums">{formatTime(weddingDay[i].time)}</p>
                <p className="mt-2 leading-snug">{p.who}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
