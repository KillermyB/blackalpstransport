"use client";

import { ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { BookingResponse } from "@/lib/booking/types";
import { whatsappHref } from "@/lib/site";
import { addDays, addMonths, formatDateShort, formatTime, fromZurich, maxDate, monthOf, monthWeeks, toZurich, type LocalDate } from "./dates";
import { DayPicker } from "./day-picker";
import {
  draftStorage, emptyContact, emptyDraft, firstError, patchDraft, readDraft, schemaErrors, toInput, whatsappMessage,
  type Contact, type Draft, type Errors, type FieldName,
} from "./draft";
import { fieldId, PhoneLink, Stepper } from "./fields";
import { HourPicker } from "./hour-picker";
import { Confirmation, Fallback, Handoff } from "./outcome";
import { dayStatus, outboundRules, returnRules, scheduleErrors, slotStatus, type Rules } from "./schedule";
import { SectionContact } from "./section-contact";
import { SectionGroup } from "./section-group";
import { SectionTrip } from "./section-trip";
import { Ticket } from "./ticket";
import { useAvailability } from "./use-availability";
import "./booking.css";

type Submission =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "done"; reference: string; email: string }
  /** Message ouvert dans WhatsApp */
  | { state: "handoff" }
  | { state: "failed" }
  | { state: "refused"; message: string };

/** Ce que le bouton propose tant qu'il manque quelque chose. */
const nextLabels: Partial<Record<FieldName, string>> = {
  depart: "Choisir le départ", arrivee: "Choisir l’arrivée", date: "Choisir le jour", heure: "Choisir l’heure",
  retourDate: "Choisir le retour", retourHeure: "Choisir le retour", passagers: "Revoir le groupe", vehicule: "Choisir le véhicule",
  nom: "Indiquer votre nom", telephone: "Indiquer le téléphone", email: "Indiquer l’e-mail",
};
const SENT = "envoyee";

const noSubscription = () => () => {};
type Props = { initial: Partial<Draft>; /** L'agenda Google est relié */ linked: boolean; /** Heure du serveur, pour que son rendu et celui du navigateur concordent */ serverNow: number };

/** Le brouillon vit dans le navigateur : il est lu une fois la page active. */
export function BookingForm(props: Props) {
  const active = useSyncExternalStore(noSubscription, () => true, () => false);
  return <Flow key={active ? "actif" : "serveur"} {...props} active={active} />;
}

function startingDraft(initial: Partial<Draft>, active: boolean): Draft {
  if (!active) return patchDraft(emptyDraft, initial);
  const stored = readDraft(draftStorage.load(), toZurich(Date.now()).date);
  // Une nouvelle date dans l'adresse rend caduques les heures du brouillon.
  if (initial.date) for (const k of ["heure", "retourDate", "retourHeure"] as const) delete stored[k];
  // Un nouveau groupe rend caduc le véhicule du brouillon, pas celui du lien.
  if (initial.passagers && !initial.vehicule) for (const k of ["vehicule", "choisi", "fauteuils"] as const) delete stored[k];
  return patchDraft(emptyDraft, { ...stored, ...initial });
}

/** Garde l'heure choisie si elle est encore libre le nouveau jour. */
const keepTime = (date: LocalDate, time: string, rules: Rules) => {
  const ms = time ? fromZurich(date, time) : null;
  return ms !== null && slotStatus(ms, rules) === "free" ? time : "";
};

