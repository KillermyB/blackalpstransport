"use client";

import { useEffect, useLayoutEffect, useRef, type ComponentProps } from "react";
import { useLang } from "@/components/site/lang";
import { RIDGE_LINE } from "@/components/ui/ridge";

/** Corps sous lequel la police se resserre avant de rapetisser, et corps du plus petit nom, en pixels. */
const READABLE = 38;
const SMALLEST = 17;

/** Lettres larges tant que le nom tient ; puis elles se resserrent, et ne rapetissent qu'en dernier. */
export function fitName(room: number, tall: number, wide: number, narrow: number): { size: number; stretch: number } {
  const size = Math.min(tall, room / wide);
  const read = Math.min(tall, READABLE);
  if (size >= read) return { size, stretch: 125 };
  if (room / narrow >= read) return { size: read, stretch: 100 + (25 * (room / read - narrow)) / (wide - narrow) };
  return { size: Math.max(SMALLEST, room / narrow), stretch: 100 };
}

type Props = { value: string; invalid: boolean } & Omit<ComponentProps<"input">, "value">;

/**
 * Le panneau du chauffeur : le nom s'y écrit en grand. C'est un vrai champ, avec son curseur,
 * son libellé et le remplissage automatique ; seule la taille des lettres est calculée.
 */
export function NameSign({ value, invalid, id, ...field }: Props) {
  const { t } = useLang();
  const input = useRef<HTMLInputElement>(null);
  const ghost = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const [el, copy] = [input.current, ghost.current];
    if (!el || !copy) return;
    const fit = () => {
      const width = (stretch: number) => { copy.style.fontStretch = `${stretch}%`; return copy.offsetWidth / 100; };
      // Un peu de place reste pour le curseur, après la dernière lettre.
      const { size, stretch } = fitName(el.clientWidth - 6, el.parentElement!.clientHeight / 1.28, width(125), width(100));
      el.style.fontSize = `${size}px`;
      el.style.fontStretch = `${stretch}%`;
    };
    fit();
    // Les largeurs ne sont justes qu'une fois la police chargée ; l'écran peut aussi tourner.
    void document.fonts?.ready.then(fit);
    const watch = new ResizeObserver(fit);
    watch.observe(el.parentElement!);
    return () => watch.disconnect();
  }, [value]);

  // Le curseur bat déjà : une lettre tapée sans avoir touché le panneau s'y écrit.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.length !== 1 || e.key === " " || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const at = document.activeElement;
      if (at && at !== document.body && !at.matches("h1, h2")) return;
      input.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <label htmlFor={id} data-empty={!value || undefined} data-invalid={invalid || undefined} className="name-sign">
      <span className="name-sign-head">
        {t("Nom et prénom", "Full name")}
        <svg viewBox="-6 -6 1212 220" aria-hidden="true" fill="none"><path d={RIDGE_LINE} stroke="currentColor" strokeWidth="1.5" strokeMiterlimit={8} vectorEffect="non-scaling-stroke" /></svg>
      </span>
      <span className="name-sign-room">
        <input
          ref={input} id={id} type="text" dir="auto" autoComplete="name" autoCapitalize="words" spellCheck={false} maxLength={100}
          value={value} aria-required aria-invalid={invalid || undefined} className="name-sign-text" {...field}
        />
        <span aria-hidden className="name-sign-ghost"><span ref={ghost} className="name-sign-text">{value}</span></span>
      </span>
    </label>
  );
}
