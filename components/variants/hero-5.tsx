"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { bookingHref, details, typo } from "@/components/fleet/details";
import { ButtonLink } from "@/components/ui/button";
import { fleet, type VehicleId } from "@/lib/fleet";
import { photo, type PhotoName } from "@/lib/media";
import "./hero-5.css";

/** Photos absentes du reste de la page d'accueil. */
const photos: Record<VehicleId, PhotoName> = {
  "classe-s": "s-face",
  "classe-v": "v-automne-face",
  sprinter: "sprinter-hiver",
  pmr: "pmr-exterieur",
};

/** `main` s'affiche partout, `more` seulement s'il y a la place. */
const vehicles = fleet.map((v) => ({
  id: v.id,
  name: v.name.replace("Mercedes ", ""),
  main: typo(v.capacity),
  more: v.id === "pmr" ? details.pmr.passengers.replace("7,", "7\u00A0passagers,") : typo(v.tagline),
}));

/**
 * Quatre noms en très grand, une photo. Les photos sont empilées dans l'ordre de la liste et
 * ouvertes jusqu'à la photo montrée : descendre la liste les fait monter, remonter les replie.
 */
export function Hero5() {
  const [active, setActive] = useState(0);
  // La photo montrée suit le nom choisi, mais seulement une fois l'image prête.
  const [shown, setShown] = useState(0);
  const [warm, setWarm] = useState(false);
  const wanted = useRef(0);
  const ready = useRef(new Set<number>());
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const list = useRef<HTMLFieldSetElement>(null);

  const select = (i: number) => {
    clearTimeout(rest.current);
    wanted.current = i;
    setActive(i);
    setWarm(true);
    if (ready.current.has(i)) setShown(i);
  };
  const onReady = (i: number) => {
    ready.current.add(i);
    if (wanted.current === i) setShown(i);
  };

  useEffect(() => {
    // Un nom touché avant que React soit prêt reste choisi.
    const early = [...list.current!.querySelectorAll("input")].findIndex((el) => el.checked);
    const sync = early > 0 ? requestAnimationFrame(() => select(early)) : 0;
    let idle: ReturnType<typeof setTimeout>;
    const onLoad = () => (idle = setTimeout(() => setWarm(true), 1200));
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
    return () => {
      cancelAnimationFrame(sync);
      clearTimeout(idle);
      clearTimeout(rest.current);
      window.removeEventListener("load", onLoad);
    };
  }, []);

  /** La souris doit ralentir sur un nom : traverser la liste pour aller au bouton ne change rien. */
  const onMove = (i: number) => (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || i === wanted.current) return;
    if (e.type !== "pointerenter" && Math.hypot(e.movementX, e.movementY) < 10) return;
    clearTimeout(rest.current);
    rest.current = setTimeout(() => select(i), 90);
  };

  return (
    <section className="h5 bg-laque text-neige" data-warm={warm || undefined}>
      <div className="h5-in">
        <h1 className="h5-title">
          Votre chauffeur privé en&nbsp;Valais. <span>Choisissez votre&nbsp;Mercedes.</span>
        </h1>

        <div className="h5-frame">
          {vehicles.map((v, i) => {
            const p = photo(photos[v.id]);
            return (
              <div key={v.id} className="h5-photo" data-vehicle={v.id} data-open={i <= shown || undefined} aria-hidden={i !== shown}>
                <Image
                  src={p.src}
                  alt={p.alt}
                  fill
                  sizes="(min-width: 1024px) 64vw, 100vw"
                  quality={82}
                  preload={i === 0}
                  fetchPriority={i === 0 ? "high" : "low"}
                  loading={i === 0 ? undefined : warm ? "eager" : "lazy"}
                  onLoad={() => onReady(i)}
                  onError={() => onReady(i)}
                />
              </div>
            );
          })}
        </div>

        <fieldset ref={list} className="h5-names">
          <legend className="sr-only">Choisir un véhicule</legend>
          {vehicles.map((v, i) => (
            <label key={v.id} className="h5-name" onPointerEnter={onMove(i)} onPointerMove={onMove(i)} onPointerLeave={() => clearTimeout(rest.current)}>
              <input
                type="radio"
                name="h5-vehicule"
                id={`h5-${v.id}`}
                value={v.id}
                checked={i === active}
                onChange={() => select(i)}
                autoComplete="off"
                aria-describedby={`h5-${v.id}-capacite`}
                className="h5-radio"
              />
              <span>{v.name}</span>
              <span aria-hidden className="h5-lit">{v.name}</span>
            </label>
          ))}
        </fieldset>

        <div className="h5-details">
          {vehicles.map((v) => (
            <div key={v.id} className="h5-detail" data-vehicle={v.id}>
              <p id={`h5-${v.id}-capacite`}>
                <span className="block">{v.main}</span>
                <span className="h5-more text-brume">{v.more}</span>
              </p>
              <ButtonLink href={bookingHref(v.id)}>
                <span>Réserver ce véhicule<span className="sr-only">{`\u00A0: ${v.name}`}</span></span>
              </ButtonLink>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
