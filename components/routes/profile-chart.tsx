"use client";

import { memo, useMemo, useRef, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import { useLang } from "@/components/site/lang";
import { destinations, type Destination } from "@/lib/routes";
import {
  ALT_MAX, ALT_TICKS, VIEW_W, areaPath, describe, formatAlt, formatDuration, labelSizes, linePath, placeLabels, sample, type PlacedLabel,
} from "./geometry";
import { compareWithStart, stopNear, stops, type Passage } from "./trip";

/**
 * Mises en page des étiquettes, choisies par la largeur du graphique (requêtes de conteneur). La dernière sert
 * aux fenêtres basses d'ordinateur : profile.css la montre à la place des trois autres, et réduit le dessin d'autant.
 */
const layouts = [
  { size: labelSizes.small, show: "profile-tall @min-[34rem]:hidden" },
  { size: labelSizes.medium, show: "profile-tall hidden @min-[34rem]:block @min-[52rem]:hidden" },
  { size: labelSizes.large, show: "profile-tall hidden @min-[52rem]:block" },
  { size: labelSizes.low, show: "profile-low" },
];
/** Distance, en pixels, à laquelle le doigt attrape le point au lieu de le faire sauter. */
const GRAB = 32;
const pct = (alt: number) => (alt / ALT_MAX) * 100;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Altitude lue sur le tracé affiché, y compris pendant qu'il change de forme. */
export function altOnLine(alts: number[], f: number): number {
  const x = clamp(f) * (alts.length - 1);
  const i = Math.min(alts.length - 2, Math.floor(x));
  return alts[i] + (alts[i + 1] - alts[i]) * (x - i);
}

function Label({ l, here }: { l: PlacedLabel; here: boolean }) {
  const shift = l.align === "center" ? "-translate-x-1/2 text-center" : l.align === "end" ? "-translate-x-full text-right" : l.role === "origin" ? "translate-x-2.5" : "";
  return (
    <>
      {l.role === "stop" && (
        <span className="absolute w-px bg-neige/35" style={{ left: `${l.x}%`, bottom: `${pct(l.alt)}%`, height: l.lift - 3 }} />
      )}
      <span
        className={`absolute whitespace-nowrap text-[0.9375rem] leading-[19px] transition-colors duration-200 ${shift} ${l.role === "origin" ? "" : "profile-label"} ${here ? "text-neige" : "text-neige/75"}`}
        style={{ left: `${l.x}%`, bottom: `calc(${pct(l.alt)}% + ${l.lift}px)` }}
      >
        {l.text}
        <span className={`nums block ${here ? "" : "text-brume"}`}>{formatAlt(l.alt)}</span>
      </span>
    </>
  );
}

const Labels = memo(function Labels({ d, hereKm }: { d: Destination; hereKm?: number }) {
  const placed = useMemo(() => layouts.map((x) => placeLabels(d, x.size)), [d]);
  const here = hereKm === undefined ? -1 : (hereKm / d.km) * 100;
  return layouts.map((x, i) => (
    <div key={x.show} className={x.show}>
      {placed[i].map((l) => <Label key={l.x} l={l} here={Math.abs(l.x - here) < 0.01} />)}
    </div>
  ));
});

const silhouettes = destinations.map((d) => {
  const alts = sample(d);
  return { id: d.id, line: linePath(alts), area: areaPath(alts) };
});

/**
 * Le massif : les autres routes en filigrane, étirées à la largeur du dessin, derrière celle du trajet.
 * `peek` est la destination survolée dans la liste : sa crête se détache.
 */
const Massif = memo(function Massif({ id, peek }: { id: string; peek: string | null }) {
  return (
    <svg viewBox={`0 0 ${VIEW_W} ${ALT_MAX}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
      {silhouettes.map((s) => (
        <g key={s.id} className={`transition-opacity duration-500 ease-route ${s.id === id ? "opacity-0" : ""}`}>
          <path d={s.area} className="fill-neige/5" />
          <path d={s.line} fill="none" strokeWidth="1" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className={`transition-[stroke] duration-200 ease-route ${s.id === peek ? "stroke-neige/90 [stroke-width:2]" : "stroke-neige/15"}`} />
        </g>
      ))}
    </svg>
  );
});

type Props = {
  d: Destination;
  /** Altitudes affichées, et position sur la route, de 0 à 1 */
  alts: number[];
  f: number;
  now: Passage;
  changed: boolean;
  /** Destination survolée dans la liste */
  peek: string | null;
  chartRef: Ref<HTMLDivElement>;
  /** Suit le doigt, sans délai */
  onMove: (f: number) => void;
  /** Rejoint une position en glissant */
  onGlide: (f: number) => void;
};

/** Le profil et le point que l'on déplace dessus : à la souris, au doigt ou au clavier. */
export function ProfileChart({ d, alts, f, now, changed, peek, chartRef, onMove, onGlide }: Props) {
  const { lang, t } = useLang();
  const slider = useRef<HTMLInputElement>(null);
  const drag = useRef<{ id: number; x: number; offset: number; moving: boolean } | null>(null);
  const line = useMemo(() => linePath(alts), [alts]);
  const area = useMemo(() => areaPath(alts), [alts]);
  const bottom = `${pct(altOnLine(alts, f))}%`;

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    const box = e.currentTarget.getBoundingClientRect();
    const gap = f * box.width - (e.clientX - box.left);
    const held = Math.abs(gap) <= GRAB;
    const mouse = e.pointerType === "mouse";
    drag.current = { id: e.pointerId, x: e.clientX, offset: held ? gap : 0, moving: mouse };
    if (!mouse) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!held) onMove(clamp((e.clientX - box.left) / box.width));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    // Au doigt, le point ne part qu'avec un geste horizontal : faire défiler la page ne le déplace pas.
    if (!g.moving) {
      if (Math.abs(e.clientX - g.x) < 5) return;
      g.moving = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const box = e.currentTarget.getBoundingClientRect();
    onMove(clamp((e.clientX - box.left + g.offset) / box.width));
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId) return;
    drag.current = null;
    const box = e.currentTarget.getBoundingClientRect();
    const at = clamp((e.clientX - box.left + (g.moving ? g.offset : 0)) / box.width);
    // Lâché tout près d'un lieu nommé, le point s'y pose.
    const stop = stopNear(d, at * d.km, 14 / box.width);
    if (stop) onGlide(stop.km / d.km);
    else if (!g.moving) onGlide(at);
    slider.current?.focus({ preventScroll: true });
  };
  const cancel = () => { drag.current = null; };

  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const km = f * d.km;
    const step = Math.max(1, Math.round(d.km / 60));
    const places = stops(d).map((p) => p.km);
    const moves: Record<string, () => number> = {
      ArrowRight: () => km + step,
      ArrowUp: () => km + step,
      ArrowLeft: () => km - step,
      ArrowDown: () => km - step,
      PageUp: () => places.find((p) => p > km + 0.01) ?? d.km,
      PageDown: () => places.filter((p) => p < km - 0.01).at(-1) ?? 0,
      Home: () => 0,
      End: () => d.km,
    };
    const to = moves[e.key];
    if (!to) return;
    e.preventDefault();
    onMove(clamp(to() / d.km));
  };

  return (
    <div
      ref={chartRef}
      className="profile-chart relative -mt-3 cursor-ew-resize @min-[34rem]:mt-0 touch-pan-y touch-pinch-zoom select-none pt-[60px] [-webkit-touch-callout:none]"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
    >
      <div className="profile-frame relative h-[240px] @min-[34rem]:h-[280px] @min-[52rem]:h-[340px]">
        <div role="img" aria-label={describe(d, lang)} className="absolute inset-0">
          {ALT_TICKS.map((a) => (
            <div key={a} className="absolute inset-x-0 border-t border-neige/10" style={{ bottom: `${pct(a)}%` }}>
              <span className="nums absolute bottom-0.5 left-0 text-[0.9375rem] leading-5 text-brume">{formatAlt(a)}</span>
            </div>
          ))}
          <Massif id={d.id} peek={peek} />
          <svg viewBox={`0 0 ${VIEW_W} ${ALT_MAX}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <path d={area} className="fill-[color-mix(in_srgb,var(--color-ardoise)_65%,var(--color-laque))]" />
            <path d={line} fill="none" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-neige/45" />
          </svg>
          {/* La route déjà faite */}
          <div className="absolute inset-0" style={{ clipPath: `inset(-20px ${(100 - f * 100).toFixed(2)}% -20px -20px)` }}>
            <svg viewBox={`0 0 ${VIEW_W} ${ALT_MAX}`} preserveAspectRatio="none" className="h-full w-full overflow-visible">
              <path d={line} fill="none" strokeWidth="4" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-neige" />
            </svg>
          </div>
          <div key={d.id} className={changed ? "profile-labels" : ""}>
            <Labels d={d} hereKm={now.stop?.km} />
          </div>
        </div>

        <span aria-hidden="true" className="absolute bottom-0 w-px -translate-x-1/2 bg-neige/55" style={{ left: `${f * 100}%`, height: bottom }} />
        <span className="profile-handle absolute size-5 -translate-x-1/2 translate-y-1/2" style={{ left: `${f * 100}%`, bottom }}>
          <input
            ref={slider}
            type="range"
            min={0}
            max={d.km}
            step="any"
            value={f * d.km}
            autoComplete="off"
            aria-label={t(`Position sur la route de Granges à ${d.name}`, `Position on the road from Granges to ${d.name}`)}
            aria-valuetext={t(
              `${now.place}, ${now.alt} mètres, kilomètre ${now.km} sur ${d.km}, ${now.minutes ? `environ ${formatDuration(now.minutes)} de route` : "départ"}. ${compareWithStart(d, now.alt)}.`,
              `${now.place}, ${now.alt} metres, kilometre ${now.km} of ${d.km}, ${now.minutes ? `about ${formatDuration(now.minutes)} on the road` : "start"}. ${compareWithStart(d, now.alt, "en")}.`,
            )}
            onKeyDown={keys}
            onChange={(e) => onMove(clamp(Number(e.currentTarget.value) / d.km))}
            className="pointer-events-none absolute inset-0 m-0 h-full w-full appearance-none opacity-0"
          />
        </span>
      </div>
      <div aria-hidden="true" className="profile-axis nums flex justify-between border-t border-neige/20 pt-2 text-[0.9375rem] text-brume">
        <span>0</span>
        <span>{d.km}&nbsp;km</span>
      </div>
    </div>
  );
}
