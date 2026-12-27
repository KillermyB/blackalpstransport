"use client";

import { Check } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { fleet, shortName, vehicleById, type VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import { telHref, site } from "@/lib/site";
import { typo, withArticle } from "./details";
import "./stage.css";

const photos: Record<VehicleId, PhotoName> = {
  "classe-s": "s-lac",
  "classe-v": "v-automne",
  sprinter: "sprinter-hiver",
  pmr: "pmr-exterieur",
};

const numbers = Array.from({ length: vehicleById("sprinter").maxPassengers }, (_, i) => i + 1);
const adaptedMax = vehicleById("pmr").maxPassengers;

/** Le plus petit véhicule qui convient ; le Sprinter adapté dès qu'un fauteuil est à bord. */
const vehicleFor = (n: number, wheelchair: boolean): VehicleId =>
  wheelchair ? "pmr" : (fleet.find((v) => v.id !== "pmr" && n <= v.maxPassengers)?.id ?? "sprinter");

/** Bornes de chaque véhicule sur la règle, tirées des capacités. */
const ranges = fleet
  .filter((v) => v.id !== "pmr")
  .map((v, i, all) => ({ id: v.id, from: i ? all[i - 1].maxPassengers + 1 : 1, to: v.maxPassengers }));

/** Quatre passagers au départ : c'est la photo de ce véhicule qui se charge en premier. */
const START = 4;
const first = vehicleFor(START, false);

/** Ouverte avec un choix dans son adresse, la page ne montre pas d'abord l'exemple : le nombre et le véhicule attendent le script. */
const waitScript = `/[?&](personnes|fauteuil)=/.test(location.search)&&document.currentScript.parentNode.setAttribute("data-wait","")`;

type Group = { count: number; wheelchair: boolean; before?: number };

/** « /flotte?personnes=9 » ou « ?personnes=2&fauteuil=1 » ; une valeur hors bornes est ramenée dedans. */
function readGroup(search: string): Group {
  const q = new URLSearchParams(search);
  const wheelchair = q.get("fauteuil") === "1";
  const n = /^\d{1,3}$/.test(q.get("personnes") ?? "") ? Number(q.get("personnes")) : START;
  return { wheelchair, count: Math.min(wheelchair ? adaptedMax : numbers.length, Math.max(1, n)) };
}

const onBack = (update: () => void) => {
  window.addEventListener("popstate", update);
  return () => window.removeEventListener("popstate", update);
};

/** Ouverture de la page Flotte : on dit combien on est, le véhicule qui convient entre en scène. */
export function Stage() {
  // Au retour depuis la réservation, ou par un lien envoyé à quelqu'un, l'adresse redonne le choix.
  const search = useSyncExternalStore(onBack, () => location.search, () => "");
  const [chosen, setChosen] = useState<Group | null>(null);
  const { count, wheelchair } = chosen ?? readGroup(search);
  // Les trois autres photos se chargent quand on approche des commandes, avant même de choisir.
  const [warm, setWarm] = useState(false);
  const section = useRef<HTMLElement>(null);
  const frames = useRef<HTMLDivElement>(null);
  /** Véhicule dont la photo est à l'écran : l'ancienne reste en place tant que la nouvelle n'est pas arrivée. */
  const [pictured, setPictured] = useState(first);

  const id = vehicleFor(count, wheelchair);

  // Au doigt, rien ne s'approche : on touche et c'est déjà choisi. Les photos partent donc dès que la première est là.
  useEffect(() => {
    const img = frames.current?.querySelector("img");
    if (!img || !matchMedia("(hover: none)").matches) return;
    const go = () => setWarm(true);
    if (!img.complete) {
      img.addEventListener("load", go, { once: true });
      return () => img.removeEventListener("load", go);
    }
    const timer = setTimeout(go);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (section.current?.hasAttribute("data-wait")) section.current.setAttribute("data-wait", "photo");
  }, []);

  useEffect(() => {
    const img = frames.current?.querySelector<HTMLImageElement>(`[data-vehicle="${id}"] img`);
    if (!img) return;
    let stale = false;
    // Une photo qui ne viendra pas ne doit pas laisser celle d'un autre véhicule sous le nom.
    const show = () => {
      if (stale) return;
      setPictured(id);
      section.current?.removeAttribute("data-wait");
    };
    img.decode().then(show, show);
    return () => {
      stale = true;
    };
  }, [id, warm]);

  const vehicle = vehicleById(id);
  const range = wheelchair ? { from: 1, to: adaptedMax } : ranges.find((r) => r.id === id)!;
  const query = new URLSearchParams({ passagers: String(count), vehicule: id, ...(wheelchair ? { fauteuils: "1" } : {}) });
  const capacity = wheelchair
    ? `Jusqu’à ${adaptedMax}\u00A0passagers, selon les fauteuils à\u00A0bord`
    : typo(vehicle.capacity);

  const choose = (next: Group) => {
    setChosen(next);
    setWarm(true);
    try {
      const q = `?personnes=${next.count}${next.wheelchair ? "&fauteuil=1" : ""}`;
      window.history.replaceState(null, "", location.pathname + q + location.hash);
    } catch {
      // Safari limite le nombre d'écritures quand une flèche reste enfoncée : l'adresse attendra le prochain choix.
    }
  };

  return (
    <section ref={section} suppressHydrationWarning className="stage relative flex flex-col overflow-hidden bg-laque text-neige">
      <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: waitScript }} />
      <div ref={frames} className="stage-photos relative flex-1">
        {fleet.map((v) => {
          if (v.id !== id && !warm && v.id !== first) return null;
          return (
            <div key={v.id} aria-hidden={v.id !== id} className="stage-photo" data-vehicle={v.id} data-on={v.id === pictured || undefined}>
              <Photo
                name={photos[v.id]}
                sizes="100vw"
                quality={82}
                priority={v.id === first}
                focus="var(--focus)"
                className="h-full w-full"
              />
            </div>
          );
        })}
        <span aria-hidden className="stage-scrim" />
      </div>

      <div className="wrap relative pb-6 sm:pb-8" onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)}>
        <div className="stage-name">
          <div aria-hidden className="grid">
            {fleet.map((v) => (
              <span key={v.id} className="stage-title" data-vehicle={v.id} data-on={v.id === id || undefined}>
                {shortName(v.id)}
              </span>
            ))}
          </div>
          <div aria-hidden className="stage-line grid">
            {fleet.map((v) => (
              <p key={v.id} data-on={v.id === id || undefined}>
                <span className="block text-brume">{v.id === "pmr" ? `Jusqu’à ${adaptedMax}\u00A0passagers, selon les fauteuils à\u00A0bord` : typo(v.capacity)}</span>
              </p>
            ))}
          </div>
        </div>
        <p aria-live="polite" className="sr-only">
          {`Pour ${count} passager${count > 1 ? "s" : ""}\u00A0: ${vehicle.name}. ${capacity}.`}
        </p>

        <fieldset className="mt-5 min-w-0 sm:mt-7">
          <legend className="contents">
            <h1 className="display-md">Notre flotte Mercedes&nbsp;: combien serez-vous&nbsp;?</h1>
          </legend>
          <div className="stage-scale nums mt-3 sm:mt-4">
            {numbers.map((n) => {
              const off = wheelchair && n > adaptedMax;
              return (
                <label key={n} className="stage-digit" data-of={vehicleFor(n, wheelchair)} data-in={(n >= range.from && n <= range.to) || undefined} data-off={off || undefined}>
                  <input
                    type="radio"
                    name="passagers"
                    autoComplete="off"
                    value={n}
                    checked={n === count}
                    disabled={off}
                    onChange={() => choose({ count: n, wheelchair })}
                    aria-label={`${n} passager${n > 1 ? "s" : ""}`}
                    className="sr-only"
                  />
                  <span aria-hidden>{n}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-3 flex flex-wrap items-center gap-x-8 gap-y-3 sm:mt-5 sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-6">
            <label className="stage-check">
              <input
                type="checkbox"
                autoComplete="off"
                checked={wheelchair}
                // Décocher rend le nombre choisi avant, s’il avait fallu le réduire.
                onChange={() => choose(wheelchair ? { wheelchair: false, count: chosen?.before ?? count } : { wheelchair: true, count: Math.min(count, adaptedMax), before: count })}
                className="sr-only"
              />
              <span aria-hidden className="stage-box"><Check size={16} strokeWidth={2.25} /></span>
              Avec un fauteuil roulant à bord
            </label>
            {wheelchair && (
              <p className="small text-brume">
                Plus de {adaptedMax}&nbsp;passagers&nbsp;? <a href={telHref} className="nums inline-block py-2.5 text-neige underline underline-offset-4">{site.phone}</a>
              </p>
            )}
          </div>
          <div className="flex w-full sm:w-auto">
            <ButtonLink href={`/reservation?${query}`} variant="snow" className="nums grow">
              Réserver {withArticle[id]} pour {count}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