function Flow({ initial, linked: linkedAtStart, serverNow, active }: Props & { active: boolean }) {
  const [draft, setDraft] = useState(() => startingDraft(initial, active));
  const [contact, setContact] = useState<Contact>(emptyContact);
  const [errors, setErrors] = useState<Errors>({});
  const [submission, setSubmission] = useState<Submission>({ state: "idle" });
  const [linked, setLinked] = useState(linkedAtStart);
  const [now, setNow] = useState(() => (active ? Date.now() : serverNow));
  const today = toZurich(now).date;
  const [cursor, setCursor] = useState<LocalDate>(() => draft.date || addDays(today, 1));
  const [returnCursor, setReturnCursor] = useState<LocalDate | "">(draft.retourDate);

  const focusNext = useRef<FieldName | null>(null);
  const [focusRound, setFocusRound] = useState(0);
  /** Champ vide déjà montré une fois : au second appui, l'erreur s'affiche. */
  const nudged = useRef<FieldName | null>(null);

  // Les deux semaines proposées, le mois affiché et le suivant, plus ceux des jours choisis.
  const months = [monthOf(today), monthOf(addDays(today, 16)), monthOf(cursor), addMonths(monthOf(cursor), 1)];
  const roundTrip = draft.type === "aller-retour";
  for (const d of [draft.date, draft.retourDate, roundTrip && returnCursor]) if (d) months.push(monthOf(d), monthOf(addDays(d, 16)));
  const { busy, status: agenda, refresh } = useAvailability(active && linked ? draft.vehicule : null, months);

  const outbound = outboundRules(draft, now, busy);
  const back = roundTrip ? returnRules(draft, now, busy) : null;
  const live = scheduleErrors(draft, now, busy);
  const shown: Errors = { ...errors, ...live };

  const missing = (): Errors => {
    const found: Errors = { ...schemaErrors(draft, contact), ...live };
    if (roundTrip && (!draft.retourDate || !draft.retourHeure)) {
      delete found.retourDate;
      if (!draft.retourDate) found.retourDate = "Choisissez le jour du retour.";
      else found.retourHeure = "Choisissez l’heure du retour.";
    }
    // Par WhatsApp, le numéro du visiteur suffit pour lui répondre.
    if (!linked) { delete found.telephone; delete found.email; }
    return found;
  };
  const todo = missing();
  const next = firstError(todo);

  const requestFocus = (target: FieldName) => {
    focusNext.current = target;
    setFocusRound((n) => n + 1);
  };

  useEffect(() => {
    if (!active) return;
    // Une seule fois : les valeurs de l'adresse sont déjà lues, et le brouillon les garde.
    window.history.replaceState(null, "", window.location.pathname);
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, [active]);

  useEffect(() => {
    if (active && submission.state !== "done") draftStorage.save(draft);
  }, [active, draft, submission.state]);

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (!target) return;
    const el = document.getElementById(fieldId(target)) ?? document.getElementById(fieldId("retourDate"));
    const focusable = "[aria-pressed='true']:not(:disabled), input:checked, button:not(:disabled), input:not(:disabled), [tabindex='0']";
    const goal = el?.matches("input, textarea, button") ? el : el?.querySelector<HTMLElement>(focusable);
    goal?.focus({ preventScroll: true });
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    (el && goal !== el && el.offsetHeight < window.innerHeight * 0.6 ? el : goal)?.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "instant" });
  }, [focusRound]);

  const clear = (keys: string[]) =>
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !keys.includes(k))));

  const change = (patch: Partial<Draft>) => {
    setDraft((prev) => patchDraft(prev, patch));
    clear([
      ...Object.keys(patch),
      ...(patch.type ? ["arrivee", "dureeHeures", "retourDate", "retourHeure"] : []),
      ...(patch.fauteuils !== undefined ? ["passagers"] : []),
      ...(patch.vehicule ? ["heure", "retourHeure"] : []),
    ]);
    if (submission.state === "refused" || submission.state === "failed") setSubmission({ state: "idle" });
  };
  const changeContact = (patch: Partial<Contact>) => {
    setContact((prev) => ({ ...prev, ...patch }));
    clear(Object.keys(patch));
  };

  const fail = (found: Errors) => {
    setErrors(found);
    const f = firstError(found);
    if (f) requestFocus(f);
  };

  const isEmpty = (f: FieldName) => !String({ ...toInput(draft, contact) }[f] ?? "").trim();

  const send = async () => {
    setErrors({});
    setSubmission({ state: "sending" });
    let reply: BookingResponse;
    try {
      const res = await fetch("/api/reservation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toInput(draft, contact)),
        signal: AbortSignal.timeout(45_000),
      });
      reply = (await res.json()) as BookingResponse;
      if (typeof reply?.ok !== "boolean" || (reply.ok && !reply.reference)) throw new Error("réponse inattendue");
    } catch {
      setSubmission({ state: "failed" });
      return;
    }
    if (reply.ok) {
      draftStorage.clear();
      window.history.replaceState(null, "", `${window.location.pathname}?${SENT}=1`);
      setSubmission({ state: "done", reference: reply.reference, email: contact.email.trim() });
      return;
    }
    setSubmission({ state: "idle" });
    switch (reply.code) {
      case "not_configured":
        setLinked(false);
        setSubmission({ state: "handoff" });
        return;
      case "error":
        setSubmission({ state: "failed" });
        return;
      case "rate_limited":
        setSubmission({ state: "refused", message: "Plusieurs demandes viennent d’être envoyées depuis votre connexion. Patientez quelques minutes, puis réessayez, ou appelez-nous." });
        return;
      case "unavailable":
        refresh();
        fail(reply.fields && firstError(reply.fields)
          ? reply.fields
          : { heure: "Ce véhicule vient d’être réservé à cette heure. Choisissez une autre heure ou un autre véhicule." });
        return;
      case "too_soon":
        setNow(Date.now());
        fail({ heure: "Ce départ est trop proche pour une demande en ligne. Choisissez une autre heure ou appelez-nous." });
        return;
      case "invalid": {
        const fields = (reply.fields ?? {}) as Errors;
        if (firstError(fields)) fail(fields);
        else setSubmission({ state: "refused", message: reply.message || "Vérifiez les informations saisies." });
      }
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submission.state === "sending") return;
    if (next) {
      // Le bouton guide d'abord vers le champ suivant ; l'erreur vient si l'on insiste ou si la saisie est fausse.
      const insist = nudged.current === next || !isEmpty(next);
      nudged.current = next;
      setErrors(insist ? { [next]: todo[next] } : {});
      requestFocus(next);
      return;
    }
    if (linked) {
      void send();
      return;
    }
    window.open(whatsappHref(whatsappMessage(draft, contact)), "_blank", "noopener");
    setSubmission({ state: "handoff" });
  };

  const restart = () => {
    setDraft(emptyDraft);
    setContact(emptyContact);
    setErrors({});
    nudged.current = null;
    setSubmission({ state: "idle" });
    setCursor(addDays(toZurich(Date.now()).date, 1));
    setReturnCursor("");
    window.history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  // Le lien « Réserver » de l'en-tête, suivi après un envoi, ouvre une nouvelle demande.
  const sent = useSearchParams().get(SENT);
  const wasSent = useRef(false);
  const followUrl = useEffectEvent(() => {
    if (wasSent.current && !sent && submission.state === "done") restart();
    wasSent.current = !!sent;
  });
  useEffect(() => followUrl(), [sent]);

  if (submission.state === "done" || submission.state === "handoff")
    return (
      <>
        <div className="h-32 bg-laque" />
        <section aria-label="Votre demande" className="bg-neige text-encre">
          <div className="wrap pb-20 pt-10 lg:pb-28 lg:pt-16">
            {submission.state === "done" ? (
              <Confirmation draft={draft} email={submission.email} reference={submission.reference} onRestart={restart} />
            ) : (
              <Handoff draft={draft} contact={contact} onEdit={() => setSubmission({ state: "idle" })} />
            )}
          </div>
        </section>
      </>
    );

  const sending = submission.state === "sending";
  const month = Number((draft.date || today).slice(5, 7));
  const calendarHasFull = monthWeeks(monthOf(cursor)).flat().some((c) => c && dayStatus(c, outbound) === "full");
  const note =
    agenda === "loading" ? "Chargement des disponibilités…"
    : agenda === "off" ? "Nous vérifierons la disponibilité quand nous recevrons votre demande."
    : agenda === "live" && calendarHasFull ? "Les jours barrés sont complets pour ce véhicule." : undefined;

  const places = [draft.depart.trim(), draft.arrivee.trim()].filter(Boolean).join(" → ");
  const when = [draft.date && formatDateShort(draft.date), draft.heure && formatTime(draft.heure)].filter(Boolean).join(" à ");

  return (
    <form noValidate onSubmit={onSubmit} aria-label="Demande de réservation">
      <section className="bg-laque text-neige">
        <div className="wrap pb-6 pt-26 lg:pb-8 lg:pt-34">
          <h1 className="display-lg">Réserver un trajet</h1>
          <p className="mt-3 text-neige/80">Un lieu, un jour, une heure. Nous vous répondons avec le prix et la confirmation.</p>
          <div className="mt-5 lg:mt-7"><SectionTrip draft={draft} errors={shown} onChange={change} /></div>
        </div>
      </section>

      <div className="bg-neige text-encre">
        <div className="wrap grid gap-x-14 gap-y-14 pb-14 pt-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:pt-14 xl:gap-x-20 xl:grid-cols-[minmax(0,1fr)_27rem]">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-12 lg:gap-14">
            <DayPicker
              name="date" title={roundTrip ? "L’aller, quel jour\u00A0?" : "Quel jour\u00A0?"} label={roundTrip ? "Jour de l’aller" : "Jour du trajet"}
              rules={outbound} today={today} value={draft.date} error={shown.date} note={note}
              onValue={(date) => change({ date, heure: keepTime(date, draft.heure, outbound) })}
              cursor={cursor} onCursor={setCursor}
            />
            <div>
              <HourPicker
                name="heure" title={"À quelle heure\u00A0?"} date={draft.date} value={draft.heure}
                onValue={(heure) => change({ heure })} rules={outbound} error={shown.heure}
              />
              {draft.type === "mise-a-disposition" && (
                <div className="mt-8 sm:max-w-80">
                  <Stepper
                    name="dureeHeures" label="Pendant combien de temps" unit="heures" min={2} max={14} value={draft.dureeHeures}
                    onValue={(dureeHeures) => change({ dureeHeures })} less="Une heure de moins" more="Une heure de plus" error={shown.dureeHeures}
                  />
                </div>
              )}
            </div>
            {roundTrip && (back ? (
              <>
                <DayPicker
                  name="retourDate" title={"Le retour, quel jour\u00A0?"} label="Jour du retour"
                  rules={back} today={today} value={draft.retourDate} error={shown.retourDate}
                  onValue={(retourDate) => change({ retourDate, retourHeure: keepTime(retourDate, draft.retourHeure, back) })}
                  cursor={maxDate(back.first, returnCursor || draft.date)} onCursor={setReturnCursor}
                />
                <HourPicker
                  name="retourHeure" title="À quelle heure revenir&#160;?" value={draft.retourHeure}
                  date={draft.retourDate && dayStatus(draft.retourDate, back) !== "out" ? draft.retourDate : ""}
                  onValue={(retourHeure) => change({ retourHeure })} rules={back} error={shown.retourHeure}
                />
              </>
            ) : (
              <p id={fieldId("retourDate")} className="border-y border-encre/15 py-5 text-granit">Le retour se choisit ici, après le jour et l’heure de l’aller.</p>
            ))}
            <SectionGroup draft={draft} errors={shown} onChange={change} />
            <SectionContact draft={draft} contact={contact} errors={shown} linked={linked} onDraft={change} onChange={changeContact} />
            {submission.state === "failed" && <Fallback draft={draft} contact={contact} onRetry={() => void send()} />}
            {submission.state === "refused" && (
              <p role="alert" className="rounded-control border border-erreur bg-white p-4 font-medium text-erreur">
                {submission.message} <PhoneLink />
              </p>
            )}
          </div>
          <aside aria-label="Récapitulatif du trajet">
            <div className="lg:sticky lg:top-26"><Ticket draft={draft} month={month} /></div>
          </aside>
        </div>
      </div>

      <div className="sticky bottom-0 z-30 border-t border-neige/15 bg-laque text-neige">
        <div className="wrap flex items-center justify-between gap-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <p className="min-w-0 leading-snug max-sm:text-[0.9375rem]">
            <span className="block truncate font-medium">{places || "Votre trajet"}</span>
            <span className="nums block truncate text-brume">{when || `${draft.passagers} passager${draft.passagers > 1 ? "s" : ""}`}</span>
          </p>
          <Button type="submit" variant={next ? "ghost" : "snow"} aria-disabled={sending} className="min-h-14 shrink-0 sm:min-w-64 max-sm:px-5">
            {sending ? (
              <><Loader2 aria-hidden size={18} strokeWidth={1.5} className="animate-spin" /> Envoi en cours</>
            ) : next ? (
              <>{nextLabels[next] ?? "Continuer"} <ArrowRight aria-hidden size={18} strokeWidth={1.5} className="max-xs:hidden" /></>
            ) : linked ? (
              "Envoyer la demande"
            ) : (
              <><MessageCircle aria-hidden size={18} strokeWidth={1.5} /> <span>Envoyer<span className="max-sm:sr-only"> par WhatsApp</span></span></>
            )}
          </Button>
        </div>
        <p role="status" className="sr-only">{sending ? "Envoi de votre demande en cours" : ""}</p>
      </div>
    </form>
  );
}

