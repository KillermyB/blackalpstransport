"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { pick, type Lang } from "@/lib/i18n";
import { reviewsIn } from "@/lib/reviews";
import { Quote } from "./quote";
import "./reel.css";

/** Le temps de lire un avis avant le suivant. */
const READ = 5200;

/**
 * Les avis défilent tout seuls, l'un après l'autre. Ils attendent sous la souris ou le clavier, et s'arrêtent pour de bon
 * dès qu'on les fait défiler soi-même. Sans JavaScript, ou en mouvement réduit, la rangée se fait glisser à la main.
 * `wide` : la page Avis, plusieurs avis de front ; sinon un seul à la fois.
 */
export function Reel({ lang, wide = false, short = false }: { lang: Lang; wide?: boolean; short?: boolean }) {
  const t = pick(lang);
  const list = reviewsIn(lang);
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const [auto, setAuto] = useState(true);
  const [edge, setEdge] = useState({ start: true, end: false });

  const go = (way: 1 | -1, loop = false) => {
    const el = rail.current!;
    const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    const last = el.scrollWidth - el.clientWidth - 4;
    const left = loop && el.scrollLeft >= last ? 0 : (Math.round(el.scrollLeft / step) + way) * step;
    el.scrollTo({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  useEffect(() => {
    const el = rail.current!;
    const read = () => setEdge((was) => {
      const start = el.scrollLeft < 4;
      const end = el.scrollLeft > el.scrollWidth - el.clientWidth - 4;
      return was.start === start && was.end === end ? was : { start, end };
    });
    read();
    const size = new ResizeObserver(read);
    size.observe(el);
    el.addEventListener("scroll", read, { passive: true });
    return () => {
      size.disconnect();
      el.removeEventListener("scroll", read);
    };
  }, []);

  useEffect(() => {
    if (!auto || list.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let seen = false;
    const watch = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }, { threshold: 0.6 });
    watch.observe(rail.current!);
    const timer = setInterval(() => {
      if (seen && !document.hidden && !root.current!.matches(":hover, :focus-within")) go(1, true);
    }, READ);
    return () => {
      watch.disconnect();
      clearInterval(timer);
    };
  }, [auto, list.length]);

  const stop = () => setAuto(false);
  const press = (way: 1 | -1) => () => {
    stop();
    go(way);
  };
  return (
    <div ref={root} className="reel" data-wide={wide || undefined}>
      <ul ref={rail} className="reel-rail" tabIndex={0} aria-label={t("Avis de nos clients", "Reviews from our clients")} onPointerDown={stop} onWheel={(e) => Math.abs(e.deltaX) > Math.abs(e.deltaY) && stop()} onKeyDown={(e) => e.key.startsWith("Arrow") && stop()}>
        {list.map((r) => <li key={r.texte}><Quote lang={lang} review={r} size="display-md" short={short} /></li>)}
      </ul>
      {list.length > 1 && (
        <div className="reel-steps">
          <button type="button" onClick={press(-1)} aria-disabled={edge.start} aria-label={t("Avis précédent", "Previous review")}><ArrowLeft aria-hidden size={22} strokeWidth={1.5} /></button>
          <button type="button" onClick={press(1)} aria-disabled={edge.end} aria-label={t("Avis suivant", "Next review")}><ArrowRight aria-hidden size={22} strokeWidth={1.5} /></button>
        </div>
      )}
    </div>
  );
}
