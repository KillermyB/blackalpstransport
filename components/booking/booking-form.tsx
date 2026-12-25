"use client";

import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { BookingResponse } from "@/lib/booking/types";
import { addDays, addMonths, monthOf, toZurich, type LocalDate } from "./dates";
import {
  draftStorage, emptyContact, emptyDraft, firstError, patchDraft, readDraft, schemaErrors, stepNames, toInput,
  type Contact, type Draft, type Errors, type FieldName, type StepNumber,
} from "./draft";
import { fieldId, PhoneLink } from "./fields";
import { Confirmation, Fallback } from "./outcome";
import { dayStatus, outboundRules, scheduleErrors } from "./schedule";
import { StepContact } from "./step-contact";
import { StepSchedule } from "./step-schedule";
import { StepTrip } from "./step-trip";
import { Recap, SummaryLine, SummaryPanel } from "./summary";
import { useAvailability } from "./use-availability";

type Submission =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "done"; reference: string; email: string }
  | { state: "failed"; code: "not_configured" | "error" }
  | { state: "refused"; message: string };

const steps: StepNumber[] = [1, 2, 3];
const isStep = (n: number): n is StepNumber => n === 1 || n === 2 || n === 3;
const stepFromUrl = (): StepNumber => {
  const n = Number(new URLSearchParams(window.location.search).get("etape"));
  return isStep(n) ? n : 1;
};
const urlOf = (step: StepNumber) => window.location.pathname + (step > 1 ? `?etape=${step}` : "");

/** Dernière étape que les réponses déjà données permettent d'ouvrir. */
function reachable(wanted: StepNumber, d: Draft): StepNumber {
  if (wanted > 1 && Object.keys(schemaErrors(1, d)).length) return 1;
  if (wanted > 2 && Object.keys(schemaErrors(2, d)).length) return 2;
  return wanted;
}

const noSubscription = () => () => {};

/** Le brouillon vit dans le navigateur : il est lu une fois la page active. */
export function BookingForm({ initial }: { initial: Partial<Draft> }) {
  const active = useSyncExternalStore(noSubscription, () => true, () => false);
  return <Flow key={active ? "actif" : "serveur"} initial={initial} active={active} />;
}

function startingDraft(initial: Partial<Draft>, active: boolean): Draft {
  if (!active) return patchDraft(emptyDraft, initial);
  const stored = readDraft(draftStorage.load(), toZurich(Date.now()).date);
  // Une nouvelle date dans l'adresse rend caduques les heures du brouillon.
  if (initial.date) for (const k of ["heure", "retourDate", "retourHeure"] as const) delete stored[k];
  return patchDraft(emptyDraft, { ...stored, ...initial });
}

