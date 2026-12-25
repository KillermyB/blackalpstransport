"use client";

import { ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { BookingResponse } from "@/lib/booking/types";
import { site, telHref, whatsappHref } from "@/lib/site";
import { addDays, addMonths, formatDateShort, formatTime, fromZurich, maxDate, monthOf, monthWeeks, toZurich, type LocalDate } from "./dates";
import { DayPicker } from "./day-picker";
import {
  draftStorage, emptyContact, emptyDraft, firstError, groupErrors, mergeDraft, patchDraft, readDraft, schemaErrors, sentStorage, toInput, whatsappMessage,
  type Contact, type Draft, type Errors, type FieldName,
} from "./draft";
import { fieldId, PhoneLink, Stepper } from "./fields";
import { HourPicker } from "./hour-picker";
import { Confirmation, Fallback, Handoff, Refused } from "./outcome";
import { dayStatus, outboundRules, returnRules, scheduleErrors, slotStatus, snapTime, type Rules } from "./schedule";
import { SectionContact } from "./section-contact";
import { SectionGroup } from "./section-group";
import { SectionTrip } from "./section-trip";
import { Ticket } from "./ticket";
import { useAvailability } from "./use-availability";
import "./booking.css";

type Submission =
  | { state: "idle" }
  | { state: "sending" }
  /** Le trajet tel qu'il est parti ; l'adresse manque si la page a été rechargée depuis */
  | { state: "done"; reference: string; draft: Draft; emailSent: boolean; email?: string }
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
const TITLE_ID = "b-titre";

const noSubscription = () => () => {};
type Props = { initial: Partial<Draft>; /** L'agenda Google est relié */ linked: boolean; /** Heure du serveur, pour que son rendu et celui du navigateur concordent */ serverNow: number };

/** Le brouillon vit dans le navigateur : il est lu une fois la page active. */
export function BookingForm(props: Props) {
  const active = useSyncExternalStore(noSubscription, () => true, () => false);
  return <Flow key={active ? "actif" : "serveur"} {...props} active={active} />;
}

function startingDraft(link: Partial<Draft>, active: boolean, now: number): Draft {
  const d = mergeDraft(active ? readDraft(draftStorage.load(), toZurich(now).date) : {}, link);
  return link.heure && d.date ? { ...d, heure: snapTime(d.date, link.heure, outboundRules(d, now, [])) } : d;
}

const typedFields = ["depart", "arrivee", "nom", "telephone", "email"] as const;

/** Ce qui a été saisi pendant que la page se chargeait encore, relu avant que le formulaire actif prenne la place. */
function typedEarly() {
  const values: Partial<Draft & Contact> = {};
  for (const name of typedFields) {
    const el = document.getElementById(fieldId(name));
    if (el instanceof HTMLInputElement && el.value && el.value !== el.defaultValue) values[name] = el.value;
  }
  const type = document.querySelector<HTMLInputElement>("form input[name='type']:checked");
  if (type && !type.defaultChecked) values.type = type.value as Draft["type"];
  const { depart, arrivee, type: kind, ...contact } = values;
  const trip = Object.fromEntries(Object.entries({ depart, arrivee, type: kind }).filter(([, v]) => v)) as Partial<Draft>;
  return { trip, contact, focus: typedFields.find((name) => document.activeElement?.id === fieldId(name)) };
}

/** Garde l'heure choisie si elle est encore libre le nouveau jour. */
const keepTime = (date: LocalDate, time: string, rules: Rules) => {
  const ms = time ? fromZurich(date, time) : null;
  return ms !== null && slotStatus(ms, rules) === "free" ? time : "";
};

function Flow({ initial, linked: linkedAtStart, serverNow, active }: Props & { active: boolean }) {
  const params = useSearchParams();
  const sent = params.get(SENT);
  const [now, setNow] = useState(() => (active ? Date.now() : serverNow));
  const [early] = useState(() => (active ? typedEarly() : null));
  const [draft, setDraft] = useState(() => {
    // Au retour en arrière, Next rend les valeurs du lien d'origine alors que l'adresse ne les porte plus : le brouillon, plus récent, l'emporte.
    const d = startingDraft(!active || params.toString() ? initial : {}, active, now);
    return early ? patchDraft(d, early.trip) : d;
  });
  const [contact, setContact] = useState<Contact>({ ...emptyContact, ...early?.contact });
  const [errors, setErrors] = useState<Errors>({});
  const [submission, setSubmission] = useState<Submission>(() => {
    const kept = active && sent ? sentStorage.load() : null;
    return kept ? { state: "done", ...kept } : { state: "idle" };
  });
  const [linked, setLinked] = useState(linkedAtStart);
  const today = toZurich(now).date;
  const [cursor, setCursor] = useState<LocalDate>(() => draft.date || addDays(today, 1));
  const [returnCursor, setReturnCursor] = useState<LocalDate | "">(draft.retourDate);

  const wasSent = useRef(submission.state === "done");
  const focusNext = useRef<FieldName | "titre" | null>(early?.focus ?? null);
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
  const live = { ...scheduleErrors(draft, now, busy), ...groupErrors(draft) };
  const shown: Errors = { ...errors, ...live };

  const missing = (): Errors => {
    const found: Errors = { ...schemaErrors(draft, contact), ...live };
    if (roundTrip && !live.retourDate) {
      delete found.retourDate;
      if (!draft.retourDate) found.retourDate = "Choisissez le jour du retour.";
      else if (!draft.retourHeure) found.retourHeure = "Choisissez l’heure du retour.";
    }
    // Par WhatsApp, le numéro du visiteur suffit pour lui répondre.
    if (!linked) { delete found.telephone; delete found.email; }
    return found;
  };
  const todo = missing();
  const next = firstError(todo);

  const requestFocus = (target: FieldName | "titre") => {
    focusNext.current = target;
    setFocusRound((n) => n + 1);
  };

  useEffect(() => {
    if (!active) return;
    // Une seule fois : les valeurs de l'adresse sont déjà lues, et le brouillon les garde.
    if (!wasSent.current) window.history.replaceState(null, "", window.location.pathname);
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
    if (target === "titre") {
      document.getElementById(TITLE_ID)?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const el = document.getElementById(fieldId(target)) ?? document.getElementById(fieldId("retourDate"));
    // Le choix déjà fait d'abord, sinon la première case libre.
    const wanted = ["[aria-pressed='true']:not(:disabled), input:checked", "[tabindex='0']", "button:not(:disabled), input:not(:disabled)"];
    const goal = el?.matches("input, textarea, button") ? el : wanted.map((s) => el?.querySelector<HTMLElement>(s)).find(Boolean);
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
    if (submission.state === "refused") setSubmission({ state: "idle" });
  };

  const fail = (found: Errors) => {
    setErrors(found);
    const f = firstError(found);
    if (f) requestFocus(f);
  };

  const isEmpty = (f: FieldName) => !String({ ...toInput(draft, contact) }[f] ?? "").trim();

  const failed = () => {
    // Un champ piège rempli tout seul par le navigateur ne doit pas bloquer aussi le second envoi.
    setContact((prev) => ({ ...prev, ba_controle: "" }));
    setSubmission({ state: "failed" });
  };

  const send = async () => {
    setErrors({});
    setSubmission({ state: "sending" });
    let reply: BookingResponse;
    try {
      const res = await fetch("/api/reservation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toInput(draft, contact)),
        signal: AbortSignal.timeout(65_000),
      });
      reply = (await res.json()) as BookingResponse;
      if (typeof reply?.ok !== "boolean" || (reply.ok && !reply.reference)) throw new Error("réponse inattendue");
    } catch {
      failed();
      return;
    }
    if (reply.ok) {
      const emailSent = reply.emailSent !== false;
      draftStorage.clear();
      sentStorage.save({ reference: reply.reference, draft, emailSent });
      window.history.replaceState(null, "", `${window.location.pathname}?${SENT}=1`);
      setSubmission({ state: "done", reference: reply.reference, draft, emailSent, email: contact.email.trim() });
      return;
    }
    setSubmission({ state: "idle" });
    switch (reply.code) {
      case "not_configured":
        setLinked(false);
        setSubmission({ state: "handoff" });
        return;
      case "error":
        failed();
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
    sentStorage.clear();
    window.history.replaceState(null, "", window.location.pathname);
    requestFocus("titre");
  };

  // Le lien « Réserver » de l'en-tête, suivi après un envoi, ouvre une nouvelle demande.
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
              <Confirmation draft={submission.draft} email={submission.email} emailSent={submission.emailSent} reference={submission.reference} onRestart={restart} />
            ) : (
              <Handoff draft={draft} contact={contact} onEdit={() => { setSubmission({ state: "idle" }); requestFocus("titre"); }} />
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
  const [weekday, ...day] = draft.date ? formatDateShort(draft.date).split(" ") : [];
  const when = [day.join(" "), draft.heure && formatTime(draft.heure)].filter(Boolean).join(" à ");

  return (
    <form noValidate onSubmit={onSubmit} aria-label="Demande de réservation">
      <section className="bg-laque text-neige">
        <div className="wrap pb-6 pt-26 lg:pb-8 lg:pt-34">
          <h1 id={TITLE_ID} tabIndex={-1} className="display-lg outline-none">Réserver un trajet</h1>
          <p className="mt-3 text-neige/80">Un lieu, un jour, une heure. Nous vous répondons avec le prix et la confirmation.</p>
          <noscript>
            <p className="mt-4 max-w-[60ch] rounded-control border border-neige/30 p-4">
              Ce formulaire a besoin de JavaScript. Sans lui, réservez au{" "}
              <a href={telHref} className="nums underline underline-offset-4">{site.phone}</a> ou <a href={whatsappHref()} className="underline underline-offset-4">sur WhatsApp</a>.
            </p>
          </noscript>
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
                name="heure" title={draft.type === "mise-a-disposition" ? "À quelle heure commencer\u00A0?" : "À quelle heure partir\u00A0?"} date={draft.date} value={draft.heure}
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
            {roundTrip && (back && back.first > back.last ? (
              <p id={fieldId("retourDate")} className="border-y border-encre/15 py-5">
                Le retour tombe au-delà des dates ouvertes en ligne. Appelez-nous au <PhoneLink />.
              </p>
            ) : back ? (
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
            {submission.state === "refused" && <Refused message={submission.message} />}
          </div>
          <aside aria-label="Récapitulatif du trajet">
            <div className="lg:sticky lg:top-26"><Ticket draft={draft} month={month} /></div>
          </aside>
        </div>
      </div>

      <div className="booking-bar sticky bottom-0 z-30 border-t border-neige/15 bg-laque text-neige">
        <div className="wrap flex items-center justify-between gap-5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3">
          <p className="min-w-0 leading-snug max-sm:text-[0.9375rem]">
            <span className="block truncate font-medium">{places || "Votre trajet"}</span>
            <span className="nums block truncate text-brume">{weekday && <span className="max-[23rem]:hidden">{weekday} </span>}{when || `${draft.passagers} passager${draft.passagers > 1 ? "s" : ""}`}</span>
          </p>
          {/* Avant que la page soit active, un envoi mettrait les coordonnées dans l'adresse. */}
          <Button type={active ? "submit" : "button"} variant={next ? "ghost" : "snow"} aria-disabled={sending} className="min-h-14 shrink-0 sm:min-w-64 max-sm:px-5 max-[23rem]:px-4">
            {sending ? (
              <><Loader2 aria-hidden size={18} strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" /> Envoi en cours</>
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

