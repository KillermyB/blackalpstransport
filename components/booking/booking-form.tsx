"use client";

import { ArrowLeft, ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { useLang } from "@/components/site/lang";
import { Button } from "@/components/ui/button";
import { say } from "@/lib/messages";
import { knownRoad } from "@/lib/booking/time";
import type { BookingResponse } from "@/lib/booking/types";
import { shortName, type VehicleId } from "@/lib/fleet";
import { phoneIn, site, telHref, whatsappHref } from "@/lib/site";
import { addDays, formatDate, formatDateShort, formatDuration, formatTime, fromZurich, isRealDate, monthOf, nightNote, toZurich, type LocalDate } from "./dates";
import { DayPicker } from "./day-picker";
import {
  draftStorage, emptyContact, emptyDraft, firstError, groupErrors, handoffStorage, mergeDraft, patchDraft, readDraft, routeText, schemaErrors, sentStorage, theVehicle, toInput,
  vehicleOptions, whatsappMessage, type Contact, type Draft, type Errors, type FieldName, type Sent,
} from "./draft";
import { errorId, fieldId, PhoneLink, Stepper } from "./fields";
import { HourPicker } from "./hour-picker";
import { Confirmation, Fallback, Handoff, Refused } from "./outcome";
import { roadEnd } from "./places";
import { dayStatus, outboundRules, returnRules, scheduleErrors, shownDays, slotStatus, snapTime, withFreeVehicle, type Rules } from "./schedule";
import { RouteRail } from "./route-rail";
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
  | ({ state: "done"; email?: string } & Sent)
  /** Message ouvert dans WhatsApp, avec ce trajet */
  | { state: "handoff"; draft: Draft }
  | { state: "failed" }
  | { state: "refused"; message: string };

const SENT = "envoyee";
const STEP = "etape";
/** L'écran « prêt dans WhatsApp » a sa propre adresse, comme une question. */
const HANDOFF = "whatsapp";
type Place = Step | typeof HANDOFF;
const TITLE_ID = "b-titre";
const nameOf = (place: Place) => (place === "trajet" ? null : place);
const urlOf = (place: Place) => window.location.pathname + (place === "trajet" ? "" : `?${STEP}=${place}`);

const noSubscription = () => () => {};
type Props = { /** L'agenda Google est relié */ linked: boolean };

/** Le brouillon et les valeurs du lien sont lus une fois la page active. */
export function BookingForm(props: Props) {
  const active = useSyncExternalStore(noSubscription, () => true, () => false);
  return active ? <Live {...props} /> : <Flow {...props} initial={{}} params={noParams} active={false} />;
}
const noParams = new URLSearchParams();
const fromLink = ["depart", "arrivee", "panneau", "date", "heure", "passagers", "fauteuils", "vehicule", "type", "dureeHeures", "retourDate", "retourHeure"];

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

/** Le résumé sous le titre prend une à quatre lignes : sa hauteur est rendue au panneau du nom (booking.css). */
function detailRoom(el: HTMLParagraphElement | null) {
  if (!el) return;
  const watch = new ResizeObserver(() => el.parentElement?.style.setProperty("--detail", `${el.offsetHeight}px`));
  watch.observe(el);
  return () => watch.disconnect();
}

/** Un jour lointain, venu d'un lien ou d'un brouillon, ouvre la liste autour de lui. */
const cursorFor = (date: string, today: LocalDate) => (date > addDays(today, 13) ? addDays(date, -3) : "");

/** Le jour demandé par le lien ou par le brouillon n'est plus à venir : il a disparu du choix, on le dit. */
function isPast(params: URLSearchParams, today: LocalDate) {
  const date = params.get("date") ?? draftStorage.load().date;
  return typeof date === "string" && isRealDate(date) && date < today;
}

/** Garde l'heure choisie si elle est encore libre le nouveau jour. */
const keepTime = (date: LocalDate, time: string, rules: Rules) => {
  const ms = time ? fromZurich(date, time) : null;
  return ms !== null && slotStatus(ms, rules) === "free" ? time : "";
};

/** « 1 h » le samedi, c'est la nuit de vendredi à samedi. La nuit d'après, si elle est libre. */
const nextNight = (date: string, time: string, rules: Rules) => {
  const next = nightNote(date, time) && addDays(date, 1);
  return next && next <= rules.last && keepTime(next, time, rules) ? next : "";
};
/** La liste avance si le jour n'y est pas encore. */
const reveal = (cursor: LocalDate | "", rules: Rules, date: LocalDate) =>
  shownDays(rules, cursor).days.some((d) => d.date === date) ? cursor : addDays(date, -13);

function Flow({ initial, params, linked: linkedAtStart, active }: Props & { initial: Partial<Draft>; params: URLSearchParams; active: boolean }) {
  const { lang, t } = useLang();
  const sent = params.get(SENT);
  const etape = params.get(STEP);
  const [now, setNow] = useState(() => Date.now());
  const tick = useCallback(() => setNow(Date.now()), []);
  const [early] = useState(() => (active ? typedEarly() : null));
  /** Ce que le visiteur a dit ; `draft`, plus bas, y ajoute le véhicule libre qu'on lui propose. */
  const [said, setDraft] = useState(() => {
    // Au retour en arrière, Next rend les valeurs du lien d'origine alors que l'adresse ne les porte plus : le brouillon, plus récent, l'emporte.
    const d = startingDraft(!active || (params.toString() && !etape) ? initial : {}, active, now);
    return early ? patchDraft(d, early.trip) : d;
  });
  const [contact, setContact] = useState<Contact>({ ...emptyContact, ...early?.contact });
  const [errors, setErrors] = useState<Errors>({});
  /** Dernière demande envoyée depuis cet onglet */
  const [own, setOwn] = useState(() => (active ? sentStorage.load() : null));
  const [submission, setSubmission] = useState<Submission>(() => {
    if (own && sent) return { state: "done", ...own };
    const left = active && etape === HANDOFF ? handoffStorage.load() : null;
    return left ? { state: "handoff", draft: left } : { state: "idle" };
  });
  const [linked, setLinked] = useState(linkedAtStart);
  const today = toZurich(now).date;
  const [lapsed] = useState(() => active && isPast(params, today));
  const [cursor, setCursor] = useState<LocalDate | "">(() => cursorFor(said.date, today));
  const [returnCursor, setReturnCursor] = useState<LocalDate | "">(() => cursorFor(said.retourDate, today));
  const [step, setStep] = useState<Step>(() =>
    firstStep(said.type, problems(said, contact, scheduleErrors(said, now, []), linkedAtStart), !!initial.passagers, etape === HANDOFF ? "contact" : etape));
  /** Question la plus avancée déjà vue */
  const [reached, setReached] = useState(step);
  const [move, setMove] = useState<"next" | "back">();
  /** Question que porte l'adresse */
  const urlStep = useRef(etape);
  const leap = useRef(0);
  /** Instant où la question s'est ouverte, et véhicule vu en quittant la sienne */
  const openedAt = useRef(-Infinity);
  const seen = useRef<VehicleId>(null);
  /** La souris est restée sur « Continuer » d'une question à l'autre : le survol attend qu'elle revienne */
  const [held, setHeld] = useState(false);

  const focusNext = useRef<FieldName | "titre" | null>(early?.focus ?? null);
  /** La question vient de changer : elle se lit depuis le haut */
  const turned = useRef(false);
  const [focusRound, setFocusRound] = useState(0);

  // Les mois des jours montrés et des jours choisis.
  const roundTrip = said.type === "aller-retour";
  const inView = [today, cursor, said.date, ...(roundTrip ? [returnCursor, said.retourDate] : [])].filter(Boolean);
  const months = inView.flatMap((d) => [monthOf(d), monthOf(addDays(d, 16))]);
  const sending = submission.state === "sending";
  const { calendars, silent, refresh } = useAvailability(active && linked ? vehicleOptions(said) : [], months, step);
  const draft = withFreeVehicle(said, now, calendars);

  const outbound = outboundRules(draft, now, calendars);
  const back = roundTrip ? returnRules(draft, now, calendars) : null;
  const live = { ...scheduleErrors(draft, now, calendars), ...groupErrors(draft) };
  const shown: Errors = { ...errors, ...live };

  const todo = problems(draft, contact, live, linked);
  const steps = stepsOf(draft.type);
  const limit = furthest(draft.type, todo);

  const requestFocus = (target: FieldName | "titre") => {
    focusNext.current = target;
    setFocusRound((n) => n + 1);
  };

  /** Une entrée d'historique par écran : le retour du navigateur ramène au précédent. */
  const record = (place: Place) => {
    if (urlStep.current === nameOf(place)) return;
    urlStep.current = nameOf(place);
    window.history.pushState(null, "", urlOf(place));
  };

  /** Ouvre une question. */
  const open = (target: Step, focus: FieldName | "titre" = "titre") => {
    window.clearTimeout(leap.current);
    if (step === "vehicule" || (step === "contact" && !seen.current)) seen.current = draft.vehicule;
    if (target !== step) setHeld(true);
    setMove(rank(target) < rank(step) ? "back" : "next");
    setStep(target);
    setReached((r) => (rank(target) > rank(r) ? target : r));
    if (submission.state !== "idle") setSubmission({ state: "idle" });
    record(target);
    turned.current = target !== step;
    requestFocus(focus);
  };

  useEffect(() => {
    if (!active) return;
    // Une seule fois : les valeurs de l'adresse sont déjà lues, et le brouillon les garde.
    if (submission.state !== "done") {
      const place = submission.state === "handoff" ? HANDOFF : step;
      urlStep.current = nameOf(place);
      window.history.replaceState(null, "", urlOf(place));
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
    if (target === "titre" || turned.current) window.scrollTo({ top: 0, behavior: "instant" });
    turned.current = false;
    if (target === "titre") {
      document.getElementById(TITLE_ID)?.focus({ preventScroll: true });
      return;
    }
    const el = document.getElementById(fieldId(target)) ?? document.getElementById(fieldId("retourDate"));
    // Le choix déjà fait d'abord, sinon la première case libre.
    const wanted = ["[aria-pressed='true']:not(:disabled), input:checked", "[tabindex='0']", "button:not(:disabled), input:not(:disabled)"];
    const goal = el?.matches("input, textarea, button") ? el : wanted.map((s) => el?.querySelector<HTMLElement>(s)).find(Boolean);
    goal?.focus({ preventScroll: true });
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Le champ, puis son message, que la barre du bas cacherait sur un petit téléphone.
    for (const part of [el && goal !== el && el.offsetHeight < window.innerHeight * 0.6 ? el : goal, document.getElementById(errorId(target))])
      part?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "instant" });
  }, [focusRound]);

  useEffect(() => {
    if (held) openedAt.current = performance.now();
  }, [step, held]);

  const clear = (keys: string[]) =>
    setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !keys.includes(k))));

  const change = (patch: Partial<Draft>) => {
    window.clearTimeout(leap.current);
    // Le trajet n'est plus celui qui attend dans WhatsApp.
    handoffStorage.clear();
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
    if (submission.state === "refused" || submission.state === "failed") setSubmission({ state: "idle" });
  };

  /** Amène au champ, dans sa question. */
  const show = (f: FieldName) => (stepOf(f) === step ? requestFocus(f) : open(stepOf(f), f));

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

  const handOver = () => {
    handoffStorage.save(draft);
    record(HANDOFF);
    setSubmission({ state: "handoff", draft });
  };

  const send = async () => {
    setErrors({});
    setSubmission({ state: "sending" });
    let reply: BookingResponse;
    try {
      const res = await fetch("/api/reservation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toInput(draft, contact, lang)),
        signal: AbortSignal.timeout(65_000),
      });
      reply = (await res.json()) as BookingResponse;
      if (typeof reply?.ok !== "boolean" || (reply.ok && !reply.reference)) throw new Error("réponse inattendue");
    } catch {
      failed();
      return;
    }
    if (reply.ok) {
      const done: Sent = { reference: reply.reference, draft, emailSent: reply.emailSent !== false };
      draftStorage.clear();
      sentStorage.save(done);
      setOwn(done);
      window.history.replaceState(null, "", `${window.location.pathname}?${SENT}=1`);
      setSubmission({ state: "done", ...done, email: contact.email.trim() });
      return;
    }
    setSubmission({ state: "idle" });
    switch (reply.code) {
      case "not_configured":
        setLinked(false);
        handOver();
        return;
      case "error":
        failed();
        return;
      case "rate_limited":
        setSubmission({ state: "refused", message: "Trop de demandes sont parties de votre connexion. Réessayez plus tard." });
        return;
      case "unavailable":
        refresh();
        // Véhicule seulement proposé : un autre peut être libre, et le visiteur doit le voir avant de renvoyer.
        if (!draft.choisi && draft.vehicule && vehicleOptions(draft).length > 1) {
          fail({ vehicule: `${theVehicle(draft.vehicule, lang).replace(/^./, (c) => c.toUpperCase())} ${t("n’est plus libre pour ce trajet.", "is no longer free for this ride.")}` });
          return;
        }
        fail(reply.fields && firstError(reply.fields)
          ? reply.fields
          : { heure: "Ce véhicule vient d’être réservé à cette heure. Choisissez une autre heure ou un autre véhicule." });
        return;
      case "too_soon":
        tick();
        fail({ heure: "Ce départ est trop proche pour une demande en ligne. Choisissez une autre heure." });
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
    // Le second clic d'un double-clic tombe sur la question suivante, que personne n'a encore lue.
    if (sending) return;
    if (e.timeStamp - openedAt.current < 500) return requestFocus("titre");
    const bad = blocking(step, todo);
    if (bad) {
      // Touche Entrée dans un champ : on passe au suivant, sans reproche s'il est encore vide.
      const moving = document.activeElement instanceof HTMLInputElement && document.activeElement.id !== fieldId(bad) && isEmpty(bad);
      setErrors(moving ? {} : { [bad]: todo[bad] });
      show(bad);
      return;
    }
    setErrors({});
    const next = step === "contact" ? step : stepAfter(step, reached, draft.type, todo);
    // L'agenda a fait changer le véhicule proposé depuis qu'il a été vu : la question revient.
    if (next === "contact" && step !== "vehicule" && seen.current && seen.current !== draft.vehicule) return open("vehicule");
    if (next !== step) return open(next);
    if (linked) {
      void send();
      return;
    }
    window.open(whatsappHref(whatsappMessage(draft, contact, lang)), "_blank", "noopener");
    handOver();
  };

  /** Une nouvelle demande : le trajet repart de zéro, les coordonnées déjà écrites restent dans la page. */
  const restart = () => {
    setDraft(emptyDraft);
    setContact((prev) => ({ ...emptyContact, nom: prev.nom, telephone: prev.telephone, email: prev.email }));
    setErrors({});
    setSubmission({ state: "idle" });
    setCursor("");
    setReturnCursor("");
    setStep("trajet");
    setReached("trajet");
    setMove(undefined);
    urlStep.current = null;
    seen.current = null;
    handoffStorage.clear();
    window.history.replaceState(null, "", window.location.pathname);
    requestFocus("titre");
  };

  /** Dernière question, ou celle qui la bloque si l'heure est passée entre-temps. */
  const edit = () => open(limit);

  // Retour et avance du navigateur, ou lien « Réserver » d'une autre partie de la page.
  const follow = useEffectEvent(() => {
    if (sent) {
      // Après un retour en arrière, « Suivant » ramène à la confirmation et à sa référence.
      if (own && submission.state !== "done") setSubmission({ state: "done", ...own });
      return;
    }
    if (submission.state === "done") return restart();
    if (urlStep.current === etape) return;
    // Pendant l'envoi, on reste devant : changer une réponse ne changerait plus la demande.
    if (sending) return window.history.pushState(null, "", urlOf(step));
    urlStep.current = etape;
    const left = etape === HANDOFF ? handoffStorage.load() : null;
    if (left) return setSubmission({ state: "handoff", draft: left });
    const wanted = etape === HANDOFF ? "contact" : (steps.find((s) => s === etape) ?? "trajet");
    const target = rank(wanted) > rank(limit) ? limit : wanted;
    if (nameOf(target) !== etape) {
      urlStep.current = nameOf(target);
      window.history.replaceState(null, "", urlOf(target));
    }
    if (target !== step || submission.state === "handoff") open(target);
  });
  useEffect(() => {
    const timer = window.setTimeout(() => follow());
    return () => window.clearTimeout(timer);
  }, [etape, sent]);

  const chartered = draft.type === "mise-a-disposition";
  const titles: Record<Step, string> = {
    trajet: chartered ? t("Où venir vous chercher\u00A0?", "Where shall we pick you up?") : t("Où allez-vous\u00A0?", "Where are you going?"),
    horaire: chartered ? t("Quand commencer\u00A0?", "When shall we start?") : t("Quand partez-vous\u00A0?", "When are you leaving?"),
    retour: t("Et le retour\u00A0?", "And the return?"),
    vehicule: t("Combien de personnes\u00A0?", "How many people?"),
    contact: linked ? t("Où vous répondre\u00A0?", "Where shall we reply?") : t("À quel nom\u00A0?", "Under what name?"),
  };

  // L'onglet dit où en est la demande ; à l'ouverture, la première question garde le titre de la page.
  const tab = submission.state === "done" ? t("Demande envoyée", "Request sent") : submission.state === "handoff" ? t("Demande prête à envoyer", "Request ready to send") : titles[step];
  const opening = useRef(true);
  useLayoutEffect(() => {
    if (tab !== titles.trajet) opening.current = false;
    if (!active || opening.current) return;
    const title = `${tab} | ${site.name}`;
    const write = () => { if (document.title !== title) document.title = title; };
    write();
    // Next réécrit le sien après coup, au rechargement et au retour du navigateur.
    const watch = new MutationObserver(write);
    watch.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [active, tab, titles.trajet]);

  if (submission.state === "done" || submission.state === "handoff")
    return (
      <section aria-label={t("Votre demande", "Your request")} className="flex min-h-svh flex-col justify-center bg-laque text-neige">
        <div className="wrap pb-8 pt-22">
          {submission.state === "done" ? (
            <Confirmation draft={submission.draft} email={submission.email} emailSent={submission.emailSent} reference={submission.reference} onRestart={restart} />
          ) : (
            <Handoff draft={submission.draft} contact={contact} onEdit={edit} onRestart={restart} />
          )}
        </div>
      </section>
    );

  const ready = !blocking(step, todo);
  const before = steps[steps.indexOf(step) - 1];
  const road = knownRoad(draft.depart, draft.arrivee);
  const ride = road && `${road.km}\u00A0km, ${t("environ", "about")} ${formatDuration(road.minutes)} ${t("sans trafic", "without traffic")}`;
  const last = roadEnd(draft, lang);
  const during = (date: string, time: string) => (nightNote(date, time) ? `, ${nightNote(date, time, lang)}` : "");
  const at = (date: string, time: string) => `${formatDate(date, lang)} ${t("à", "at")}\u00A0${formatTime(time, lang)}${during(date, time)}`;
  const brief = (date: string, time: string) => `${formatDateShort(date, lang).replaceAll(" ", "\u00A0")} ${t("à", "at")}\u00A0${formatTime(time, lang)}${during(date, time)}`;
  const taken = live.heure ?? live.retourHeure;
  /** Le retour tomberait après le dernier jour ouvert : il ne reste que le téléphone. */
  const stuck = step === "retour" && (!back || back.first > back.last);

  /** Sous les heures, une seule phrase : la plus utile à ce jour-là. */
  const note = (rules: Rules, from: LocalDate | "", date: string): ReactNode => {
    if (lapsed && !date && rules === outbound) return t("Le jour choisi est passé.", "The day you chose has passed.");
    if (own && date && [own.draft.date, own.draft.retourDate].includes(date))
      return <>{t(`Vous changez votre demande ${own.reference}\u00A0? Appelez-nous au`, `Changing your request ${own.reference}? Call us on`)} <PhoneLink className="text-neige" />.</>;
    if (silent) return t("Nous vérifions l’heure à l’envoi.", "We check the time when you send.");
    if (!shownDays(rules, from).days.some((d) => d.status === "full")) return undefined;
    return `${t("Les jours barrés sont complets", "The days crossed out are full")}${draft.choisi && draft.vehicule ? ` ${t("pour", "for")} ${theVehicle(draft.vehicule, lang)}` : ""}.`;
  };
  const after = nextNight(draft.date, draft.heure, outbound);
  const returnFrom = returnCursor || draft.date;
  const returnAfter = back ? nextNight(draft.retourDate, draft.retourHeure, back) : "";

  const questions: Record<Step, { detail?: ReactNode; body: ReactNode }> = {
    trajet: {
      body: <SectionTrip draft={draft} errors={shown} onChange={change} onPick={pick} />,
    },
    horaire: {
      // Le passage à la date est automatique : c'est ici qu'on a le temps de lire que la voiture s'arrête à Täsch.
      detail: last?.note ?? (chartered ? undefined : ride),
      body: (
        <>
          <DayPicker
            name="date" label={roundTrip ? t("Jour de l’aller", "Day of the outward ride") : t("Jour du trajet", "Day of the ride")} rules={outbound} value={draft.date} error={shown.date}
            onValue={(date) => change({ date, heure: keepTime(date, draft.heure, outbound) })} cursor={cursor} onCursor={setCursor}
          />
          <div className="mt-3 md:mt-4 [@media(max-height:46rem)]:mt-3">
            <HourPicker
              name="heure" label={t("Heure de départ", "Pick-up time")} date={draft.date} value={draft.heure} onValue={(heure) => change({ heure })} rules={outbound} error={shown.heure}
              onNextNight={after ? () => { change({ date: after }); setCursor(reveal(cursor, outbound, after)); } : undefined}
              note={note(outbound, cursor, draft.date)}
              beside={chartered && (
                <Stepper
                  inline name="dureeHeures" label={t("Pendant", "For")} unit={t("heures", "hours")} min={2} max={14} value={draft.dureeHeures}
                  onValue={(dureeHeures) => change({ dureeHeures })} less={t("Une heure de moins", "One hour less")} more={t("Une heure de plus", "One hour more")} error={shown.dureeHeures}
                />
              )}
            />
          </div>
        </>
      ),
    },
    retour: {
      detail: draft.date && draft.heure ? `${t("Aller le", "Outward on")} ${at(draft.date, draft.heure)}` : undefined,
      body:
        !back || stuck ? (
          <p id={fieldId("retourDate")} className="text-center">
            {t("Le retour tombe au-delà des dates ouvertes en ligne. Appelez-nous au", "The return falls after the last day open online. Call us on")} <PhoneLink />.
          </p>
        ) : (
          <>
            <DayPicker
              name="retourDate" label={t("Jour du retour", "Day of the return")} rules={back} value={draft.retourDate} error={shown.retourDate}
              onValue={(retourDate) => change({ retourDate, retourHeure: keepTime(retourDate, draft.retourHeure, back) })}
              cursor={returnFrom} onCursor={setReturnCursor}
            />
            <div className="mt-3 md:mt-4 [@media(max-height:46rem)]:mt-3">
              <HourPicker
                name="retourHeure" label={t("Heure du retour", "Return time")} value={draft.retourHeure}
                date={draft.retourDate && dayStatus(draft.retourDate, back) !== "out" ? draft.retourDate : ""}
                onValue={(retourHeure) => change({ retourHeure })} rules={back} error={shown.retourHeure}
                onNextNight={returnAfter ? () => { change({ retourDate: returnAfter }); setReturnCursor(reveal(returnFrom, back, returnAfter)); } : undefined}
                note={note(back, returnFrom, draft.retourDate)}
              />
            </div>
          </>
        ),
    },
    vehicule: {
      body: (
        <>
          {/* « Aucun véhicule n'est libre » dit déjà tout. */}
          <SectionGroup draft={draft} errors={taken ? { ...shown, vehicule: undefined } : shown} onChange={change} />
          <div role="status" className="text-center">
            {taken && (
              <p className="mt-3 font-medium text-erreur-clair">
                {say(lang, taken)}{" "}
                <button type="button" onClick={() => show(live.heure ? "heure" : "retourHeure")} className="min-h-11 text-neige underline underline-offset-4">{t("Changer l’heure", "Change the time")}</button>
              </p>
            )}
          </div>
        </>
      ),
    },
    contact: {
      detail: draft.date && draft.heure && draft.vehicule && (
        <>
          {routeText(draft)}, {brief(draft.date, draft.heure)}
          {roundTrip && draft.retourDate && draft.retourHeure && `, ${t("retour", "return")} ${brief(draft.retourDate, draft.retourHeure)}`}
          {chartered && `, ${draft.dureeHeures}\u00A0${t("heures", "hours")}`}, {shortName(draft.vehicule, lang)} {t("pour", "for")} {draft.passagers}
        </>
      ),
      body: (
        <>
          <SectionContact draft={draft} contact={contact} errors={shown} linked={linked} onDraft={change} onChange={changeContact} />
          {/* Pas de boîte vide : à 660 pixels de haut, sa marge ferait défiler. */}
          {(submission.state === "failed" || submission.state === "refused") && <div className="mx-auto mt-6 max-w-[44rem]">
            {submission.state === "failed" && <Fallback draft={draft} contact={contact} onRetry={() => { requestFocus("titre"); void send(); }} />}
            {submission.state === "refused" && <Refused message={submission.message} />}
          </div>}
        </>
      ),
    },
  };
  const question = questions[step];

  return (
    <form noValidate onSubmit={onSubmit} data-active={active || undefined} aria-label={t("Demande de réservation", "Booking request")} className="booking-stage flex min-h-svh flex-col bg-laque text-neige">
      <h1 className="sr-only">{t("Réserver un trajet", "Book a ride")}</h1>
      <div className="wrap flex flex-1 flex-col pt-20">
        <RouteRail draft={draft} step={step} reached={reached} limit={limit} locked={sending} onStep={(s) => { setErrors({}); open(s); }} />
        <div key={step} data-move={move} className="booking-panel mx-auto flex w-full max-w-[60rem] flex-1 flex-col justify-center">
          <h2 id={TITLE_ID} tabIndex={-1} className="booking-title text-center outline-none">{titles[step]}</h2>
          {question.detail && <p ref={detailRoom} className="nums mx-auto mt-1.5 max-w-[92ch] text-center text-balance leading-snug text-brume [overflow-wrap:anywhere]">{question.detail}</p>}
          <noscript>
            <p className="mx-auto mt-4 max-w-[60ch] text-center">
              {t("Ce formulaire a besoin de JavaScript. Sans lui, réservez au", "This form needs JavaScript. Without it, book on")}{" "}
              <a href={telHref} className="nums underline underline-offset-4">{phoneIn(lang)}</a> {t("ou", "or")} <a href={whatsappHref()} className="underline underline-offset-4">{t("sur WhatsApp", "on WhatsApp")}</a>.
            </p>
          </noscript>
          <div className="booking-body">{question.body}</div>
        </div>
      </div>

      {/* Envoi en échec : ses propres boutons prennent la suite, avec « Renvoyer la demande ». */}
      <div className={`booking-bar sticky bottom-0 z-30 bg-laque ${submission.state === "failed" && step === "contact" ? "hidden" : ""}`}>
        <div className="wrap flex justify-center gap-3 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 [@media(max-height:46rem)]:pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          {before && (
            <Button variant="ghost" disabled={sending} onClick={() => { setErrors({}); open(before); }} className="min-h-14 w-14 shrink-0 px-0! sm:w-auto sm:px-6!">
              <ArrowLeft aria-hidden size={18} strokeWidth={1.5} /> <span className="max-sm:sr-only">{t("Précédent", "Back")}</span>
            </Button>
          )}
          {/* Avant que la page soit active, un envoi mettrait les coordonnées dans l'adresse. */}
          <Button
            type={active ? "submit" : "button"} variant={ready ? "snow" : "ghost"} aria-disabled={sending} data-held={held || undefined}
            onPointerEnter={() => setHeld(false)} onPointerLeave={() => setHeld(false)}
            className={`min-h-14 flex-1 sm:min-w-64 sm:flex-none ${stuck ? "hidden!" : ""}`}
          >
            {sending ? (
              <><Loader2 aria-hidden size={18} strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" /> {t("Envoi en cours", "Sending")}</>
            ) : step !== "contact" ? (
              <>{t("Continuer", "Continue")} <ArrowRight aria-hidden size={18} strokeWidth={1.5} /></>
            ) : linked ? (
              t("Envoyer la demande", "Send the request")
            ) : (
              <><MessageCircle aria-hidden size={18} strokeWidth={1.5} /> {t("Envoyer par WhatsApp", "Send by WhatsApp")}</>
            )}
          </Button>
        </div>
        <p role="status" className="sr-only">{sending ? t("Envoi de votre demande en cours", "Sending your request") : ""}</p>
      </div>
    </form>
  );
}
