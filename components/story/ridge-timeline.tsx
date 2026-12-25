import type { CSSProperties, ReactNode } from "react";
import { RIDGE_LINE } from "@/components/ui/ridge";
import "./story.css";

/**
 * Trois dates sur trois sommets de la crête (tracé de 1200 × 220).
 * `peak` : le sommet, `left` : bord gauche de la colonne, `text` : hauteur du texte dans la montagne (1 = pied de la crête).
 */
const dates: {
  peak: [number, number]; left: string; text: number; width: string; stretch: string; title: ReactNode; body: string;
}[] = [
  {
    peak: [280, 73], left: "var(--edge)", text: 1.02, width: "18cqw", stretch: "75%",
    title: (
      <>
        <span className="display-md mb-5 ml-[1.28cqw] block lg:ml-[0.48cqw] lg:mb-[1.6cqw]">Plus de </span>
        20<span className="display-md ml-3"> ans</span>
      </>
    ),
    body: "C’est l’expérience de mon père dans le métier.",
  },
  {
    peak: [693, 75], left: "36.5cqw", text: 1.02, width: "23cqw", stretch: "92%", title: "2014",
    body: "Mon père se met à son compte, puis renouvelle peu à peu la flotte avec des Mercedes.",
  },
  {
    peak: [902, 5], left: "62.6cqw", text: 0.72, width: "21cqw", stretch: "125%", title: "2026",
    body: "Je reprends l’activité. Elle s’appelle désormais Black Alps Transport.",
  },
];

/** Le bas de la page claire se découpe en montagne noire : la crête du logo, en grand. */
export function RidgeTimeline() {
  return (
    <section aria-labelledby="etapes-titre" className="overflow-hidden bg-neige">
      <div className="ridge-stage">
        <h2 id="etapes-titre" className="ridge-title display-lg px-(--edge) pb-6 pt-20">
          <span className="block max-w-[16ch]">Les grandes étapes de l’entreprise</span>
        </h2>
        <div className="relative">
        <div aria-hidden className="ridge-crest relative">
          <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-laque">
            <path d={`${RIDGE_LINE} L1200,221 L0,221 Z`} fill="currentColor" />
          </svg>
          {dates.map(({ peak: [x, y] }, i) => (
            <span
              key={x}
              className={`absolute -ml-[6px] -mt-[6px] size-3 rounded-full border-2 border-laque ${i === dates.length - 1 ? "bg-lueur" : "bg-neige"}`}
              style={{ left: `${x / 12}%`, top: `${y / 2.2}%` }}
            />
          ))}
        </div>
        <div className="bg-laque text-neige lg:h-28">
          <ol className="wrap space-y-14 pb-4 pt-10 lg:absolute lg:inset-x-0 lg:top-0 lg:m-0 lg:max-w-none lg:space-y-0 lg:p-0">
            {dates.map((d, i) => (
              <li
                key={d.body}
                className="ridge-date"
                data-reveal
                style={{ "--x": d.left, "--y": d.peak[1] / 220, "--t": d.text, "--w": d.width, "--reveal-delay": `${i * 140}ms` } as CSSProperties}
              >
                <h3 className="date-figure -ml-[0.04em] text-[32cqw] lg:text-[12cqw] lg:text-encre" style={{ fontStretch: d.stretch }}>{d.title}</h3>
                <p className="mt-6 max-w-[34ch] text-neige/85 lg:mt-0 lg:max-w-none">{d.body}</p>
              </li>
            ))}
          </ol>
        </div>
        </div>
      </div>
    </section>
  );
}