function Flow({ initial, active }: { initial: Partial<Draft>; active: boolean }) {
  const [draft, setDraft] = useState(() => startingDraft(initial, active));
  const [contact, setContact] = useState<Contact>(emptyContact);
  const [step, setStep] = useState<StepNumber>(() => (active ? reachable(stepFromUrl(), draft) : 1));
  const [errors, setErrors] = useState<Errors>({});
  const [submission, setSubmission] = useState<Submission>({ state: "idle" });
  const [now, setNow] = useState(() => Date.now());
  const [cursor, setCursor] = useState<LocalDate>(() => draft.date || addDays(toZurich(now).date, 1));

  const [returnCursor, setReturnCursor] = useState<LocalDate | "">(draft.retourDate);

  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const focusNext = useRef<"heading" | FieldName | null>(null);
  const [focusRound, setFocusRound] = useState(0);

  // Mois affichés et suivant, plus ceux des jours choisis (un trajet peut passer minuit).
  const months = [monthOf(cursor), addMonths(monthOf(cursor), 1)];
  for (const d of [draft.date, draft.retourDate, draft.type === "aller-retour" && returnCursor]) if (d) months.push(monthOf(d), monthOf(addDays(d, 1)));
  const { busy, status: agenda, refresh } = useAvailability(step > 1 ? draft.vehicule : null, months);

  const live = scheduleErrors(draft, now, busy);
  const shown: Errors = { ...errors, ...live };

  const requestFocus = (target: "heading" | FieldName) => {
    focusNext.current = target;
    setFocusRound((n) => n + 1);
  };

  useEffect(() => {
    if (!active) return;
    window.history.replaceState(null, "", urlOf(step));
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
    // Une seule fois : l'adresse d'arrivée est nettoyée, les valeurs sont déjà lues.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (active && submission.state !== "done") draftStorage.save(draft);
  }, [active, draft, submission.state]);

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (!target) return;
    if (target === "heading") {
      heading.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start", behavior: "instant" });
      return;
    }
    const el = document.getElementById(fieldId(target));
    const focusable = "input:not(:disabled), select:not(:disabled), button, [tabindex='0']";
    const goal = el?.matches("input, select, textarea, button") ? el : el?.querySelector<HTMLElement>(focusable);
    goal?.focus({ preventScroll: true });
    (goal ?? el)?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [focusRound]);

  const clear = (keys: string[]) =>
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !keys.includes(k))));

  const change = (patch: Partial<Draft>) => {
    const keys = Object.keys(patch);
    setDraft((prev) => patchDraft(prev, patch));
    clear([
      ...keys,
      ...(patch.type ? ["arrivee", "dureeHeures", "retourDate"] : []),
      ...(patch.fauteuils !== undefined ? ["passagers"] : []),
      ...(patch.vehicule ? ["heure", "retourHeure"] : []),
      ...(patch.retourHeure ? ["retourDate"] : []),
    ]);
    if (submission.state === "refused" || submission.state === "failed") setSubmission({ state: "idle" });
  };
  const changeContact = (patch: Partial<Contact>) => {
    setContact((prev) => ({ ...prev, ...patch }));
    clear(Object.keys(patch));
  };

  const goTo = (to: StepNumber) => {
    if (to === step) return;
    window.history[to > step ? "pushState" : "replaceState"](null, "", urlOf(to));
    setErrors({});
    setSubmission({ state: "idle" });
    setStep(to);
    if (to === 2 && !draft.date) {
      // Ouvre le calendrier sur un mois où il reste de la place.
      const rules = outboundRules(draft, now, busy);
      const today = toZurich(now).date;
      setCursor([today, addDays(today, 1)].find((d) => dayStatus(d, rules) === "free") ?? today);
    }
    requestFocus("heading");
  };

  const fail = (at: StepNumber, found: Errors) => {
    setErrors(found);
    const f = firstError(at, found);
    if (f) requestFocus(f);
  };

  const send = async () => {
    const found: Errors = { ...schemaErrors(1, draft), ...schemaErrors(2, draft), ...live, ...schemaErrors(3, draft, contact) };
    const wrongStep = steps.find((s) => firstError(s, found));
    if (wrongStep) {
      if (wrongStep !== step) goTo(wrongStep);
      fail(wrongStep, found);
      return;
    }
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
      setSubmission({ state: "failed", code: "error" });
      return;
    }
    if (reply.ok) {
      draftStorage.clear();
      setSubmission({ state: "done", reference: reply.reference, email: contact.email.trim() });
      return;
    }
    switch (reply.code) {
      case "not_configured":
      case "error":
        setSubmission({ state: "failed", code: reply.code });
        return;
      case "rate_limited":
        setSubmission({ state: "refused", message: "Plusieurs demandes viennent d’être envoyées depuis votre connexion. Patientez quelques minutes, puis réessayez, ou appelez-nous." });
        return;
      case "unavailable":
        refresh();
        goTo(2);
        fail(2, reply.fields && firstError(2, reply.fields)
          ? reply.fields
          : { heure: "Ce véhicule vient d’être réservé à cette heure. Choisissez une autre heure ou un autre véhicule." });
        return;
      case "too_soon":
        setNow(Date.now());
        goTo(2);
        fail(2, { heure: "Ce départ est trop proche pour une demande en ligne. Choisissez une autre heure ou appelez-nous." });
        return;
      case "invalid": {
        const fields = (reply.fields ?? {}) as Errors;
        const at = steps.find((s) => firstError(s, fields));
        if (!at) {
          setSubmission({ state: "refused", message: reply.message || "Vérifiez les informations saisies." });
          return;
        }
        setSubmission({ state: "idle" });
        if (at !== step) goTo(at);
        fail(at, fields);
      }
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (submission.state === "sending") return;
    if (step === 3) {
      void send();
      return;
    }
    const found = step === 2 ? { ...schemaErrors(2, draft), ...live } : schemaErrors(1, draft);
    if (firstError(step, found)) fail(step, found);
    else goTo((step + 1) as StepNumber);
  };

  const restart = () => {
    setDraft(emptyDraft);
    setContact(emptyContact);
    setErrors({});
    setSubmission({ state: "idle" });
    setCursor(addDays(toZurich(Date.now()).date, 1));
    setReturnCursor("");
    window.history.replaceState(null, "", urlOf(1));
    setStep(1);
    requestFocus("heading");
  };

  // Boutons précédent et suivant du navigateur, ou lien « Réserver » de la page.
  const urlStep = useSearchParams().get("etape");
  const followUrl = useEffectEvent(() => {
    const wanted = stepFromUrl();
    if (!active || wanted === step) return;
    if (submission.state === "done") {
      restart();
      return;
    }
    const to = reachable(wanted, draft);
    if (to !== wanted) window.history.replaceState(null, "", urlOf(to));
    setStep(to);
    setErrors({});
    setSubmission({ state: "idle" });
    requestFocus("heading");
  });
  useEffect(() => {
    // L'adresse est ici un système externe : l'étape la suit.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    followUrl();
  }, [urlStep]);

  if (submission.state === "done")
    return <Confirmation draft={draft} email={submission.email} reference={submission.reference} onRestart={restart} />;

  const sending = submission.state === "sending";
  return (
    <div ref={top} className="scroll-mt-24 grid gap-x-14 lg:grid-cols-[minmax(0,1fr)_21rem] xl:gap-x-20 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <form noValidate onSubmit={onSubmit} aria-labelledby="b-etape" className="relative min-w-0">
        <Progress step={step} onStep={goTo} disabled={sending} />

        <h2 id="b-etape" ref={heading} tabIndex={-1} className="display-md mb-6 mt-9 outline-none">
          <span className="sr-only">Étape {step} sur 3&nbsp;: </span>
          {{ 1: "Où allez-vous\u00A0?", 2: "Quel véhicule, et quand\u00A0?", 3: "Comment vous joindre\u00A0?" }[step]}
        </h2>

        {step === 1 && <StepTrip draft={draft} errors={shown} onChange={change} />}
        {step === 2 && (
          <StepSchedule
            draft={draft} errors={shown} onChange={change} now={now} busy={busy} agenda={agenda}
            cursor={cursor} onCursor={setCursor} returnCursor={returnCursor} onReturnCursor={setReturnCursor}
          />
        )}
        {step === 3 && (
          <>
            <StepContact contact={contact} errors={shown} onChange={changeContact} />
            <section aria-labelledby="b-verifier" className="mt-10 border-t border-encre/15 pt-6 lg:hidden">
              <h3 id="b-verifier" className="mb-4 text-[1.1875rem] font-medium">Votre demande</h3>
              <Recap draft={draft} step={step} onEdit={sending ? undefined : goTo} />
            </section>
          </>
        )}

        <div className="mt-10 grid gap-5">
          {step < 3 && <SummaryLine draft={draft} />}
          {submission.state === "failed" && (
            <Fallback draft={draft} contact={contact} code={submission.code} onRetry={() => void send()} />
          )}
          {submission.state === "refused" && (
            <p role="alert" className="rounded-control border border-erreur bg-white p-4 font-medium text-erreur">
              {submission.message} <PhoneLink />
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            {step > 1 ? (
              <Button variant="outline" disabled={sending} onClick={() => goTo((step - 1) as StepNumber)} className="min-h-14">
                <ArrowLeft aria-hidden size={18} strokeWidth={1.5} /> Précédent
              </Button>
            ) : (
              <span className="hidden sm:block" />
            )}
            {submission.state !== "failed" && (
              <Button type="submit" variant="black" aria-disabled={sending} className="min-h-14 px-8 sm:min-w-56">
                {step < 3 ? (
                  <>Continuer <ArrowRight aria-hidden size={18} strokeWidth={1.5} /></>
                ) : sending ? (
                  <><Loader2 aria-hidden size={18} strokeWidth={1.5} className="animate-spin" /> Envoi en cours</>
                ) : (
                  "Envoyer la demande"
                )}
              </Button>
            )}
          </div>
          <p role="status" className="sr-only">{sending ? "Envoi de votre demande en cours" : ""}</p>
        </div>
      </form>

      <aside aria-label="Récapitulatif du trajet" className="hidden lg:block">
        <div className="sticky top-26">
          <SummaryPanel draft={draft} step={step} onEdit={sending ? () => {} : goTo} />
        </div>
      </aside>
    </div>
  );
}

function Progress({ step, onStep, disabled }: { step: StepNumber; onStep: (s: StepNumber) => void; disabled: boolean }) {
  return (
    <nav aria-label="Étapes de la demande">
      <ol className="grid grid-cols-[2fr_3.6fr_3fr] gap-x-2 sm:grid-cols-3 sm:gap-x-3">
        {steps.map((s) => {
          const label = "small flex min-h-11 w-full items-center gap-1.5 text-left leading-tight max-xs:text-[0.9375rem]";
          return (
            <li key={s} className={`border-t-2 ${s <= step ? "border-encre" : "border-encre/20"}`} aria-current={s === step ? "step" : undefined}>
              {s < step ? (
                <button type="button" disabled={disabled} onClick={() => onStep(s)} className={`${label} underline decoration-encre/30 underline-offset-4 transition-colors duration-150 hover:decoration-encre`}>
                  {stepNames[s]}
                  <Check aria-hidden size={16} strokeWidth={2} className="shrink-0 max-sm:hidden" />
                  <span className="sr-only">, terminé, modifier</span>
                </button>
              ) : (
                <span className={`${label} ${s === step ? "font-medium" : "text-granit"}`}>{stepNames[s]}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
