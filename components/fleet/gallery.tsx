"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { photo, type PhotoName } from "@/lib/media";

type Range = { first: number; last: number; start: boolean; end: boolean };

/**
 * Rail de photos à défilement natif. Sur ordinateur, chaque photo garde son
 * format d'origine ; sur téléphone, un cadre 4:5 laisse voir la suivante.
 */
export function Gallery({ photos, label, dark = false }: { photos: PhotoName[]; label: string; dark?: boolean }) {
  const rail = useRef<HTMLUListElement>(null);
  const [range, setRange] = useState<Range>({ first: 0, last: 0, start: true, end: false });

  const measure = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const seen = Array.from(el.children).flatMap((c, i) => {
      const r = c.getBoundingClientRect();
      const visible = Math.min(r.right, box.right) - Math.max(r.left, box.left);
      return visible > r.width * 0.9 ? [i] : [];
    });
    const first = seen[0] ?? 0;
    const last = seen[seen.length - 1] ?? first;
    const start = el.scrollLeft < 8;
    const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 8;
    setRange((r) => (r.first === first && r.last === last && r.start === start && r.end === end ? r : { first, last, start, end }));
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  const go = (dir: 1 | -1) => {
    const el = rail.current;
    if (!el) return;
    const pad = parseFloat(getComputedStyle(el).scrollPaddingLeft) || 0;
    const starts = Array.from(el.children, (c) => (c as HTMLElement).offsetLeft - pad);
    const target =
      dir === 1
        ? starts.find((x) => x > el.scrollLeft + 8)
        : [...starts].reverse().find((x) => x < el.scrollLeft - 8);
    if (target !== undefined) el.scrollTo({ left: target });
  };

  const fits = (range.start && range.end) || (range.first === 0 && range.last === photos.length - 1);
  const button = `inline-flex size-12 items-center justify-center rounded-control border transition-[border-color,opacity] duration-200 ease-route aria-disabled:cursor-default aria-disabled:opacity-35 ${
    dark ? "border-neige/30 [&:not([aria-disabled=true])]:hover:border-neige/70" : "border-encre/25 [&:not([aria-disabled=true])]:hover:border-encre/70"
  }`;
  const current = range.first === range.last ? `${range.first + 1}` : `${range.first + 1} à ${range.last + 1}`;

  return (
    <div role="group" aria-label={`Photos\u00A0: ${label}`}>
      <ul
        ref={rail}
        onScroll={measure}
        tabIndex={0}
        aria-label={`${photos.length} photos, défilement horizontal`}
        className="fleet-rail relative flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto lg:gap-4 [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((name) => {
          const p = photo(name);
          return (
            <li
              key={name}
              className="fleet-slide relative shrink-0 snap-start overflow-hidden rounded-card bg-ardoise"
              style={{ "--ratio": p.width / p.height } as React.CSSProperties}
            >
              <Image
                src={p.src}
                alt={p.alt}
                fill
                quality={82}
                sizes={p.width > p.height ? "(max-width: 767px) 84vw, 56rem" : "(max-width: 767px) 84vw, 32rem"}
                className="object-cover"
                style={{ objectPosition: p.focus }}
              />
            </li>
          );
        })}
      </ul>
      <div className={`wrap mt-5 flex items-center justify-between gap-6 ${fits ? "invisible" : ""}`}>
        <p className="nums" aria-live="polite">
          <span className="sr-only">Photo </span>
          {current} <span className={dark ? "text-brume" : "text-granit"}>sur {photos.length}</span>
        </p>
        <div className="flex gap-2">
          <button type="button" className={button} aria-disabled={range.start} onClick={() => go(-1)} aria-label="Photo précédente">
            <ArrowLeft aria-hidden size={20} strokeWidth={1.5} />
          </button>
          <button type="button" className={button} aria-disabled={range.end} onClick={() => go(1)} aria-label="Photo suivante">
            <ArrowRight aria-hidden size={20} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}
