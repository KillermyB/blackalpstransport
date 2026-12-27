"use client";

import { useEffect, useRef } from "react";
import { useLang } from "@/components/site/lang";
import { logoPaths } from "@/components/ui/logo";
import { LAST, rollOf, runOf, tens, units, yearAt } from "./relay-count";
import "./relay.css";

const logo = logoPaths.small;
/** La montagne sous la crête : sur un écran large, d'autres sommets, plus bas, la prolongent de chaque côté. */
const mountain = `${logo.ridge}L691 150L786 92L828 104L934 178L1052 118L1180 196L1330 140L1500 210H9000V9000H-9000V200L-560 150L-420 204L-318 128L-270 138L-176 84L-66 150Z`;

/** Les quatre chiffres. Deux fois dans l'affiche : noirs derrière la montagne, blancs découpés dans la montagne. */
function Count() {
  return (
    <div className="relay-count nums">
      <span className="relay-pair"><i><b>2</b></i><i><b>0</b></i></span>
      <span className="relay-pair">
        <i><span className="relay-roll relay-tens">{tens.map((n) => <b key={n}>{n}</b>)}</span></i>
        <i><span className="relay-roll relay-units">{units.map((n, i) => <b key={i}>{n}</b>)}</span></i>
      </span>
    </div>
  );
}

/**
 * Le passage de relais : un compteur de voiture roule de 2014 à 2026 pendant que la montagne du logo monte
 * devant lui et l'inverse, du jour à la nuit. À l'arrivée, le nom s'allume : la crête et lui forment le logo.
 * Le défilement de la page mène tout. Sans JavaScript ou sans animation, le dessin est déjà à l'arrivée.
 */
export function Relay() {
  const { t } = useLang();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const peaks = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Lus une fois : quand on quitte la page, une dernière image peut encore être peinte alors que les refs sont vides.
    const [outer, inner, crest] = [track.current!, stage.current!, peaks.current!];
    const rolls = (name: string) => [...inner.querySelectorAll<HTMLElement>(name)];
    const [tensAt, unitsAt] = [rolls(".relay-tens"), rolls(".relay-units")];
    let frame = 0;
    let shown = 0;
    // Chaque valeur est posée sur le seul élément qui s'en sert : le reste de l'affiche n'est pas recalculé.
    const paint = () => {
      frame = 0;
      const run = runOf(-outer.getBoundingClientRect().top, outer.offsetHeight - inner.offsetHeight);
      crest.style.setProperty("--run", run.toFixed(4));
      inner.toggleAttribute("data-moving", run > 0);
      const year = yearAt(run);
      if (year === shown) return;
      shown = year;
      const roll = rollOf(year);
      for (const el of tensAt) el.style.setProperty("--at", String(roll.tens));
      for (const el of unitsAt) el.style.setProperty("--at", String(roll.units));
      inner.toggleAttribute("data-done", year === LAST);
    };
    const ask = () => { frame ||= requestAnimationFrame(paint); };
    // Rien à suivre tant que la section est loin de l'écran.
    const io = new IntersectionObserver(([entry]) => {
      ask();
      if (entry.isIntersecting) addEventListener("scroll", ask, { passive: true });
      else removeEventListener("scroll", ask);
    }, { rootMargin: "100% 0px" });
    io.observe(outer);
    addEventListener("resize", ask);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, []);

  return (
    <section aria-labelledby="relais-titre" className="relay">
      <h2 id="relais-titre" className="wrap display-lg">{t("De mon père à moi", "From my father to me")}</h2>
      <div ref={track} className="relay-track">
        <div ref={stage} className="relay-stage">
          <div className="wrap">
            <div className="relay-scene">
              <div className="relay-poster">
                <div aria-hidden><Count /></div>
                <div ref={peaks} aria-hidden className="relay-mountain">
                  <svg viewBox="0 0 663.4 283">
                    <path d={mountain} fill="var(--color-laque)" />
                    <g className="relay-name"><path d={logo.name} /><path d={logo.transport} /></g>
                  </svg>
                  <div className="relay-night"><Count /></div>
                </div>
                <ol className="relay-dates">
                  <li className="relay-2014">
                    <h3>2014</h3>
                    <p>{t("Mon père se met à son compte.", "My father sets up on his own.")}</p>
                  </li>
                  <li className="relay-2026">
                    <h3>2026</h3>
                    <p>{t("Je prends la suite. L’entreprise devient", "I take over. The business becomes")} <span className="whitespace-nowrap">Black Alps Transport.</span></p>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
