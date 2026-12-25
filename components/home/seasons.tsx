"use client";

import Image from "next/image";
import { useEffect, useState, type CSSProperties } from "react";
import { photo, type PhotoName } from "@/lib/media";

const seasons: { label: string; photo: PhotoName; x: number; y: number }[] = [
  { label: "Printemps", photo: "v-printemps", x: 45, y: 86 },
  { label: "Été", photo: "sprinter-foret", x: 48, y: 100 },
  { label: "Automne", photo: "v-automne", x: 50, y: 72 },
  { label: "Hiver", photo: "v-hiver", x: 46, y: 92 },
];

/** 0 printemps, 1 été, 2 automne, 3 hiver (saisons météorologiques). */
const seasonOf = (month: number) => (month <= 1 || month === 11 ? 3 : month <= 4 ? 0 : month <= 7 ? 1 : 2);

export function Seasons() {
  // Quatre bandes égales au chargement, puis la saison du moment s'ouvre.
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    // Pendant l'ouverture du site, la saison attend que le rideau soit levé.
    const wait = document.documentElement.classList.contains("intro") ? 1500 : 500;
    const t = setTimeout(() => setActive((a) => a ?? seasonOf(new Date().getMonth())), wait);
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
            aria-label={`${s.label}\u00A0: ${p.alt}`}
            onClick={() => setActive(i)}
            onFocus={() => setActive(i)}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            style={{ "--left": left, "--right": right } as CSSProperties}
          >
            <span className="season-inner">
              <Image
                src={p.src}
                alt=""
                fill
                sizes="(max-width: 767px) 60vw, 42vw"
                quality={75}
                loading="eager"
                fetchPriority="high"
                className="object-cover"
                style={{ objectPosition: `${s.x}% calc(${s.y}% - var(--lift))` }}
              />
            </span>
            <span aria-hidden className="season-scrim" />
            <span className="season-label text-[0.9688rem] font-medium text-neige">{s.label}</span>
          </button>
        );
      })}
    </div>
  );
}
