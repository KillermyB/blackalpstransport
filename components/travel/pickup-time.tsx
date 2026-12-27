"use client";

import { ChevronDown, Phone } from "lucide-react";
import Form from "next/form";
import { useEffect, useState, type CSSProperties } from "react";
import { useLang } from "@/components/site/lang";
import { addDays, formatDuration, toZurich } from "@/components/booking/dates";
import { ALT_MAX, VIEW_W, linePath, sample } from "@/components/routes/geometry";
import { Button, ButtonLink, buttonClass } from "@/components/ui/button";
import { bookingConfig } from "@/lib/booking/config";
import { clock, dayOfDeparture, margins, pickupIssue, planPickup, roadFrom, starts } from "@/lib/pickup";
import { priceOf } from "@/lib/prices";
import { phoneIn, telHref } from "@/lib/site";
import { airportsIn } from "./airports";
import { RollingTime } from "./rolling-time";
import { localize } from "@/lib/i18n";
import "./pickup-time.css";

/** Bas du dessin : assez bas pour que la plaine reste une épaisseur de terrain. */
const LOW = -350;

/** Amène au champ à compléter, calendrier ouvert si le navigateur le permet. */
function ask(id: string) {
  const field = document.getElementById(id) as HTMLInputElement | null;
  field?.focus();
  try {
    field?.showPicker();
  } catch {}
}

const instant = () => Date.now();

const example = { from: starts[0], id: "geneve-aeroport", takeoff: "10:30", typed: "", margin: 120 as number };
/** Les réglages du visiteur, tant que le site reste ouvert : au retour de la réservation, son calcul est encore là. */
let kept: typeof example | null = null;
const keep = (settings: typeof example) => (kept = settings);

