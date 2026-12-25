"use client";

import { ArrowRight, Play, Square } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ShareLink } from "@/components/service/share-link";
import { ButtonLink } from "@/components/ui/button";
import { destinations, origin, type Destination } from "@/lib/routes";
import { formatAlt, formatDuration, highest, sample } from "./geometry";
import { ProfileChart, altOnLine } from "./profile-chart";
import { compareWithStart, kmAt, minutesAt, passage } from "./trip";
import "./profile.css";

const profiles = new Map(destinations.map((d) => [d.id, sample(d)]));
const altsOf = (d: Destination) => profiles.get(d.id)!;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const bookingHref = (d: Destination) =>
  `/reservation?depart=${encodeURIComponent(origin.name)}&arrivee=${encodeURIComponent(d.name)}`;

/** Chaque destination a son adresse, `/#trajet-zermatt` : on peut l'envoyer, et la retrouver au retour. */
const anchor = (d: Destination) => `trajet-${d.id}`;
const fromHash = () => destinations.find((d) => `#${anchor(d)}` === location.hash);

/** Ce qui est dessiné : la forme du profil et la position sur la route, de 0 (Granges) à 1 (arrivée). */
type View = { alts: number[]; f: number };

function Figure({ term, value, total }: { term: string; value: string; total: string }) {
  return (
    <div className="flex min-w-[6.75rem] flex-col @min-[52rem]:min-w-[7.75rem]">
      <dt className="small text-brume">{term}</dt>
      <dd className="nums">
        <span className="block whitespace-nowrap text-[clamp(1.625rem,1.2rem+1.4vw,2.25rem)] font-[340] leading-[1.2] tracking-[-0.02em] [font-stretch:110%]">{value}</span>
        <span className="small block whitespace-nowrap text-brume">{total}</span>
      </dd>
    </div>
  );
}

