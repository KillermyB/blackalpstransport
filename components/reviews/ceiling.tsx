import { stars } from "@/components/fleet/stars";
import { Photo } from "@/components/ui/photo";
import type { Lang } from "@/lib/i18n";

/** Un cinquième des points du plafond par étoile donnée, répartis sur toute la photo ; les plus vifs en plus gros. */
const fifths = [0, 1, 2, 3, 4].map((n) => {
  const mine = stars.filter((_, i) => i % 5 === n);
  const dots = (bright: boolean) => mine.filter((s) => s.power > 0.45 === bright).map((s) => `M${Math.round(s.x * 1086)} ${Math.round(s.y * 1448)}h0`).join("");
  return { small: dots(false), big: dots(true) };
});

/** Le plafond étoilé de la Classe V : chaque étoile de la note en allume une partie. */
export function Ceiling({ lang, note }: { lang: Lang; note: number }) {
  return (
    <div aria-hidden className="avis-sky">
      <div className="avis-sky-photo">
        <Photo lang={lang} name="v-ciel-etoile" alt="" focus="50% 0%" quality={82} priority sizes="(max-width: 1023px) 100vw, 50vw" imgClassName="grayscale" className="h-full w-full" />
        <span className="avis-sky-dusk" />
        <svg viewBox="0 0 1086 1448" fill="none" stroke="#fff" strokeLinecap="round">
          {fifths.map((d, i) => (
            <g key={i} data-lit={i < note || undefined}>
              <path d={d.small} strokeWidth={3.5} />
              <path d={d.big} strokeWidth={13} strokeOpacity={0.16} />
              <path d={d.big} strokeWidth={5.5} />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
