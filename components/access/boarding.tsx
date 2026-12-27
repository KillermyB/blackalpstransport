"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLang } from "@/components/site/lang";
import { Lift } from "@/components/access/lift";

/** `time` : durée du geste. Avec les pauses, les trois tiennent en moins de cinq secondes. */
const steps: { text: [fr: string, en: string]; time: number }[] = [
  { text: ["La plateforme descend jusqu’au sol.", "The lift comes down to the ground."], time: 1200 },
  { text: ["Vous avancez dessus avec votre fauteuil.", "You roll onto it in your wheelchair."], time: 1800 },
  { text: ["Elle vous monte au niveau du plancher.", "It raises you to floor level."], time: 1200 },
];
const PAUSE = 200;
const CUT = 140;

/** Une seule scène : la plateforme descend, vous avancez, elle monte. Toucher une phrase rejoue son geste. */
export function Boarding() {
  const { t } = useLang();
  // null : rien n'a encore bougé. Sans script ou sans animation, la scène montre alors la fin (access.css).
  const [step, setStep] = useState<number | null>(null);
  /** La phrase allumée, et la scène effacée le temps de revenir au départ d'un geste. */
  const [current, setCurrent] = useState(0);
  const [cut, setCut] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const later = (ms: number, run: () => void) => void timers.current.push(window.setTimeout(run, ms));

  /** La scène s'efface, revient au départ du geste, puis le rejoue. */
  const replay = (n: number) => {
    stop();
    setCurrent(n);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(n);
    setCut(true);
    later(CUT, () => setStep(n - 1));
    later(CUT + 60, () => setCut(false));
    later(CUT + 260, () => setStep(n));
  };

  // La scène commence quand on la voit en entier, avec le début des phrases, une seule fois.
  useEffect(() => {
    const el = stage.current;
    if (!el || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Page très agrandie : la scène peut dépasser l'écran, les deux tiers de la fenêtre suffisent.
    const enough = Math.min(0.9, (0.66 * window.innerHeight) / el.offsetHeight);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      // Une phrase a déjà été touchée : la scène suit son choix.
      if (timers.current.length) return;
      let at = 350;
      steps.forEach(({ time }, i) => {
        later(at, () => {
          setStep(i + 1);
          setCurrent(i + 1);
        });
        at += time + PAUSE;
      });
    }, { rootMargin: "-12% 0px -14%", threshold: enough });
    io.observe(el);
    return () => {
      io.disconnect();
      stop();
    };
  }, []);

  const time = current ? steps[current - 1].time : 0;

  return (
    <section data-cut={cut || undefined} className="overflow-hidden bg-laque text-neige" style={{ "--time": `${time}ms` } as CSSProperties}>
      <div className="wrap grid gap-x-12 gap-y-4 pt-[clamp(4rem,7vw,7rem)] lg:grid-cols-12 lg:items-end">
        <h2 className="display-xl max-w-[12ch] lg:col-span-7">{t("Comment monter à bord", "How to get on board")}</h2>
        <p className="lead max-w-[34ch] text-neige/80 lg:col-span-5">{t("À l’arrière, avec une plateforme homologuée pour les fauteuils roulants.", "At the back, on a certified wheelchair lift.")}</p>
      </div>
      <div ref={stage} data-step={step ?? undefined} className="lift mt-8 lg:mt-10">
        <div className="lift-ground sm:wrap"><Lift /></div>
      </div>
      <ol className="wrap grid pb-14 md:grid-cols-3 md:gap-x-8 md:pb-[clamp(3rem,6vw,6rem)]">
        {steps.map(({ text }, i) => (
          <li key={i}>
            <button
              type="button"
              onClick={() => replay(i + 1)}
              aria-current={current === i + 1 ? "step" : undefined}
              className="lift-line"
            >
              <span aria-hidden className="nums">{i + 1}</span>
              <span className="max-w-[19ch]">{t(...text)}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