/** Signature du site : la route du trajet choisi, que l'on parcourt du doigt, l'altitude sous les yeux. */
export function ProfileExplorer() {
  const [d, setD] = useState(destinations[0]);
  // Rendu du serveur, et état sans JavaScript : le trajet est fait, le point est à l'arrivée.
  const [view, setView] = useState<View>(() => ({ alts: altsOf(destinations[0]), f: 1 }));
  const [changed, setChanged] = useState(false);
  const [playing, setPlaying] = useState(false);
  /** Destination survolée à la souris : sa crête se détache dans le massif. */
  const [peek, setPeek] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const chart = useRef<HTMLDivElement>(null);
  const live = useRef(view);
  const frame = useRef(0);
  /** Vrai dès que le visiteur a touché à quelque chose : plus rien ne démarre tout seul. */
  const touched = useRef(false);

  const show = useCallback((next: View) => {
    live.current = next;
    setView(next);
  }, []);

  /** Une seule horloge pour tous les mouvements : le dernier geste remplace toujours le précédent. */
  const run = useCallback((ms: number, at: (t: number) => View, done?: () => void) => {
    cancelAnimationFrame(frame.current);
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / ms);
      show(at(t));
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else done?.();
    };
    frame.current = requestAnimationFrame(tick);
  }, [show]);

  const glide = useCallback((to: Destination, f: number, ms: number) => {
    setPlaying(false);
    const from = live.current;
    const alts = altsOf(to);
    if (calm()) {
      cancelAnimationFrame(frame.current);
      return show({ alts, f });
    }
    run(ms, (t) => {
      if (t === 1) return { alts, f };
      const eased = 1 - (1 - t) ** 4;
      return {
        alts: from.alts === alts ? alts : alts.map((a, i) => from.alts[i] + (a - from.alts[i]) * eased),
        f: from.f + (f - from.f) * eased,
      };
    });
  }, [run, show]);

  /** Fait la route au rythme réel : le point ralentit en montagne, et un long trajet dure plus longtemps. */
  const drive = useCallback((to: Destination) => {
    const alts = altsOf(to);
    const begin = live.current.f < 0.995 ? live.current.f * to.km : 0;
    const past = minutesAt(to, begin);
    const left = to.minutes - past;
    setPlaying(true);
    run(500 + left * 26, (t) => ({ alts, f: t === 1 ? 1 : kmAt(to, past + left * t) / to.km }), () => setPlaying(false));
  }, [run]);

  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  }, []);

  // La première fois que le profil arrive à l'écran, le trajet se fait une fois depuis Granges.
  useEffect(() => {
    const el = chart.current;
    if (!el || calm() || !("IntersectionObserver" in window)) return;
    let ready = false;
    const io = new IntersectionObserver(([entry]) => {
      if (touched.current) return io.disconnect();
      if (!ready) {
        // Déjà visible, ou déjà dépassé (retour en arrière) : on laisse l'arrivée affichée.
        if (entry.isIntersecting || entry.boundingClientRect.top < 0) return io.disconnect();
        ready = true;
        show({ ...live.current, f: 0 });
      } else if (entry.intersectionRatio >= 0.7) {
        io.disconnect();
        drive(destinations[0]);
      }
    }, { threshold: [0, 0.7] });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [drive, show]);

  const select = useCallback((next: Destination) => {
    touched.current = true;
    setD(next);
    setChanged(true);
    glide(next, 1, 700);
    // Sur mobile, ramène l'élément choisi au centre de la bande sans faire défiler la page.
    const row = list.current;
    const item = row?.querySelector(`[value="${next.id}"]`)?.closest("label");
    if (!row || !item || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" });
  }, [glide]);

  // Un lien reçu, un retour en arrière ou une adresse modifiée à la main montrent la bonne route.
  useEffect(() => {
    const read = () => {
      const next = fromHash();
      if (next) select(next);
    };
    const first = requestAnimationFrame(read);
    addEventListener("hashchange", read);
    return () => {
      cancelAnimationFrame(first);
      removeEventListener("hashchange", read);
    };
  }, [select]);

  const choose = (next: Destination) => {
    select(next);
    // L'adresse suit le choix sans empiler d'étapes : « Retour » quitte bien la page.
    history.replaceState(null, "", `#${anchor(next)}`);
  };
  const move = (f: number) => {
    touched.current = true;
    stop();
    show({ alts: altsOf(d), f });
  };

  const now = passage(d, view.f * d.km);
  // Pendant que la crête change de forme, le chiffre suit le tracé affiché.
  const alt = view.alts === altsOf(d) ? now.alt : Math.round(altOnLine(view.alts, view.f) / 10) * 10;
  const arrived = view.f === 1;
  const plays = ["Arrêter", "Continuer la route", "Faire la route depuis Granges"];
  const play = plays[playing ? 0 : view.f > 0 && !arrived ? 1 : 2];
  const top = highest(d);

  return (
    <section aria-labelledby="trajets-titre" className="relative overflow-x-clip bg-laque pb-[clamp(4.5rem,9vw,8.5rem)] pt-[clamp(4rem,6vw,6rem)] text-neige">
      {destinations.map((x) => <span key={x.id} id={anchor(x)} className="absolute top-0 scroll-mt-16" />)}
      <div className="wrap">
        <div data-reveal>
          <h2 id="trajets-titre" className="display-lg">Distances et durées depuis Granges</h2>
          <p className="lead mt-4 max-w-[60ch] max-lg:text-balance text-neige/80">
            Choisissez une destination, puis faites glisser le point le long de la route.
          </p>
        </div>

        <div className="mt-8 grid gap-x-14 gap-y-7 max-sm:gap-y-3 lg:mt-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] xl:gap-x-20">
          <fieldset className="profile-choice min-w-0">
            <legend className="sr-only">Destination au départ de Granges</legend>
            <div
              ref={list}
              className="profile-tabs relative -mx-[clamp(1.25rem,4vw,4rem)] flex overflow-x-auto overscroll-x-contain px-[clamp(1.25rem,4vw,4rem)] max-lg:gap-x-6 lg:mx-0 lg:block lg:overflow-visible lg:border-t lg:border-neige/15 lg:px-0"
            >
              {destinations.map((x) => (
                <label
                  key={x.id}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setPeek(x.id)}
                  onPointerLeave={() => setPeek(null)}
                  className="group relative flex min-h-12 shrink-0 cursor-pointer items-center justify-between gap-4 whitespace-nowrap border-b-2 border-transparent text-brume transition-colors duration-200 ease-route hover:text-neige has-checked:border-neige forced-colors:has-checked:underline has-checked:text-neige has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-neige lg:border-b lg:border-neige/15 lg:has-checked:border-neige/15 lg:has-focus-visible:outline-offset-2"
                >
                  <input
                    type="radio"
                    name="trajet"
                    value={x.id}
                    checked={x.id === d.id}
                    autoComplete="off"
                    onChange={() => choose(x)}
                    className="absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none opacity-0"
                  />
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="hidden size-2 rounded-full bg-neige/20 transition-colors duration-200 group-has-checked:bg-neige lg:block" />
                    {x.name}
                  </span>
                  <span aria-hidden="true" className="nums small hidden lg:block">{formatDuration(x.minutes)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="@container min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            {/* L'altimètre : lu à voix haute par le curseur, donc muet ici. */}
            <p className="profile-place">{arrived && d.onward ? `${now.place}, ${d.onward}` : now.place}</p>
            <div className="flex flex-col gap-x-8 gap-y-4 @min-[38rem]:flex-row @min-[38rem]:items-end @min-[38rem]:justify-between">
              <div>
                <p className="nums profile-alt">
                  {alt}<span className="profile-unit">&nbsp;m</span>
                </p>
                <p className="mt-1 text-brume">{compareWithStart(d, alt)}</p>
              </div>
              <dl className="flex gap-x-6 @min-[52rem]:gap-x-10">
                <Figure term="Durée" value={formatDuration(now.minutes)} total={arrived ? "depuis Granges" : `sur ${formatDuration(d.minutes)}`} />
                <Figure term="Distance" value={`${now.km}\u00A0km`} total={arrived ? "de route" : `sur ${d.km}\u00A0km`} />
              </dl>
            </div>

            <ProfileChart
              d={d} alts={view.alts} f={view.f} now={now} changed={changed} peek={peek} chartRef={chart}
              onMove={move}
              onGlide={(f) => { touched.current = true; glide(d, f, 260); }}
            />

            <div className="profile-play mt-3 flex flex-wrap items-center gap-x-8">
              <button
                type="button"
                onClick={() => { touched.current = true; if (playing) stop(); else drive(d); }}
                className="-ml-1 inline-flex min-h-11 items-center gap-2.5 rounded-control px-1 font-medium underline decoration-neige/35 underline-offset-[6px] transition-colors duration-200 ease-route hover:decoration-neige motion-reduce:hidden"
              >
                {playing ? <Square aria-hidden size={16} strokeWidth={1.5} /> : <Play aria-hidden size={16} strokeWidth={1.5} />}
                {/* Les trois libellés occupent la même place : la page ne bouge pas quand la route démarre. */}
                <span className="grid text-left">
                  {plays.map((label) => (
                    <span key={label} aria-hidden={label !== play} className={`col-start-1 row-start-1 ${label === play ? "" : "invisible"}`}>{label}</span>
                  ))}
                </span>
              </button>
              <ShareLink
                path={`/#${anchor(d)}`}
                title={`De Granges à ${d.name}, Black Alps Transport`}
                text={`De Granges à ${d.name}\u00A0: ${d.km}\u00A0km, ${formatDuration(d.minutes)} de route.`}
              >
                Envoyer ce trajet
              </ShareLink>
            </div>

            <div className="mt-6 grid items-end gap-x-12 gap-y-6 border-t border-neige/15 pt-6 @min-[40rem]:grid-cols-[minmax(0,1fr)_auto]">
              <div className="grid">
                {/* Toutes les notes occupent la même case : changer de destination ne déplace rien. */}
                {destinations.map((x) => (
                  <p key={x.id} aria-hidden={x.id !== d.id} className={`col-start-1 row-start-1 max-w-[46ch] ${x.id === d.id ? "" : "invisible"}`}>{x.note}</p>
                ))}
              </div>
              <ButtonLink href={bookingHref(d)} className="justify-self-start">
                Réserver ce trajet <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
              </ButtonLink>
            </div>
            <p aria-live="polite" className="sr-only">
              {changed && `${d.name}\u00A0: ${d.km} kilomètres, ${formatDuration(d.minutes)}, point le plus haut ${top.alt} mètres.`}
            </p>
          </div>

          <div className="small max-w-[60ch] text-brume max-sm:mt-4 lg:col-start-1 lg:row-start-2 lg:self-end">
            <p className="max-[24rem]:min-h-[3em]">Point le plus haut&nbsp;: {top.label ?? origin.name}, {formatAlt(top.alt)}.</p>
            <p className="mt-2">En filigrane, les autres routes, ramenées à la même largeur.</p>
            <p className="mt-2">Distances et durées indicatives, sans trafic. Profils et temps de passage simplifiés.</p>
          </div>
        </div>
        <noscript>
          <style>{".profile-choice,.profile-play{display:none}"}</style>
          <ul className="mt-12 grid gap-x-14 border-t border-neige/15 sm:grid-cols-2">
            {destinations.map((x) => (
              <li key={x.id} className="border-b border-neige/15">
                <a href={bookingHref(x)} className="nums flex min-h-12 items-center justify-between gap-4">
                  {x.name} <span className="text-brume">{x.km}&nbsp;km, {formatDuration(x.minutes)}</span>
                </a>
              </li>
            ))}
          </ul>
        </noscript>
      </div>
    </section>
  );
}
