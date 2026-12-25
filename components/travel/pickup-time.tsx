"use client";

import { ArrowRight, CalendarPlus, ChevronDown } from "lucide-react";
import Form from "next/form";
import { useRef, useState, type CSSProperties } from "react";
import { formatDate, formatDuration, formatTime } from "@/components/booking/dates";
import { ALT_MAX, VIEW_W, linePath, sample } from "@/components/routes/geometry";
import { buttonClass } from "@/components/ui/button";
import { bookingConfig } from "@/lib/booking/config";
import { margins, pickupIssue, planPickup, type Moment, type Pickup } from "@/lib/pickup";
import { origin } from "@/lib/routes";
import { site, telHref } from "@/lib/site";
import { airports, type Airport } from "./airports";
import { departureFile } from "./departure-ics";
import "./pickup-time.css";

/** Bas du dessin : assez bas pour que la plaine reste une épaisseur de terrain. */
const LOW = -350;
const day = (at: Moment) => formatDate(at.date).replace(/ \d{4}$/, "");

/** Le fichier d'agenda est créé dans le navigateur : rien n'est envoyé. */
function saveDeparture(plan: Pickup, airport: Airport) {
  const url = URL.createObjectURL(new Blob([departureFile(plan, airport.name, Date.now())], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `depart-${airport.id}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Combien de temps avant le vol : la réponse en une ligne, puis la route et l'attente à l'échelle du temps. */
export function PickupTime() {
  const [id, setId] = useState("geneve-aeroport");
  const [takeoff, setTakeoff] = useState("10:30");
  const [typed, setTyped] = useState("");
  const [margin, setMargin] = useState<number>(120);
  // Lue quand le visiteur utilise le formulaire : la page, elle, est rendue une fois pour toutes.
  const [now, setNow] = useState<number | null>(null);
  const [changed, setChanged] = useState(false);
  /** L'agenda demandé avant que la date soit connue. */
  const [asked, setAsked] = useState(false);
  const dateField = useRef<HTMLInputElement>(null);
  const timeField = useRef<HTMLInputElement>(null);

  // Pendant la frappe de l'année, le champ passe par 0002, 0020 puis 0202 : ce n'est pas encore une date.
  const date = typed >= "2000" ? typed : "";
  const airport = airports.find((a) => a.id === id)!;
  const plan = planPickup({ minutes: airport.minutes, margin, takeoff, date });
  const issue = plan && date && now ? pickupIssue(plan.departure, now) : null;
  const when = !plan
    ? "Indiquez l’heure du décollage."
    : plan.departure.eve
      ? `la veille${date ? `, ${day(plan.departure)}` : " du vol"}`
      : date ? `le ${day(plan.departure)}` : "le jour du vol";
  const eve = (at?: Moment) => (at?.eve ? ", la\u00A0veille" : "");

  /** Le départ dans l'agenda du visiteur ; s'il manque la date ou l'heure, on l'amène au bon champ. */
  const addToCalendar = () => {
    if (!plan) return timeField.current?.focus();
    if (!date || issue === "past") {
      setAsked(!date);
      return dateField.current?.focus();
    }
    saveDeparture(plan, airport);
  };
  const phone = <a href={telHref} className="nums whitespace-nowrap font-medium text-encre underline underline-offset-4">{site.phone}</a>;

  const steps = [
    { at: plan?.departure, name: `Départ de ${origin.name}`, next: `${formatDuration(airport.minutes)} de route, ${airport.km}\u00A0km` },
    { at: plan?.arrival, name: "Arrivée à l’aéroport", next: `${formatDuration(plan?.wait ?? margin)} sur place` },
    { at: plan?.takeoff, name: "Décollage" },
  ];

  return (
    <section id="heure-de-depart" aria-labelledby="heure-titre" className="scroll-mt-16 bg-givre">
      <Form
        action="/reservation"
        autoComplete="off"
        aria-labelledby="heure-titre"
        className="pickup wrap"
        onFocus={() => setNow(Date.now())}
      >
        <h2 id="heure-titre" className="display-lg">À quelle heure faut-il&nbsp;partir&nbsp;?</h2>

        {/* Entrée valide la saisie sans quitter la page : la réponse est juste dessous. */}
        <div className="pickup-fields" onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}>
          <div className="pickup-field pickup-airport">
            <label htmlFor="vol-aeroport">Aéroport</label>
            <select
              id="vol-aeroport" name="arrivee" value={airport.name}
              onChange={(e) => {
                setId(airports.find((a) => a.name === e.target.value)!.id);
                setChanged(true);
              }}
            >
              {airports.map((a) => <option key={a.id} value={a.name}>{a.short}</option>)}
            </select>
            <ChevronDown aria-hidden size={20} strokeWidth={1.5} />
          </div>
          <div className="pickup-field">
            <label htmlFor="vol-heure">Décollage</label>
            <input id="vol-heure" ref={timeField} type="time" value={takeoff} onChange={(e) => setTakeoff(e.target.value)} className="nums" />
          </div>
          <div className="pickup-field">
            <label htmlFor="vol-date">Date du vol</label>
            <input
              id="vol-date" ref={dateField} type="date" value={typed} data-empty={!typed || undefined} className="nums"
              onChange={(e) => {
                setNow(Date.now());
                setTyped(e.target.value);
              }}
            />
          </div>
          <fieldset className="pickup-margin">
            <legend>Marge à l’aéroport</legend>
            <div>
              {margins.map((m) => (
                <label key={m}>
                  <input type="radio" name="marge" value={m} checked={margin === m} onChange={() => setMargin(m)} />
                  <span className="nums">{formatDuration(m)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <p role="status" className="pickup-answer">
          <span className="pickup-line nums">Partez à <span>{plan ? formatTime(plan.departure.time) : "–\u00A0h\u00A0–"}</span></span>{" "}
          <span className={`display-md block ${plan?.departure.eve ? "text-lueur-fonce" : ""}`}>{when}</span>
        </p>

        <div className="pickup-chart" style={{ "--road": `${airport.minutes}fr`, "--wait": `${plan?.wait ?? margin}fr` } as CSSProperties}>
          <div aria-hidden className="pickup-picture" style={{ "--ground": (airport.profile.at(-1)!.alt - LOW) / (ALT_MAX - LOW) } as CSSProperties}>
            <svg key={id} className={changed ? "pickup-road" : undefined} viewBox={`0 0 ${VIEW_W} ${ALT_MAX - LOW}`} preserveAspectRatio="none">
              <path d={`${linePath(sample(airport))}V${ALT_MAX - LOW}H0Z`} />
            </svg>
            <span className="pickup-wait" />
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pickup-climb">
              <path d="M0 100C30 100 46 84 100 8" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <ol className="nums">
            {steps.map((s) => (
              <li key={s.name}>
                <span className="pickup-time">{s.at ? formatTime(s.at.time) : "–"}</span>
                <span>
                  {s.name}{eve(s.at)}
                  {s.next && <span className="block text-granit">{s.next}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="pickup-end">
          <div>
            <p className="max-w-[58ch]">
              Heure indicative, sans trafic, à confirmer avec nous. Si vous ne partez pas de Granges, indiquez-le dans la demande.
            </p>
            <p className="mt-2 max-w-[58ch] text-granit" aria-live="polite">
              {issue === "past" && (plan!.takeoff.ms > now! ? <>Ce départ est déjà passé. Pour ce vol, appelez-nous au {phone}.</> : "Ce vol est déjà passé. Vérifiez la date.")}
              {issue === "far" && "Cette date est trop lointaine pour une demande en ligne."}
              {issue === "soon" && <>Pour partir dans moins de {bookingConfig.minNoticeHours}&nbsp;heures, appelez-nous au {phone}.</>}
              {!issue && (asked && !date ? "Indiquez d’abord la date du vol, plus haut." : airport.note)}
            </p>
          </div>
          <input type="hidden" name="depart" value={origin.name} />
          <input type="hidden" name="date" value={plan?.departure.date ?? ""} disabled={!plan || !date || issue !== null} />
          <input type="hidden" name="heure" value={plan?.departure.time ?? ""} disabled={!plan || !date || issue !== null} />
          <div className="pickup-actions">
            <button type="submit" className={buttonClass("black", "min-h-14")}>
              Réserver ce départ <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
            </button>
            {/* Sans JavaScript, ce bouton ne ferait rien : il est masqué par <noscript>. */}
            <button type="button" onClick={addToCalendar} className="pickup-calendar inline-flex min-h-12 items-center justify-center gap-2.5 font-medium underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 ease-route hover:decoration-current">
              <CalendarPlus aria-hidden size={18} strokeWidth={1.5} /> Ajouter à mon agenda
            </button>
          </div>
          <noscript><style>{".pickup-calendar{display:none}"}</style></noscript>
        </div>
      </Form>
    </section>
  );
}
