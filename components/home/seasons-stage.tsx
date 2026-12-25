"use client";

import { useCallback, useEffect, useEffectEvent, useRef, type PointerEvent, type ReactNode } from "react";
import { RIDGE, front, nearest, order, ridge, seasonAt, wrap, type SeasonId } from "./seasons-year";

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const still = (ms: number) => new Promise((done) => setTimeout(done, ms));

/**
 * L'année que l'on traverse : un doigt sur la photo, ou les quatre boutons radio dessous.
 * La nouvelle saison passe la montagne en suivant la crête du logo. Sans JavaScript, les boutons
 * changent la photo d'un coup (voir seasons.css). Tout se dessine hors de React : une image par
 * geste, sans nouveau rendu.
 */
export function SeasonsStage({ open, names, children }: { open: SeasonId; names: Record<SeasonId, string>; children: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const pos = useRef(order.indexOf(open));
  const frame = useRef(0);
  const drag = useRef<{ id: number; x: number; from: number; moved: boolean; lastX: number; lastT: number; speed: number } | null>(null);
  const swallow = useRef(false);

  const radios = () => stage.current!.querySelectorAll<HTMLInputElement>("input");
  const photos = () => stage.current!.querySelectorAll<HTMLElement>(".seasons-photo");
  /** Les trois autres photos ne se chargent qu'une fois la section sous les yeux. */
  const warm = () => stage.current!.setAttribute("data-warm", "");

  const draw = useCallback((p: number) => {
    const el = stage.current;
    if (!el) return;
    pos.current = p;
    const under = Math.floor(p);
    const f = p - under;
    const over = wrap(under + 1);
    const { top, clip } = front(order[over], f);
    photos().forEach((photo, i) => {
      const arriving = i === over && f > 0;
      photo.style.visibility = arriving || i === wrap(under) ? "visible" : "hidden";
      photo.style.zIndex = arriving ? "1" : "0";
      photo.style.clipPath = arriving ? clip : "none";
    });
    const line = el.querySelector<SVGElement>(".seasons-ridge")!;
    line.style.visibility = f > 0 ? "visible" : "hidden";
    line.style.transform = `translateY(${(top / RIDGE) * 100}%)`;
    el.style.setProperty("--p", String(wrap(p)));
  }, []);

  const chosen = useCallback(() => [...radios()].findIndex((r) => r.checked), []);
  const check = useCallback((p: number) => { radios()[wrap(Math.round(p))].checked = true; }, []);

  /** Va jusqu'à une saison pleine. Un nouveau geste remplace toujours le mouvement en cours. */
  const travel = useCallback((to: number) => {
    cancelAnimationFrame(frame.current);
    const from = pos.current;
    if (from === to) return;
    if (calm()) return draw(to);
    const ms = 480 + 260 * Math.abs(to - from);
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / ms);
      draw(t === 1 ? to : from + (to - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, [draw]);

  const choose = async (i: number) => {
    warm();
    // Sur un réseau lent, la crête attend un peu la photo plutôt que de découvrir un cadre vide.
    const img = photos()[i].querySelector("img");
    if (img && !img.complete) await Promise.race([img.decode().catch(() => {}), still(1500)]);
    if (stage.current && chosen() === i && !drag.current) travel(nearest(pos.current, i));
  };

  useEffect(() => {
    const el = stage.current!;
    // Un choix fait avant l'hydratation est gardé ; sinon la saison du jour, si la page en cache en a une autre.
    const before = chosen();
    const start = order[before] === open ? order.indexOf(seasonAt(new Date())) : before;
    check(start);
    draw(start);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      warm();
      io.disconnect();
    }, { threshold: 0.2 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [check, chosen, draw, open]);

  // L'événement du navigateur, pas `onChange` : le glissement coche les boutons sans passer par React,
  // qui croirait ensuite l'ancien choix toujours coché et ne dirait rien.
  const onPick = useEffectEvent(() => void choose(chosen()));
  useEffect(() => {
    const el = stage.current!;
    const pick = () => onPick();
    el.addEventListener("change", pick);
    return () => el.removeEventListener("change", pick);
  }, []);

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary) return;
    cancelAnimationFrame(frame.current);
    drag.current = { id: e.pointerId, x: e.clientX, from: pos.current, moved: false, lastX: e.clientX, lastT: e.timeStamp, speed: 0 };
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved) {
      // Le relâchement ne doit pas compter comme un clic sur l'étiquette qui se trouve dessous.
      swallow.current = true;
      setTimeout(() => { swallow.current = false; });
    }
    const flick = d.moved && e.timeStamp - d.lastT < 80 ? Math.max(-0.5, Math.min(0.5, d.speed * 140)) : 0;
    // Un simple appui pendant le mouvement ne change pas le choix en cours.
    const to = d.moved ? Math.round(pos.current + flick) : nearest(pos.current, chosen());
    check(to);
    travel(to);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (d?.id !== e.pointerId) return;
    // Souris relâchée hors du cadre : le geste est fini.
    if (!e.buttons) return up(e);
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 6) return;
      d.moved = true;
      d.x = e.clientX;
      warm();
      stage.current!.setPointerCapture(e.pointerId);
    }
    // Une saison par quart de largeur : le repère de l'année reste sous le doigt.
    const quarter = stage.current!.querySelector(".seasons-mark")!.getBoundingClientRect().width;
    d.speed = (e.clientX - d.lastX) / quarter / Math.max(1, e.timeStamp - d.lastT);
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;
    draw(d.from + (e.clientX - d.x) / quarter);
    check(pos.current);
  };

  return (
    <div
      ref={stage}
      className="seasons-stage"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onDragStart={(e) => e.preventDefault()}
      onClickCapture={(e) => {
        if (!swallow.current) return;
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <div className="seasons-frame">
        {children}
        <svg className="seasons-ridge" style={{ height: `${RIDGE}%` }} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={ridge.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <fieldset className="seasons-axis">
        <legend className="sr-only">Saison</legend>
        <span className="seasons-mark" aria-hidden="true" />
        <span className="seasons-mark seasons-mark-next" aria-hidden="true" />
        {order.map((id) => (
          <label key={id} className="seasons-name">
            <input
              type="radio" name="saison" value={id} data-pick={id} defaultChecked={id === open} autoComplete="off"
              aria-describedby={`saison-${id}`}
            />
            {names[id]}
          </label>
        ))}
      </fieldset>
    </div>
  );
}
