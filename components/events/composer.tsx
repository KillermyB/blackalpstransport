"use client";

import { ArrowRight, ArrowUpRight, Check, Copy, Minus, Plus, Printer, X } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { fromZurich } from "@/components/booking/dates";
import { usePrintSheet } from "@/components/business/print-sheet";
import { Button, ButtonLink } from "@/components/ui/button";
import { bookingConfig } from "@/lib/booking/config";
import { pickupIssue } from "@/lib/pickup";
import { site, telHref } from "@/lib/site";
import { RunSheet } from "./run-sheet";
import {
  dayOf, isNextDay, MAX_ROWS, nextDayLabel, nextRow, occasionById, occasions, readRows, reservation, scheduleMessage, scheduleWhatsapp, shiftRows,
  shortName, sortRows, summary, TEXT_MAX, vehicleChoices, vehiclesOf,
  type Departure, type OccasionId,
} from "./schedule";

type Days = Partial<Record<OccasionId, Departure[]>>;
type State = { occasion: OccasionId; days: Days; date: string; people: string };

const start: State = { occasion: "mariage", days: {}, date: "", people: "" };
const KEY = "black-alps-horaire";
const hours = Array.from({ length: 24 }, (_, h) => (h + 5) % 24);
const quarters = ["00", "15", "30", "45"];
const quiet = "min-h-11 text-granit underline decoration-current/40 underline-offset-[6px] transition-colors duration-200 hover:text-encre";

function load(): State {
  try {
    const raw = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<Record<keyof State, unknown>> | null;
    if (!raw) return start;
    const days: Days = {};
    for (const o of occasions) {
      const rows = readRows((raw.days as Record<string, unknown> | undefined)?.[o.id]);
      if (rows) days[o.id] = rows.map((r) => ({ ...r, id: `${o.id}-${r.id}` }));
    }
    return {
      occasion: occasions.find((o) => o.id === raw.occasion)?.id ?? start.occasion,
      days,
      date: /^\d{4}-\d{2}-\d{2}$/.test(String(raw.date)) ? String(raw.date) : "",
      people: /^\d{1,3}$/.test(String(raw.people)) ? String(raw.people) : "",
    };
  } catch {
    return start;
  }
}

const noSubscription = () => () => {};
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** L'horaire commencé est gardé le temps de l'onglet : il est encore là au retour de la réservation. */
export function Composer() {
  const active = useSyncExternalStore(noSubscription, () => true, () => false);
  return <Board key={active ? "actif" : "serveur"} active={active} />;
}

