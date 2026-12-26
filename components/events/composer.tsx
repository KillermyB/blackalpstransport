"use client";

import { ArrowRight, MessageCircle, Plus, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { toZurich } from "@/components/booking/dates";
import { Button, ButtonLink } from "@/components/ui/button";
import { shareFacts } from "./facts";
import {
  dayHours, MAX_ROWS, nextRow, nightHours, occasionById, occasions, partLabel, partTitle, planHref, readRows, scheduleMessage, scheduleWhatsapp,
  sortRows, TEXT_MAX, TO_SAY, vehicleChoices,
  type Departure, type OccasionId,
} from "./schedule";

type Days = Partial<Record<OccasionId, Departure[]>>;
type State = { occasion: OccasionId; days: Days; date: string; people: string };

const start: State = { occasion: "mariage", days: {}, date: "", people: "" };
const KEY = "black-alps-horaire-2";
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
const hourOption = (h: number) => <option key={h} value={String(h).padStart(2, "0")}>{h % 24}{"\u00A0"}h</option>;
const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** L'horaire commencé est gardé le temps de l'onglet : il est encore là au retour sur la page. */
export function Composer() {
  const active = useSyncExternalStore(noSubscription, () => true, () => false);
  return <Board key={active ? "actif" : "serveur"} active={active} />;
}

function Board({ active }: { active: boolean }) {
  const [state, setState] = useState<State>(() => (active ? load() : start));
  const [now, setNow] = useState<number | null>(() => (active ? Date.now() : null));
  const id = useId();
  const list = useRef<HTMLOListElement>(null);
  /** Position des lignes avant un changement d'ordre, l'élément qui doit garder le focus, et la ligne à montrer si elle a bougé. */
  const before = useRef<{ tops: Map<string, number>; focus?: string; mark?: string } | null>(null);
  const added = useRef(0);
  /** L'horaire d'avant un retrait ou un retour à l'exemple, tant que rien d'autre n'a changé. `focus` : où reprendre après « Annuler ». */
  const [undo, setUndo] = useState<{ said: string; days: Days; focus: string } | null>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "manual">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const { occasion, people } = state;
  // Pendant la frappe, l'année passe par 0002 et 0202 : ce n'est pas encore une date. Un jour passé n'en est pas une non plus.
  const today = now ? toZurich(now).date : "";
  const date = today && state.date >= today ? state.date : "";
  const past = !date && state.date >= "2000" && !!today;
  const rows = state.days[occasion] ?? occasionById(occasion).rows;
  const edited = !!state.days[occasion];
  const plan = { occasion, rows, date, people };

  useEffect(() => {
    if (!active || state === start) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [active, state]);

  useEffect(() => {
    if (active) shareFacts({ date, people });
  }, [active, date, people]);

  /** À appeler avant de changer l'ordre. `focus` : l'identifiant de l'élément à retrouver ensuite ; `mark` : celui de la ligne touchée. */
  const follow = (focus?: string, mark?: string) => {
    const tops = new Map(Array.from(list.current?.children ?? [], (li) => [(li as HTMLElement).id, (li as HTMLElement).offsetTop]));
    before.current = { tops, focus, mark };
  };
  const update = (next: Departure[], focus?: string, mark?: string) => {
    follow(focus, mark);
    setUndo(null);
    setState((s) => ({ ...s, days: { ...s.days, [s.occasion]: next } }));
  };
  const edit = (row: Departure, patch: Partial<Departure>, focus?: string) => {
    const next = rows.map((r) => (r.id === row.id ? { ...r, ...patch } : r));
    update(patch.time ? sortRows(next) : next, focus, row.id);
  };

  useBeforePaint(() => {
    const was = before.current;
    before.current = null;
    if (!was || !list.current) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Avant l'animation : elle fausserait la position lue.
    const target = was.focus ? document.getElementById(was.focus) : null;
    if (target) {
      if (target !== document.activeElement) target.focus({ preventScroll: true });
      // Une heure changée peut envoyer la ligne loin de là : on la suit.
      const { top, bottom } = target.getBoundingClientRect();
      if (top < 96 || bottom > window.innerHeight - 88) target.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
    }
    for (const li of list.current.children as HTMLCollectionOf<HTMLElement>) {
      const top = was.tops.get(li.id);
      // La ligne ajoutée, rétablie ou déplacée garde un instant un fond gris : l'œil la retrouve.
      if (top !== li.offsetTop && li.id === was.mark) li.animate([{ backgroundColor: "#ebebeb" }, { backgroundColor: "#ffffff" }], { duration: 1100, easing: "ease-in" });
      if (still || top === li.offsetTop) continue;
      li.animate(
        top === undefined ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translateY(${top - li.offsetTop}px)` }, { transform: "none" }],
        { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
      );
    }
  }, [rows]);

  const add = () => {
    const row = nextRow(rows, `ajout-${now}-${added.current++}`);
    // Au doigt, le clavier cacherait la ligne à peine arrivée : on commence par l'heure.
    update(sortRows([...rows, row]), `${row.id}-${window.matchMedia("(pointer: coarse)").matches ? "heure" : "vers"}`, row.id);
  };
  const remove = (i: number) => {
    const next = rows.filter((_, k) => k !== i);
    update(next, next.length > 1 ? `${next[Math.min(i, next.length - 1)].id}-retirer` : `${id}-ajouter`);
    setUndo({ said: "Départ retiré.", days: state.days, focus: `${rows[i].id}-retirer` });
  };
  const reset = () => {
    setUndo({ said: "Votre horaire est remplacé par l’exemple.", days: state.days, focus: `${id}-ajouter` });
    flushSync(() => setState((s) => ({ ...s, days: { ...s.days, [s.occasion]: undefined } })));
    document.getElementById(`${id}-ajouter`)?.focus({ preventScroll: true });
  };
  const restore = () => {
    if (!undo) return;
    follow(undo.focus, undo.focus.replace(/-retirer$/, ""));
    setState((s) => ({ ...s, days: undo.days }));
    setUndo(null);
  };
  /** « Suivant » sur le clavier du téléphone, Entrée ailleurs : le champ d'après, puis le clavier se ferme. */
  const onEnter = (e: KeyboardEvent<HTMLOListElement>) => {
    if (e.key !== "Enter" || !(e.target instanceof HTMLInputElement)) return;
    const fields = [...e.currentTarget.querySelectorAll("input")];
    const next = fields[fields.indexOf(e.target) + 1];
    if (next) next.focus();
    else e.target.blur();
  };
  const whatsapp = scheduleWhatsapp(plan);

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
      <fieldset className="composer-tabs">
        <legend className="sr-only">Occasion</legend>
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
      </fieldset>

      <div className="composer-table">
        <div aria-hidden className="run run-head">
          <span>Départ</span><span className="run-head-route">Trajet</span><span>Pour</span><span>Véhicule</span>
        </div>
        <ol ref={list} aria-label="Départs de la journée" className="runs" onKeyDown={onEnter}>
          {rows.map((r, i) => {
            const [h, m] = r.time.split(":");
            const n = `départ ${i + 1}`;
            const title = partTitle(rows, i, date);
            return (
              <li key={r.id} id={r.id} className="run">
                {title && <p className="run-part">{title}</p>}
                <span className="run-time nums">
                  <select id={`${r.id}-heure`} aria-label={`Heure, ${n}`} value={h} onChange={(e) => edit(r, { time: `${e.target.value}:${m}` }, e.target.id)}>
                    <optgroup label={date ? partLabel("jour", date) : "Le jour même"}>{dayHours.map(hourOption)}</optgroup>
                    <optgroup label={partLabel("après", date)}>{nightHours.map(hourOption)}</optgroup>
                  </select>
                  <select id={`${r.id}-minutes`} aria-label={`Minutes, ${n}`} value={m} onChange={(e) => edit(r, { time: `${h}:${e.target.value}` }, e.target.id)}>
                    {quarters.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </span>
                <span className="run-route">
                  <input
                    type="text" aria-label={`Lieu de départ, ${n}`} placeholder="Départ" value={r.from} maxLength={TEXT_MAX} autoComplete="off" enterKeyHint="next"
                    onChange={(e) => edit(r, { from: e.target.value })}
                  />
                  <ArrowRight aria-hidden size={20} strokeWidth={1.5} />
                  <input
                    id={`${r.id}-vers`} type="text" aria-label={`Lieu d’arrivée, ${n}`} placeholder="Arrivée" value={r.to} maxLength={TEXT_MAX} autoComplete="off" enterKeyHint="next"
                    onChange={(e) => edit(r, { to: e.target.value })}
                  />
                </span>
                <input
                  type="text" aria-label={`Pour qui, ${n}`} placeholder="Pour qui" value={r.who} maxLength={TEXT_MAX} autoComplete="off" enterKeyHint={i < rows.length - 1 ? "next" : "done"}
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
      </div>

      <div className="composer-tools">
        <Button id={`${id}-ajouter`} variant="outline" onClick={add} disabled={rows.length >= MAX_ROWS}>
          <Plus aria-hidden size={18} strokeWidth={1.5} /> Ajouter un départ
        </Button>
        {edited && <button type="button" className={quiet} onClick={reset}>Revenir à l’exemple</button>}
      </div>

      <div className="composer-end">
        <div className="composer-field">
          <label htmlFor={`${id}-date`}>Date {!date && <span data-past={past || undefined}>{past ? "déjà passée" : TO_SAY}</span>}</label>
          <input
            id={`${id}-date`} type="date" value={state.date} min={today || undefined} data-empty={!state.date || undefined}
            onChange={(e) => {
              setNow(Date.now());
              setState((s) => ({ ...s, date: e.target.value }));
            }}
          />
        </div>
        <div className="composer-field">
          <label htmlFor={`${id}-personnes`}>Personnes {!people && <span>{TO_SAY}</span>}</label>
          <input
            id={`${id}-personnes`} type="text" inputMode="numeric" autoComplete="off" value={people} maxLength={3} placeholder="Environ" enterKeyHint="done"
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "");
              setState((s) => ({ ...s, people: digits }));
            }}
          />
        </div>
        <ButtonLink href={whatsapp.href} onClick={whatsapp.tooLong ? copyText : undefined} variant="black" className="composer-send min-h-14">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Envoyer par WhatsApp
        </ButtonLink>
      </div>
      <p role="status" className={copy === "manual" ? "composer-text" : "sr-only"}>
        {copy === "copied" ? "Horaire copié" : copy === "manual" ? scheduleMessage(plan) : ""}
      </p>
      <p className="composer-note text-granit">
        <span aria-live="polite">
          {past
            ? "Cette date est déjà passée, le message dira «\u00A0à préciser\u00A0»."
            : whatsapp.tooLong
              ? "Cet horaire est trop long pour s’écrire tout seul dans WhatsApp\u00A0: il est copié quand vous ouvrez la conversation, il reste à le coller."
              : "Rien n’est réservé à ce stade, nous vous répondons avec un prix."}
        </span>{" "}
        Pas de WhatsApp&nbsp;? <Link href={planHref(plan, edited)} className="text-encre underline decoration-current/40 underline-offset-[5px]">Demandez en ligne</Link>
      </p>
    </div>
  );
}
