"use client";

import { ArrowLeft, ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { BookingResponse } from "@/lib/booking/types";
import { vehicleById } from "@/lib/fleet";
import { site, telHref, whatsappHref } from "@/lib/site";
import { addDays, formatDate, formatDateShort, formatDuration, formatTime, fromZurich, monthOf, toZurich, type LocalDate } from "./dates";
import { DayPicker } from "./day-picker";
import {
  draftStorage, emptyContact, emptyDraft, firstError, groupErrors, mergeDraft, patchDraft, readDraft, schemaErrors, sentStorage, toInput, whatsappMessage,
  type Contact, type Draft, type Errors, type FieldName,
} from "./draft";
import { fieldId, PhoneLink, Stepper } from "./fields";
import { HourPicker } from "./hour-picker";
import { Confirmation, Fallback, Handoff, Refused } from "./outcome";
import { dayStatus, outboundRules, returnRules, scheduleErrors, slotStatus, snapTime, type Rules } from "./schedule";
import { draftRoute, RouteRail } from "./route-rail";
import { SectionContact } from "./section-contact";
import { SectionGroup } from "./section-group";
import { SectionTrip } from "./section-trip";
import { blocking, firstStep, furthest, rank, stepAfter, stepOf, stepsOf, type Step } from "./steps";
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

const SENT = "envoyee";
const STEP = "etape";
const TITLE_ID = "b-titre";
const urlOf = (step: Step) => window.location.pathname + (step === "trajet" ? "" : `?${STEP}=${step}`);

const noSubscription = () => () => {};
type Props = { /** L'agenda Google est relié */ linked: boolean };

/** Le brouillon et les valeurs du lien sont lus une fois la page active. */
export function BookingForm(props: Props) {
  const active = useSyncExternalStore(noSubscription, () => true, () => false);
  return active ? <Live {...props} /> : <Flow {...props} initial={{}} params={noParams} active={false} />;
}
const noParams = new URLSearchParams();
const fromLink = ["depart", "arrivee", "date", "heure", "passagers", "fauteuils", "vehicule", "type", "dureeHeures", "retourDate", "retourHeure"];

function Live(props: Props) {
  const params = useSearchParams();
  const [initial] = useState(() => readDraft(Object.fromEntries(fromLink.map((k) => [k, params.get(k) ?? undefined])), toZurich(Date.now()).date));
  return <Flow {...props} initial={initial} params={params} active />;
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

/** Ce qui manque encore ou ne va pas, question par question. */
function problems(draft: Draft, contact: Contact, live: Errors, linked: boolean): Errors {
  const found: Errors = { ...schemaErrors(draft, contact), ...live };
  if (draft.type === "aller-retour" && !live.retourDate) {
    delete found.retourDate;
    if (!draft.retourDate) found.retourDate = "Choisissez le jour du retour.";
    else if (!draft.retourHeure) found.retourHeure = "Choisissez l’heure du retour.";
  }
  // Par WhatsApp, le numéro du visiteur suffit pour lui répondre.
  if (!linked) { delete found.telephone; delete found.email; }
  return found;
}

/** Un jour lointain, venu d'un lien ou d'un brouillon, ouvre la liste autour de lui. */
const cursorFor = (date: string, today: LocalDate) => (date > addDays(today, 13) ? addDays(date, -3) : "");

/** Garde l'heure choisie si elle est encore libre le nouveau jour. */
const keepTime = (date: LocalDate, time: string, rules: Rules) => {
  const ms = time ? fromZurich(date, time) : null;
  return ms !== null && slotStatus(ms, rules) === "free" ? time : "";
};

function Flow({ initial, params, linked: linkedAtStart, active }: Props & { initial: Partial<Draft>; params: URLSearchParams; active: boolean }) {
  const sent = params.get(SENT);
  const etape = params.get(STEP);
  const [now, setNow] = useState(() => Date.now());
  const tick = useCallback(() => setNow(Date.now()), []);
  const [early] = useState(() => (active ? typedEarly() : null));
  const [draft, setDraft] = useState(() => {
    // Au retour en arrière, Next rend les valeurs du lien d'origine alors que l'adresse ne les porte plus : le brouillon, plus récent, l'emporte.
    const d = startingDraft(!active || (params.toString() && !etape) ? initial : {}, active, now);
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
  const [cursor, setCursor] = useState<LocalDate | "">(() => cursorFor(draft.date, today));
  const [returnCursor, setReturnCursor] = useState<LocalDate | "">(() => cursorFor(draft.retourDate, today));
  const [step, setStep] = useState<Step>(() =>
    firstStep(draft.type, problems(draft, contact, scheduleErrors(draft, now, []), linkedAtStart), !!(initial.passagers || initial.vehicule), etape));
  /** Question la plus avancée déjà vue */
  const [reached, setReached] = useState(step);
  const [move, setMove] = useState<"next" | "back">();
  /** Question que porte l'adresse */
  const urlStep = useRef(etape);
  const leap = useRef(0);

  const wasSent = useRef(submission.state === "done");
  const focusNext = useRef<FieldName | "titre" | null>(early?.focus ?? null);
  const [focusRound, setFocusRound] = useState(0);

  // Les mois des jours montrés et des jours choisis.
  const roundTrip = draft.type === "aller-retour";
  const shownDays = [today, cursor, draft.date, ...(roundTrip ? [returnCursor, draft.retourDate] : [])].filter(Boolean);
  const months = shownDays.flatMap((d) => [monthOf(d), monthOf(addDays(d, 16))]);
  const { busy, refresh } = useAvailability(active && linked ? draft.vehicule : null, months);

  const outbound = outboundRules(draft, now, busy);
  const back = roundTrip ? returnRules(draft, now, busy) : null;
  const live = { ...scheduleErrors(draft, now, busy), ...groupErrors(draft) };
  const shown: Errors = { ...errors, ...live };

  const todo = problems(draft, contact, live, linked);
  const steps = stepsOf(draft.type);
  const limit = furthest(draft.type, todo);

  const requestFocus = (target: FieldName | "titre") => {
    focusNext.current = target;
    setFocusRound((n) => n + 1);
  };

  /** Ouvre une question ; le retour du navigateur ramène à la précédente. */
  const open = (target: Step, { record = true, focus = "titre" }: { record?: boolean; focus?: FieldName | "titre" } = {}) => {
    window.clearTimeout(leap.current);
    setMove(rank(target) < rank(step) ? "back" : "next");
    setStep(target);
    setReached((r) => (rank(target) > rank(r) ? target : r));
    if (record && target !== step) {
      urlStep.current = target === "trajet" ? null : target;
      window.history.pushState(null, "", urlOf(target));
    }
    requestFocus(focus);
  };

  useEffect(() => {
    if (!active) return;
    // Une seule fois : les valeurs de l'adresse sont déjà lues, et le brouillon les garde.
    if (!wasSent.current) {
      const url = urlOf(step);
      urlStep.current = step === "trajet" ? null : step;
      window.history.replaceState(null, "", url);
    }
    const timer = window.setInterval(tick, 30_000);
    return () => { window.clearInterval(timer); window.clearTimeout(leap.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, tick]);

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
    (el && goal !== el && el.offsetHeight < window.innerHeight * 0.6 ? el : goal)?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "instant" });
  }, [focusRound]);

  const clear = (keys: string[]) =>
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !keys.includes(k))));

  const change = (patch: Partial<Draft>) => {
    window.clearTimeout(leap.current);
    setDraft((prev) => patchDraft(prev, patch));
    clear([
      ...Object.keys(patch),
      ...(patch.type ? ["arrivee", "dureeHeures", "retourDate", "retourHeure"] : []),
      ...(patch.fauteuils !== undefined ? ["passagers"] : []),
      ...(patch.vehicule ? ["heure", "retourHeure"] : []),
    ]);
    if (submission.state === "refused" || submission.state === "failed") setSubmission({ state: "idle" });
  };
  /** Lieu choisi d'une touche : quand le trajet est complet, la question suivante vient seule, la première fois. */
  const pick = (patch: Partial<Draft>) => {
    change(patch);
    const d = patchDraft(draft, patch);
    if (reached !== "trajet" || d.type === "mise-a-disposition" || blocking("trajet", schemaErrors(d, contact))) return;
    leap.current = window.setTimeout(() => open("horaire"), 650);
  };
  const changeContact = (patch: Partial<Contact>) => {
    setContact((prev) => ({ ...prev, ...patch }));
    clear(Object.keys(patch));
    if (submission.state === "refused") setSubmission({ state: "idle" });
  };

  /** Amène au champ, dans sa question. */
  const show = (f: FieldName) => (stepOf(f) === step ? requestFocus(f) : open(stepOf(f), { focus: f }));

  const fail = (found: Errors) => {
    setErrors(found);
    const f = firstError(found);
    if (f) show(f);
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
        tick();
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
    const bad = blocking(step, todo);
    if (bad) {
      // Touche Entrée dans un champ : on passe au suivant, sans reproche s'il est encore vide.
      const moving = document.activeElement instanceof HTMLInputElement && document.activeElement.id !== fieldId(bad) && isEmpty(bad);
      setErrors(moving ? {} : { [bad]: todo[bad] });
      show(bad);
      return;
    }
    setErrors({});
    if (step !== "contact") {
      open(stepAfter(step, reached, draft.type, todo));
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
    setSubmission({ state: "idle" });
    setCursor("");
    setReturnCursor("");
    setStep("trajet");
    setReached("trajet");
    setMove(undefined);
    urlStep.current = null;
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

  // Retour et avance du navigateur, ou lien « Réserver » de l'en-tête.
  const followStep = useEffectEvent(() => {
    if (urlStep.current === etape || submission.state === "done") return;
    urlStep.current = etape;
    const wanted = steps.find((s) => s === etape) ?? "trajet";
    const target = rank(wanted) > rank(limit) ? limit : wanted;
    if (target !== step) open(target, { record: false });
  });
  useEffect(() => {
    const timer = window.setTimeout(() => followStep());
    return () => window.clearTimeout(timer);
  }, [etape]);

  if (submission.state === "done" || submission.state === "handoff")
    return (
      <section aria-label="Votre demande" className="flex min-h-svh flex-col justify-center bg-laque text-neige">
        <div className="wrap pb-8 pt-22">
          {submission.state === "done" ? (
            <Confirmation draft={submission.draft} email={submission.email} emailSent={submission.emailSent} reference={submission.reference} onRestart={restart} />
          ) : (
            <Handoff draft={draft} contact={contact} onEdit={() => { setSubmission({ state: "idle" }); requestFocus("titre"); }} />
          )}
        </div>
      </section>
    );

  const sending = submission.state === "sending";
  const chartered = draft.type === "mise-a-disposition";
  const ready = !blocking(step, todo);
  const before = steps[steps.indexOf(step) - 1];
  const { route } = draftRoute(draft);
  const ride = route && `${route.km}\u00A0km, environ ${formatDuration(route.minutes)} sans trafic`;
  const at = (date: string, time: string) => `${formatDate(date)} à\u00A0${formatTime(time)}`;
  const brief = (date: string, time: string) => `${formatDateShort(date).replaceAll(" ", "\u00A0")} à\u00A0${formatTime(time)}`;
  const taken = live.heure ?? live.retourHeure;

  const questions: Record<Step, { title: string; detail?: ReactNode; body: ReactNode }> = {
    trajet: {
      title: "Où allez-vous\u00A0?",
      body: <SectionTrip draft={draft} errors={shown} onChange={change} onPick={pick} />,
    },
    horaire: {
      title: chartered ? "Quand commencer\u00A0?" : "Quand partez-vous\u00A0?",
      detail: chartered ? undefined : ride,
      body: (
        <>
          <DayPicker
            name="date" label={roundTrip ? "Jour de l’aller" : "Jour du trajet"} rules={outbound} value={draft.date} error={shown.date}
            onValue={(date) => change({ date, heure: keepTime(date, draft.heure, outbound) })} cursor={cursor} onCursor={setCursor}
          />
          <div className="mt-3 md:mt-4">
            <HourPicker name="heure" label="Heure de départ" date={draft.date} value={draft.heure} onValue={(heure) => change({ heure })} rules={outbound} error={shown.heure} />
          </div>
          {chartered && (
            <div className="mx-auto mt-3 max-w-60">
              <Stepper
                name="dureeHeures" label="Pendant combien de temps" unit="heures" min={2} max={14} value={draft.dureeHeures}
                onValue={(dureeHeures) => change({ dureeHeures })} less="Une heure de moins" more="Une heure de plus" error={shown.dureeHeures}
              />
            </div>
          )}
        </>
      ),
    },
    retour: {
      title: "Et le retour\u00A0?",
      detail: draft.date && draft.heure ? `Aller le ${at(draft.date, draft.heure)}` : undefined,
      body:
        !back || back.first > back.last ? (
          <p id={fieldId("retourDate")} className="text-center">
            Le retour tombe au-delà des dates ouvertes en ligne. Appelez-nous au <PhoneLink />.
          </p>
        ) : (
          <>
            <DayPicker
              name="retourDate" label="Jour du retour" rules={back} value={draft.retourDate} error={shown.retourDate}
              onValue={(retourDate) => change({ retourDate, retourHeure: keepTime(retourDate, draft.retourHeure, back) })}
              cursor={returnCursor || draft.date} onCursor={setReturnCursor}
            />
            <div className="mt-3 md:mt-4">
              <HourPicker
                name="retourHeure" label="Heure du retour" value={draft.retourHeure}
                date={draft.retourDate && dayStatus(draft.retourDate, back) !== "out" ? draft.retourDate : ""}
                onValue={(retourHeure) => change({ retourHeure })} rules={back} error={shown.retourHeure}
              />
            </div>
          </>
        ),
    },
    vehicule: {
      title: "Combien de personnes\u00A0?",
      body: (
        <>
          <SectionGroup draft={draft} errors={shown} onChange={change} />
          <div role="status" className="text-center">
            {taken && (
              <p className="mt-3 font-medium text-erreur-clair">
                {taken}{" "}
                <button type="button" onClick={() => show(live.heure ? "heure" : "retourHeure")} className="min-h-11 text-neige underline underline-offset-4">Changer l’heure</button>
              </p>
            )}
          </div>
        </>
      ),
    },
    contact: {
      title: linked ? "Où vous répondre\u00A0?" : "À quel nom\u00A0?",
      detail: draft.date && draft.heure && draft.vehicule && (
        <>
          {[draft.depart.trim(), draft.arrivee.trim()].filter(Boolean).join(" → ")}, {brief(draft.date, draft.heure)}
          {roundTrip && draft.retourDate && draft.retourHeure && `, retour ${brief(draft.retourDate, draft.retourHeure)}`}
          {chartered && `, ${draft.dureeHeures}\u00A0heures`}, {vehicleById(draft.vehicule).name.replace("Mercedes ", "").replace(" ", "\u00A0")} pour {draft.passagers}
        </>
      ),
      body: (
        <>
          <SectionContact draft={draft} contact={contact} errors={shown} linked={linked} onDraft={change} onChange={changeContact} />
          <div className="mx-auto mt-6 max-w-[44rem]">
            {submission.state === "failed" && <Fallback draft={draft} contact={contact} onRetry={() => void send()} />}
            {submission.state === "refused" && <Refused message={submission.message} />}
          </div>
        </>
      ),
    },
  };
  const question = questions[step];

  return (
    <form noValidate onSubmit={onSubmit} aria-label="Demande de réservation" className="booking-stage flex min-h-svh flex-col bg-laque text-neige">
      <h1 className="sr-only">Réserver un trajet</h1>
      {/* Page rechargée au milieu : la question ouverte n'est connue qu'une fois le brouillon relu. */}
      <div className={`wrap flex flex-1 flex-col pt-20 ${!active && etape ? "invisible" : ""}`}>
        <RouteRail draft={draft} step={step} reached={reached} limit={limit} onStep={(s) => { setErrors({}); open(s); }} />
        <div key={step} data-move={move} className="booking-panel mx-auto flex w-full max-w-[60rem] flex-1 flex-col justify-center">
          <h2 id={TITLE_ID} tabIndex={-1} className="booking-title text-center outline-none">{question.title}</h2>
          {question.detail && <p className="nums mx-auto mt-1.5 max-w-[92ch] text-center text-balance leading-snug text-brume">{question.detail}</p>}
          <noscript>
            <p className="mx-auto mt-4 max-w-[60ch] text-center">
              Ce formulaire a besoin de JavaScript. Sans lui, réservez au{" "}
              <a href={telHref} className="nums underline underline-offset-4">{site.phone}</a> ou <a href={whatsappHref()} className="underline underline-offset-4">sur WhatsApp</a>.
            </p>
          </noscript>
          <div className="booking-body">{question.body}</div>
        </div>
      </div>

      <div className="booking-bar sticky bottom-0 z-30 bg-laque">
        <div className="wrap flex justify-center gap-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 [@media(max-height:46rem)]:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {before && (
            <Button variant="ghost" aria-label="Question précédente" onClick={() => { setErrors({}); open(before); }} className="min-h-14 w-14 shrink-0 px-0! sm:w-auto sm:px-6!">
              <ArrowLeft aria-hidden size={18} strokeWidth={1.5} /> <span className="max-sm:hidden">Précédent</span>
            </Button>
          )}
          {/* Avant que la page soit active, un envoi mettrait les coordonnées dans l'adresse. */}
          <Button type={active ? "submit" : "button"} variant={ready ? "snow" : "ghost"} aria-disabled={sending} className="min-h-14 flex-1 sm:min-w-64 sm:flex-none">
            {sending ? (
              <><Loader2 aria-hidden size={18} strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" /> Envoi en cours</>
            ) : step !== "contact" ? (
              <>Continuer <ArrowRight aria-hidden size={18} strokeWidth={1.5} /></>
            ) : linked ? (
              "Envoyer la demande"
            ) : (
              <><MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Envoyer par WhatsApp</>
            )}
          </Button>
        </div>
        <p role="status" className="sr-only">{sending ? "Envoi de votre demande en cours" : ""}</p>
      </div>
    </form>
  );
}
