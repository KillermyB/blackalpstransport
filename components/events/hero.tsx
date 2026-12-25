import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";
import { formatTime } from "@/components/booking/dates";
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
          <h1 className="event-heading">Transport pour mariages, fêtes et événements</h1>
          <div className="mt-5 flex flex-col gap-x-12 gap-y-6 md:flex-row md:items-end md:justify-between">
            <p className="lead max-w-[42ch] text-neige/80">
              Un ou plusieurs véhicules avec chauffeur, en Valais et ailleurs, chacun à son heure.
            </p>
            <div className="flex shrink-0 flex-wrap gap-3 max-md:[&>*]:grow">
              <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow">Réserver une date</ButtonLink>
              <ButtonLink href="#horaire" variant="ghost">Composer l’horaire</ButtonLink>
            </div>
          </div>
        </div>

        <ul aria-label={"Exemple pour un mariage\u00A0: les premiers départs"} className="departures mt-9 lg:mt-10">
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