/** Combien de temps avant le vol : la réponse en une phrase, puis la route et l'attente à l'échelle du temps. */
export function PickupTime() {
  const { lang, t } = useLang();
  const airports = airportsIn(lang);
  const [settings, setSettings] = useState(() => kept ?? example);
  const { from, id, takeoff, typed, margin } = settings;
  const set = (patch: Partial<typeof example>) => setSettings(keep({ ...settings, ...patch }));
  // Lue dans le navigateur seulement : la page, elle, est rendue une fois pour toutes.
  const [now, setNow] = useState<number | null>(null);
  const [changed, setChanged] = useState(false);

  // Ce qui a été réglé avant le chargement du script entre dans l'état : sinon le rendu suivant l'effacerait.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const field = (id: string) => (document.getElementById(id) as HTMLInputElement).value;
      kept = {
        from: starts.find((s) => s.name === field("vol-depart"))!,
        id: airportsIn(lang).find((a) => a.name === field("vol-aeroport"))!.id,
        takeoff: field("vol-heure"),
        typed: field("vol-date"),
        margin: Number(document.querySelector<HTMLInputElement>(".pickup-margin :checked")!.value),
      };
      setSettings(kept);
      setNow(instant());
    });
    return () => cancelAnimationFrame(frame);
  }, [lang]);

  // Pendant la frappe de l'année, le champ passe par 0002, 0020 puis 0202 : ce n'est pas encore une date.
  const date = typed >= "2000" ? typed : "";
  const airport = airports.find((a) => a.id === id)!;
  const road = roadFrom(from, airport);
  const price = priceOf(from.id, id, lang);
  const plan = planPickup({ minutes: road.minutes, margin, takeoff, date });
  const issue = plan && date && now ? pickupIssue(plan.departure, now) : null;
  const flown = issue === "past" && plan!.takeoff.ms <= now!;
  // Sans la date du vol, un départ la veille s'inscrirait au mauvais jour : on la demande d'abord.
  const undated = !date && !!plan?.departure.eve;
  const today = now ? toZurich(now).date : undefined;

  const when = !plan ? t("Indiquez l’heure du décollage.", "Enter the take-off time.")
    : flown ? t("Ce vol est déjà passé.", "This flight has already left.")
    : issue === "past" ? t("Ce départ est déjà passé.", "This pick-up time has already passed.")
    : issue === "far" ? t("Cette date est trop lointaine.", "This date is too far away.")
    : dayOfDeparture(plan, !!date, lang);
  const trouble = flown ? t("Vérifiez la date du vol.", "Please check the flight date.")
    : issue === "past" ? t("Pour prendre ce vol, appelez-nous.", "To catch this flight, call us.")
    : issue === "soon" ? t(`C’est dans moins de ${bookingConfig.minNoticeHours}\u00A0heures\u00A0: réservez par téléphone.`, `That’s in less than ${bookingConfig.minNoticeHours}\u00A0hours: please book by phone.`)
    : issue === "far" ? t("Pour réserver aussi longtemps à l’avance, appelez-nous.", "To book this far ahead, call us.")
    : "";

  const steps = [
    { at: plan?.departure, name: t("Départ", "Pick-up") },
    { at: plan?.arrival, name: t("À l’aéroport", "At the airport") },
    { at: plan?.takeoff, name: t("Décollage", "Take-off") },
  ];

  return (
    <section id="heure-de-depart" data-own-actions aria-labelledby="heure-titre" className="scroll-mt-16 bg-givre">
      <Form
        action={localize(lang, "/reservation")}
        autoComplete="off"
        noValidate
        aria-labelledby="heure-titre"
        className="pickup wrap"
        onFocus={() => setNow(instant())}
        onSubmit={(e) => {
          // La page a pu rester ouverte longtemps : le délai est revu au moment de partir.
          const at = instant();
          setNow(at);
          if (!plan || undated || (date && pickupIssue(plan.departure, at))) e.preventDefault();
        }}
      >
        <h2 id="heure-titre" className="display-lg">{t("À quelle heure faut-il\u00A0partir\u00A0?", "What time should you\u00A0leave?")}</h2>

        {/* Entrée valide la saisie sans quitter la page : la réponse est juste dessous. */}
        <div className="pickup-fields" onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}>
          <div className="pickup-field pickup-airport">
            <label htmlFor="vol-aeroport">{t("Aéroport", "Airport")}</label>
            <select
              id="vol-aeroport" name="arrivee" value={airport.name}
              onChange={(e) => {
                set({ id: airports.find((a) => a.name === e.target.value)!.id });
                setChanged(true);
              }}
            >
              {airports.map((a) => <option key={a.id} value={a.name}>{a.short}</option>)}
            </select>
            <ChevronDown aria-hidden size={20} strokeWidth={1.5} />
          </div>
          <div className="pickup-field">
            <label htmlFor="vol-heure">{t("Décollage", "Take-off")}</label>
            <input id="vol-heure" type="time" value={takeoff} onChange={(e) => set({ takeoff: e.target.value })} className="nums" />
          </div>
          <div className="pickup-field">
            <label htmlFor="vol-date">{t("Date du vol", "Flight date")}</label>
            <input
              id="vol-date" type="date" value={typed} data-empty={!typed || undefined} className="nums"
              min={today} max={today && addDays(today, bookingConfig.maxDaysAhead)}
              onChange={(e) => {
                setNow(instant());
                set({ typed: e.target.value });
              }}
            />
          </div>
          <fieldset className="pickup-margin">
            <legend>{t("Marge à l’aéroport", "Time at the airport")}</legend>
            <div>
              {margins.map((m) => (
                <label key={m}>
                  <input type="radio" name="marge" value={m} checked={margin === m} onChange={() => set({ margin: m })} />
                  <span className="nums">{formatDuration(m)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="pickup-body">
          <div className="pickup-answer">
            {/* Le lieu se change là où il se lit : la liste native est posée, transparente, sur son nom. */}
            <p className="pickup-from">
              <label htmlFor="vol-depart">{t("Partez de", "Leave")}</label>{" "}
              <span className="pickup-start">
                <span aria-hidden>{from.name}<ChevronDown size={24} strokeWidth={1.5} /></span>
                <select
                  id="vol-depart" name="depart" value={from.name}
                  onChange={(e) => {
                    set({ from: starts.find((s) => s.name === e.target.value)! });
                    setChanged(true);
                  }}
                >
                  {starts.map((s) => <option key={s.id} value={s.name}>{s.label}</option>)}
                </select>
              </span>{" "}
              <span aria-hidden>{t("à", "at")}</span>
            </p>
            <div className="pickup-reply">
              <div role="status">
                <span className="sr-only">{plan && t(`Départ de ${from.name} à ${clock(plan.departure.time)}, `, `Leave ${from.name} at ${clock(plan.departure.time, "en")}, `)}</span>
                <p aria-hidden data-off={!plan || issue === "past" || undefined} className="pickup-hour nums">
                  {plan ? <RollingTime time={plan.departure.time} lang={lang} /> : t("–\u00A0h\u00A0–", "–:–")}
                </p>
                <p className={`display-md ${plan?.departure.eve || issue ? "font-medium" : ""}`}>{when}</p>
                {trouble && <p className="pickup-note">{trouble}</p>}
              </div>
              {/* Hors de l'annonce : elle serait relue à chaque chiffre tapé. */}
              {plan && !issue && <p className="pickup-note">{t("Heure indicative, sans trafic, à confirmer avec nous.", "Approximate time, without traffic, to be confirmed with us.")}</p>}
            </div>
            <div className="pickup-action">
              {!plan ? <Button variant="black" className="min-h-14" onClick={() => ask("vol-heure")}>{t("Indiquer l’heure du vol", "Enter the flight time")}</Button>
                : undated ? <Button variant="black" className="min-h-14" onClick={() => ask("vol-date")}>{t("Indiquer la date du vol", "Enter the flight date")}</Button>
                : flown ? <Button variant="black" className="min-h-14" onClick={() => ask("vol-date")}>{t("Changer la date", "Change the date")}</Button>
                : issue ? (
                  <ButtonLink href={telHref} variant="black" className="nums min-h-14">
                    <Phone aria-hidden size={18} strokeWidth={1.5} /> {t("Appeler le", "Call")} {phoneIn(lang)}
                  </ButtonLink>
                ) : (
                  <>
                    {price && <p className="pickup-price nums">{price}</p>}
                    {date && <input type="hidden" name="date" value={plan.departure.date} />}
                    {/* Sans JavaScript, la réponse ne suit pas les réglages : l'heure affichée ne part alors pas avec la demande. */}
                    {now && <input type="hidden" name="heure" value={plan.departure.time} />}
                    <button type="submit" className={buttonClass("black", "min-h-14")}>{t("Réserver ce départ", "Book this pick-up")}</button>
                  </>
                )}
            </div>
          </div>

          <div className="pickup-chart" style={{ "--road": `${road.minutes}fr`, "--wait": `${plan?.wait ?? margin}fr` } as CSSProperties}>
            <div aria-hidden className="pickup-picture" style={{ "--ground": (airport.profile.at(-1)!.alt - LOW) / (ALT_MAX - LOW) } as CSSProperties}>
              <svg key={from.id + id} className={changed ? "pickup-road" : undefined} viewBox={`0 0 ${VIEW_W} ${ALT_MAX - LOW}`} preserveAspectRatio="none">
                <path d={`${linePath(sample(road))}V${ALT_MAX - LOW}H0Z`} />
              </svg>
              <span className="pickup-wait" />
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pickup-climb">
                <path d="M0 100C30 100 46 84 100 8" vectorEffect="non-scaling-stroke" />
              </svg>
            </div>
            <ol className="nums">
              {steps.map((s) => (
                <li key={s.name}>
                  <span className="pickup-time">{s.at ? clock(s.at.time, lang) : "–"}</span>
                  <span>{s.name}{s.at?.eve ? t(", la\u00A0veille", ", the\u00A0day before") : ""}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Form>
    </section>
  );
}