function Board({ active }: { active: boolean }) {
  const [state, setState] = useState<State>(() => (active ? load() : start));
  const [now, setNow] = useState<number | null>(() => (active ? Date.now() : null));
  const id = useId();
  const list = useRef<HTMLOListElement>(null);
  /** Position des lignes avant un changement d'ordre, et l'élément qui doit garder le focus. */
  const before = useRef<{ tops: Map<string, number>; focus?: string } | null>(null);
  const added = useRef(0);
  /** L'horaire d'avant un retrait ou un retour à l'exemple, tant que rien d'autre n'a changé. */
  const [undo, setUndo] = useState<{ said: string; days: Days } | null>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const { print, sheet } = usePrintSheet("A4");

  const { occasion, date, people } = state;
  const rows = state.days[occasion] ?? occasionById(occasion).rows;
  const edited = !!state.days[occasion];
  const plan = { occasion, rows, date, people };

  useEffect(() => {
    if (!active || state === start) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [active, state]);

  /** `focus` : l'identifiant de l'élément à retrouver une fois la liste réordonnée. */
  const update = (next: Departure[], focus?: string) => {
    const tops = new Map(Array.from(list.current?.children ?? [], (li) => [(li as HTMLElement).id, (li as HTMLElement).offsetTop]));
    before.current = { tops, focus };
    setUndo(null);
    setState((s) => ({ ...s, days: { ...s.days, [s.occasion]: next } }));
  };
  const edit = (row: Departure, patch: Partial<Departure>, focus?: string) => {
    const next = rows.map((r) => (r.id === row.id ? { ...r, ...patch } : r));
    update(patch.time ? sortRows(next) : next, focus);
  };

  useBeforePaint(() => {
    const was = before.current;
    before.current = null;
    if (!was || !list.current) return;
    // Avant l'animation : elle fausserait la position lue.
    const target = was.focus ? document.getElementById(was.focus) : null;
    if (target) {
      if (target !== document.activeElement) target.focus({ preventScroll: true });
      // Une heure changée peut envoyer la ligne loin de là : on la suit.
      const { top, bottom } = target.getBoundingClientRect();
      if (top < 96 || bottom > window.innerHeight - 88) target.scrollIntoView({ block: "center" });
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      for (const li of list.current.children as HTMLCollectionOf<HTMLElement>) {
        const top = was.tops.get(li.id);
        if (top !== undefined && top !== li.offsetTop)
          li.animate([{ transform: `translateY(${top - li.offsetTop}px)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
  }, [rows]);

  const add = () => {
    const row = nextRow(rows, `ajout-${now}-${added.current++}`);
    update(sortRows([...rows, row]), `${row.id}-vers`);
  };
  const remove = (i: number) => {
    const next = rows.filter((_, k) => k !== i);
    update(next, next.length > 1 ? `${next[Math.min(i, next.length - 1)].id}-retirer` : `${id}-ajouter`);
    setUndo({ said: "Départ retiré.", days: state.days });
  };
  const reset = () => {
    setUndo({ said: "Votre horaire est remplacé par l’exemple.", days: state.days });
    flushSync(() => setState((s) => ({ ...s, days: { ...s.days, [s.occasion]: undefined } })));
    document.getElementById(`${id}-ajouter`)?.focus({ preventScroll: true });
  };
  const restore = () => {
    if (undo) setState((s) => ({ ...s, days: undo.days }));
    setUndo(null);
    document.getElementById(`${id}-ajouter`)?.focus({ preventScroll: true });
  };
  const [earlier, later] = [shiftRows(rows, -15), shiftRows(rows, 15)];

  const online = reservation(plan);
  const whatsapp = scheduleWhatsapp(plan);
  /** Le premier départ du véhicule réservé en ligne. */
  const own = rows.find((r) => r.vehicle === online.vehicle)!;
  const ms = date ? fromZurich(dayOf(date, own.time), own.time) : null;
  const issue = ms !== null && now ? pickupIssue({ ms, date: dayOf(date, own.time), time: own.time, eve: false }, now) : null;
  const group = Number(people);
  const several = vehiclesOf(rows).length > 1;

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(scheduleMessage(plan));
      setCopy("copied");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopy("idle"), 4000);
    } catch {
      setCopy("manual");
    }
  };

  return (
    <div className="composer">
      <div className="composer-top">
        <fieldset>
          <legend className="sr-only">Occasion</legend>
          <div className="composer-tabs">
            {occasions.map((o) => (
              <label key={o.id}>
                <input
                  type="radio" name={`${id}-occasion`} value={o.id} checked={occasion === o.id}
                  onChange={() => {
                    setUndo(null);
                    setState((s) => ({ ...s, occasion: o.id }));
                  }}
                />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div role="group" aria-label="Décaler tout l’horaire" className="composer-shift">
          <span aria-hidden>Décaler tout l’horaire</span>
          <button type="button" aria-disabled={!earlier} onClick={() => earlier && update(earlier)} aria-label="Avancer tout l’horaire de 15 minutes">
            <Minus aria-hidden size={18} strokeWidth={1.5} /> 15&nbsp;min
          </button>
          <button type="button" aria-disabled={!later} onClick={() => later && update(later)} aria-label="Retarder tout l’horaire de 15 minutes">
            <Plus aria-hidden size={18} strokeWidth={1.5} /> 15&nbsp;min
          </button>
        </div>
      </div>

      <div aria-hidden className="run run-head">
        <span>Départ</span><span className="run-head-route">Trajet</span><span>Pour</span><span>Véhicule</span>
      </div>
      <ol ref={list} aria-label="Départs de la journée" className="runs">
        {rows.map((r, i) => {
          const [h, m] = r.time.split(":");
          const n = `départ ${i + 1}`;
          return (
            <li key={r.id} id={r.id} className="run">
              {isNextDay(r.time) && (i === 0 || !isNextDay(rows[i - 1].time)) && <p className="run-next">{nextDayLabel(date)}</p>}
              <span className="run-time nums">
                <select id={`${r.id}-heure`} aria-label={`Heure, ${n}`} value={h} onChange={(e) => edit(r, { time: `${e.target.value}:${m}` }, e.target.id)}>
                  {hours.map((x) => <option key={x} value={String(x).padStart(2, "0")}>{x}{"\u00A0"}h</option>)}
                </select>
                <select id={`${r.id}-minutes`} aria-label={`Minutes, ${n}`} value={m} onChange={(e) => edit(r, { time: `${h}:${e.target.value}` }, e.target.id)}>
                  {quarters.map((x) => <option key={x} value={x}>{x}</option>)}
                </select>
              </span>
              <span className="run-route">
                <input
                  type="text" aria-label={`Lieu de départ, ${n}`} placeholder="Départ" value={r.from} maxLength={TEXT_MAX} autoComplete="off"
                  onChange={(e) => edit(r, { from: e.target.value })}
                />
                <ArrowRight aria-hidden size={20} strokeWidth={1.5} />
                <input
                  id={`${r.id}-vers`} type="text" aria-label={`Lieu d’arrivée, ${n}`} placeholder="Arrivée" value={r.to} maxLength={TEXT_MAX} autoComplete="off"
                  onChange={(e) => edit(r, { to: e.target.value })}
                />
              </span>
              <input
                type="text" aria-label={`Pour qui, ${n}`} placeholder="Pour qui" value={r.who} maxLength={TEXT_MAX} autoComplete="off"
                className="run-who" onChange={(e) => edit(r, { who: e.target.value })}
              />
              <select aria-label={`Véhicule, ${n}`} value={r.vehicle} className="run-vehicle" onChange={(e) => edit(r, { vehicle: e.target.value as Departure["vehicle"] })}>
                {vehicleChoices.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
              </select>
              <button
                id={`${r.id}-retirer`} type="button" disabled={rows.length === 1} onClick={() => remove(i)}
                aria-label={`Retirer le ${n}`} className="run-remove"
              >
                <X aria-hidden size={20} strokeWidth={1.5} />
              </button>
            </li>
          );
        })}
      </ol>
      {/* Collé au bas de l'écran : la ligne retirée peut être loin de la fin de la liste. */}
      <div className="composer-undo" data-shown={undo ? "" : undefined}>
        <p role="status">{undo?.said}</p>
        {undo && <button type="button" onClick={restore}>Annuler</button>}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-x-7 gap-y-3">
        <Button id={`${id}-ajouter`} variant="outline" onClick={add} disabled={rows.length >= MAX_ROWS}>
          <Plus aria-hidden size={18} strokeWidth={1.5} /> Ajouter un départ
        </Button>
        {edited && <button type="button" className={quiet} onClick={reset}>Revenir à l’exemple</button>}
        {!edited && <p className="text-granit">Un exemple à adapter, avec vos heures et vos adresses.</p>}
      </div>

      <p role="status" className="composer-sum">{summary(rows)}</p>

      <div className="composer-end">
        <div className="composer-facts">
          <div className="composer-field">
            <label htmlFor={`${id}-date`}>Date</label>
            <input
              id={`${id}-date`} type="date" value={date} data-empty={!date || undefined}
              onChange={(e) => {
                setNow(Date.now());
                setState((s) => ({ ...s, date: e.target.value }));
              }}
            />
          </div>
          <div className="composer-field">
            <label htmlFor={`${id}-personnes`}>Personnes</label>
            <input
              id={`${id}-personnes`} type="text" inputMode="numeric" autoComplete="off" value={people} maxLength={3} placeholder="Environ"
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "");
                setState((s) => ({ ...s, people: digits }));
              }}
            />
          </div>
        </div>
        <div className="composer-actions">
          <ButtonLink href={whatsapp.href} onClick={whatsapp.tooLong ? copyText : undefined} variant="black" className="min-h-14">
            Envoyer par WhatsApp <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
          </ButtonLink>
          <ButtonLink href={issue ? reservation({ ...plan, date: "" }).href : online.href} variant="outline" className="min-h-14">
            Réserver en ligne <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
          </ButtonLink>
        </div>
        <div className="composer-keep">
          <button type="button" onClick={copyText}>
            {copy === "copied" ? <Check aria-hidden size={18} strokeWidth={1.5} /> : <Copy aria-hidden size={18} strokeWidth={1.5} />}
            {copy === "copied" ? "Horaire copié" : "Copier l’horaire"}
          </button>
          <button type="button" onClick={print}><Printer aria-hidden size={18} strokeWidth={1.5} /> Imprimer</button>
          <p role="status" className={copy === "manual" ? "composer-text" : "sr-only"}>
            {copy === "copied" ? "Horaire copié" : copy === "manual" ? scheduleMessage(plan) : ""}
          </p>
        </div>
        <p aria-live="polite" className="composer-note text-granit">
          {issue === "past" && "Cette date est déjà passée. "}
          {issue === "far" && "La réservation en ligne s’arrête à un an. Pour cette date, envoyez l’horaire par WhatsApp. "}
          {issue === "soon" && <>Pour partir dans moins de {bookingConfig.minNoticeHours}&nbsp;heures, appelez-nous au <a href={telHref} className="nums whitespace-nowrap font-medium text-encre underline underline-offset-4">{site.phone}</a>. </>}
          {!issue && group > 16 && "Le Sprinter prend 16\u00A0personnes. Pour un groupe plus grand, nous cherchons la solution avec vous, avec plusieurs véhicules ou plusieurs trajets. "}
          {whatsapp.tooLong && "Cet horaire est trop long pour s’écrire tout seul dans WhatsApp\u00A0: il est copié quand vous ouvrez la conversation, il reste à le coller. "}
          {!issue && !several && online.tooLong && "En ligne, une mise à disposition s’arrête à 14\u00A0heures. "}
          {!issue && (several
            ? `En ligne, une demande concerne un seul véhicule, ici ${online.vehicle.startsWith("classe") ? "la" : "le"} ${shortName(online.vehicle)}. Pour toute la journée, envoyez plutôt l’horaire par WhatsApp.`
            : "Rien n’est réservé à ce stade. Nous vérifions l’horaire et nous vous répondons avec un prix.")}
        </p>
      </div>
      {sheet(<RunSheet {...plan} />)}
    </div>
  );
}
