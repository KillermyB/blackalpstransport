import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";
import { formatTime } from "@/components/booking/dates";
import { pick, type Lang } from "@/lib/i18n";
import { weddingDay } from "./schedule";
import "./events.css";

/** Les trois premiers départs de l'exemple, avec leur photo et leur retard en minutes sur le premier. */
const panels: { photo: PhotoName; focus: string; sizes: string; who: [fr: string, en: string]; after: number }[] = [
  { photo: "sprinter-soir", focus: "28% 62%", sizes: "31vw", who: ["Les invités, en Sprinter", "The guests, by Sprinter"], after: 0 },
  { photo: "s-porte-ouverte", focus: "55% 50%", sizes: "38vw", who: ["Les mariés, en Classe\u00A0S", "The couple, by S-Class"], after: 45 },
  { photo: "v-printemps", focus: "50% 62%", sizes: "25vw", who: ["La famille, en Classe\u00A0V", "The family, by V-Class"], after: 135 },
];

export function EventsHero({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section className="event-hero bg-laque text-neige">
      <div className="event-layout wrap">
        <h1 className="event-heading">{t("Transport pour mariages, fêtes et événements", "Transport for weddings, parties and events")}</h1>
        <div className="event-actions flex flex-wrap gap-3 max-md:[&>*]:grow">
          <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow">{t("Réserver une date", "Book a date")}</ButtonLink>
          <ButtonLink href="#horaire" variant="ghost">{t("Composer l’horaire", "Build the schedule")}</ButtonLink>
        </div>

        <ul aria-label={t("Exemple pour un mariage\u00A0: les premiers départs", "Example for a wedding: the first rides")} className="departures">
          {panels.map((p, i) => (
            <li key={p.photo} className="departure" style={{ "--t": p.after } as CSSProperties}>
              <Photo lang={lang} name={p.photo} focus={p.focus} priority={i < 2} sizes={`(max-width: 767px) 100vw, ${p.sizes}`} className="departure-photo" />
              <div aria-hidden className="departure-shade" />
              <div className="absolute inset-x-0 top-0 p-5 lg:p-6">
                <p className="departure-time nums">{formatTime(weddingDay[i].time, lang)}</p>
                <p className="mt-2 leading-snug">{t(...p.who)}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
