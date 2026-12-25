"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { photo, type PhotoName } from "@/lib/media";

const seasons: { label: string; photo: PhotoName; focus: string }[] = [
  { label: "Printemps", photo: "v-printemps", focus: "45% 84%" },
  { label: "Été", photo: "sprinter-foret", focus: "48% 100%" },
  { label: "Automne", photo: "v-automne", focus: "50% 72%" },
  { label: "Hiver", photo: "v-hiver", focus: "46% 84%" },
];

/** 0 printemps, 1 été, 2 automne, 3 hiver (saisons météorologiques). */
const seasonOf = (month: number) => (month <= 1 || month === 11 ? 3 : month <= 4 ? 0 : month <= 7 ? 1 : 2);

export function Seasons() {
  // Quatre bandes égales au chargement, puis la saison du moment s'ouvre.
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setActive((a) => a ?? seasonOf(new Date().getMonth())), 500);
    return () => clearTimeout(t);
  }, []);

  return (
    <div role="group" aria-label="Nos véhicules au fil des saisons" className="absolute inset-0">
      {seasons.map((s, i) => {
        const p = photo(s.photo);
        const small = active === null ? "25" : "var(--small)";
        const extra = active === null ? "0" : "(var(--big) - var(--small))";
        const left = `calc((${i} * ${small} + ${active !== null && i > active ? 1 : 0} * ${extra}) * 1cqw)`;
        const right = `calc((${i + 1} * ${small} + ${active !== null && i >= active ? 1 : 0} * ${extra}) * 1cqw)`;
        return (
          <button
            key={s.label}
            type="button"
            className="season"
            aria-pressed={active === i}
            onClick={() => setActive(i)}
            onFocus={() => setActive(i)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            style={{ "--left": left, "--right": right } as CSSProperties}
          >
            <span className="season-inner">
              <Image
                src={p.src}
                alt={p.alt}
                fill
                sizes="(max-width: 767px) 70vw, 42vw"
                quality={82}
                loading="eager"
                fetchPriority="high"
                className="object-cover"
                style={{ objectPosition: s.focus }}
              />
            </span>
            <span aria-hidden className="absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-laque/60 to-transparent" />
            <span className="season-label text-[0.9688rem] font-medium text-neige">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}
