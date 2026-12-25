"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { logoPaths } from "@/components/ui/logo";
import { FIRST, LAST, lightAt, LOGO_W, relayText } from "./relay-path";
import "./relay.css";

const logo = logoPaths.small;
/** La montagne sous la crête : elle continue jusqu'aux bords de l'écran, puis jusqu'au bas de la section. */
const mountain = `${logo.ridge}L691 150H9000V9000H-9000V150H-66Z`;

/**
 * Le passage de relais : on fait glisser la lumière du sommet de 2014 à celui de 2026, et l'entreprise
 * prend son nom. La crête et le nom forment le logo, en grand. Sans JavaScript, le dessin est déjà complet.
 */
export function Relay() {
  const [year, setYear] = useState(FIRST);
  /** Où est la lumière. null tant qu'elle n'a pas bougé : le départ est écrit dans la feuille de style. */
  const [light, setLight] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const run = useRef({ frame: 0, at: FIRST, to: FIRST, touched: false });
  const { x, y, done } = lightAt(light ?? FIRST);

  /** Amène la lumière à une année. Tout près, elle suit sans délai ; de loin, elle parcourt la crête. */
  const send = (to: number) => {
    const m = run.current;
    m.to = to;
    if (m.frame) return;
    if (Math.abs(to - m.at) < 0.8 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      m.at = to;
      return setLight(to);
    }
    let last = performance.now();
    const step = (now: number) => {
      m.at += (m.to - m.at) * (1 - Math.exp((last - now) / 90));
      last = now;
      if (Math.abs(m.to - m.at) < 0.02) m.at = m.to;
      setLight(m.at);
      m.frame = m.at === m.to ? 0 : requestAnimationFrame(step);
    };
    m.frame = requestAnimationFrame(step);
  };

  // Une seule fois, à l'arrivée sur la section : la lumière avance un peu et revient. Elle se déplace, donc.
  useEffect(() => {
    const m = run.current;
    let back = 0;
    const stop = () => {
      clearTimeout(back);
      cancelAnimationFrame(m.frame);
      m.frame = 0;
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return stop;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (m.touched) return;
        send(FIRST + 1.6);
        back = window.setTimeout(() => {
          if (m.touched) return;
          m.to = FIRST;
          if (!m.frame) send(FIRST);
        }, 650);
      },
      { threshold: 0.6 },
    );
    io.observe(root.current!);
    return () => {
      io.disconnect();
      stop();
    };
  }, []);

  const move = (to: number) => {
    run.current.touched = true;
    setYear(to);
    send(to);
  };
  /** Au clavier, d'année en année. */
  const onKeyDown = (e: KeyboardEvent) => {
    // Alt + flèche reste le retour du navigateur.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const now = Math.round(year);
    const to = { ArrowRight: now + 1, ArrowUp: now + 1, ArrowLeft: now - 1, ArrowDown: now - 1, PageUp: now + 4, PageDown: now - 4, Home: FIRST, End: LAST }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    move(Math.min(LAST, Math.max(FIRST, to)));
  };
  /** Lâchée tout près du sommet, la lumière finit la montée. */
  const settle = () => {
    if (year > LAST - 1.5) move(LAST);
  };

  const style = light === null ? undefined : ({ "--x": x, "--y": y, "--p": done } as CSSProperties);

  return (
    <section aria-labelledby="relais-titre" className="relay">
      <div className="wrap">
        <div className="relay-head">
          <h2 id="relais-titre" className="display-lg">De mon père à moi</h2>
          <label htmlFor="relais" className="relay-hint">Faites glisser la lumière jusqu’en&nbsp;2026.</label>
        </div>
        <div ref={root} className="relay-logo" style={style} data-done={light !== null && done === 1 ? "" : undefined}>
          <div className="relay-crest">
            <svg aria-hidden viewBox={`0 0 ${LOGO_W} 150`}>
              <path d={mountain} fill="var(--color-laque)" />
            </svg>
            <svg aria-hidden viewBox={`0 0 ${LOGO_W} 150`} className="relay-lit"><path d={logo.ridge} /></svg>
            <svg aria-hidden viewBox={`0 0 ${LOGO_W} 150`} className="relay-whole"><path d={logo.ridge} /></svg>
            <input
              id="relais" type="range" autoComplete="off" className="relay-range"
              min={FIRST} max={LAST} step="any" value={year} aria-valuetext={relayText(year)}
              onChange={(e) => move(Number(e.target.value))}
              onKeyDown={onKeyDown} onPointerUp={settle}
            />
            <span aria-hidden className="relay-light">
              <span className="relay-year nums" data-on={done > 0.16 && done < 0.9 ? "" : undefined}>{Math.floor(light ?? FIRST)}</span>
            </span>
          </div>
          <div aria-hidden className="relay-name">
            <svg viewBox={`0 143 ${LOGO_W} 140`} className="relay-name-wait"><path d={logo.name} /><path d={logo.transport} /></svg>
            <svg viewBox={`0 143 ${LOGO_W} 140`} className="relay-name-in"><path d={logo.name} /><path d={logo.transport} /></svg>
          </div>
          <ol className="relay-dates">
            <li>
              <h3 className="relay-figure relay-2014">2014</h3>
              <p>Mon père se met à son compte.</p>
            </li>
            <li>
              <h3 className="relay-figure relay-2026">2026</h3>
              <p>Je reprends l’entreprise. Elle s’appelle désormais Black&nbsp;Alps&nbsp;Transport.</p>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
