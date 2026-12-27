"use client";

import { ArrowRight, MessageCircle, Phone, RotateCw } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { exitRow, Horizon } from "@/components/contact/horizon";
import { Button, ButtonLink } from "@/components/ui/button";
import { readBoard } from "@/lib/booking/board";
import { telLink } from "@/lib/booking/phone";
import type { AskedTime, RequestBody, RequestResponse, RequestState, TripMail } from "@/lib/email/types";
import { site, telHref } from "@/lib/site";
import "./demande.css";
import { ReplyStep, type Answer, type Failure, type FailureCode } from "./reply";
import { Result, type Outcome } from "./result";
import { Ride, RideRidge } from "./ride";
import { chatHref, movedTimes, questionMessage, settled } from "./text";

type Answered = Extract<RequestResponse, { ok: true }>;
type Reply = Answered | (Omit<Failure, "code"> & { code: FailureCode | "corrected" });

/** Une réponse passe par la messagerie et l'agenda : elle peut prendre du temps sur un réseau faible. */
async function ask(body: RequestBody, seconds: number): Promise<Reply> {
  try {
    const response = await fetch("/api/demande", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(seconds * 1000),
    });
    const reply = (await response.json()) as RequestResponse;
    if (reply.ok === true) return reply.trip?.trajets?.length ? reply : { ok: false, code: "error" };
    // 409 : une réponse est déjà partie, réessayer n'y changerait rien.
    return { ok: false, code: reply.code ?? "error", message: reply.message, final: response.status === 409 };
  } catch {
    return { ok: false, code: "network" };
  }
}

/**
 * Le jeton vit après le # de l'adresse, et nulle part ailleurs. Une ancre de la page
 * (« Aller au contenu ») prend sa place un instant : elle n'est pas un jeton, il est remis.
 */
const readHash = () => window.location.hash.slice(1).trim();
const isAnchor = (hash: string) => document.getElementById(hash) !== null;
const token = {
  /** Lien suivi pour arriver ici. */
  opened: null as string | null,
  /** Ce que l'adresse doit porter maintenant : change après une confirmation. */
  current: "",
  get: () => {
    if (token.opened === null) token.opened = token.current = isAnchor(readHash()) ? "" : readHash();
    return token.opened;
  },
  server: () => null,
  replace(jeton: string) {
    token.current = jeton;
    window.history.replaceState(null, "", `#${jeton}`);
  },
  subscribe(changed: () => void) {
    const onHash = () => {
      if (isAnchor(readHash())) {
        if (token.current) token.replace(token.current);
        return;
      }
      token.opened = null;
      changed();
    };
    window.addEventListener("hashchange", onHash);
    return () => {
      window.removeEventListener("hashchange", onHash);
      token.opened = null;
    };
  },
};

/**
 * Sans l'agenda, le site n'a nulle part où noter qu'une réponse est partie : ce navigateur s'en
 * souvient, sous la fin du jeton, qui ne permet pas de le reconstituer.
 */
const MEMORY = "ba-demandes";
const memory = {
  read(): [string, RequestState][] {
    try {
      const kept: unknown = JSON.parse(localStorage.getItem(MEMORY) ?? "[]");
      return Array.isArray(kept) ? (kept as [string, RequestState][]).filter(Array.isArray) : [];
    } catch {
      return [];
    }
  },
  get: (jeton: string) => memory.read().find(([id]) => id === jeton.slice(-20))?.[1],
  set(jeton: string, etat: RequestState) {
    const id = jeton.slice(-20);
    try {
      localStorage.setItem(MEMORY, JSON.stringify([[id, etat], ...memory.read().filter(([k]) => k !== id)].slice(0, 100)));
    } catch {}
  },
};

export function RequestPage() {
  const jeton = useSyncExternalStore(token.subscribe, token.get, token.server);
  return (
    <div className="demande">
      {jeton === null ? <Loading /> : jeton === "" ? <NoToken /> : <Request key={jeton} jeton={jeton} />}
    </div>
  );
}

function Request({ jeton }: { jeton: string }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{ reply: Reply; now: number } | null>(null);
  useEffect(() => {
    let live = true;
    void ask({ jeton, action: "lire" }, 25).then((reply) => live && setLoaded({ reply, now: Date.now() }));
    return () => {
      live = false;
    };
  }, [jeton, attempt]);

  if (!loaded) return <Loading />;
  if (!loaded.reply.ok)
    return <Unavailable code={loaded.reply.code === "corrected" ? "error" : loaded.reply.code} onRetry={() => { setLoaded(null); setAttempt((n) => n + 1); }} />;
  return <Open jeton={jeton} first={{ ...loaded.reply, ...settled(loaded.reply, memory.get(jeton)) }} now={loaded.now} />;
}

const emptyNotes: Record<Answer, string> = { confirmer: "", refuser: "", annuler: "" };

function Open({ jeton: opened, first, now }: { jeton: string; first: Answered; now: number }) {
  const [jeton, setJeton] = useState(first.jeton ?? opened);
  const [state, setState] = useState<RequestState>(first.etat);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  /** Seul le lien reçu après la confirmation permet d'annuler : il porte les rappels. */
  const [cancellable, setCancellable] = useState(first.annulable === true);
  /** Aux heures de l'agenda, si l'entreprise y a déplacé le trajet. */
  const [trip, setTrip] = useState(first.trip);
  const [corrected, setCorrected] = useState(first.corrigee === true);
  const [choice, setChoice] = useState<Answer | null>(null);
  const [notes, setNotes] = useState(emptyNotes);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const busy = useRef(false);
  const lastChoice = useRef<Answer | null>(null);
  const zone = useRef<HTMLDivElement>(null);
  const [demande, setDemande] = useState(first.demande);

  // « Retour » : le focus revient sur le bouton qui avait ouvert le volet.
  useEffect(() => {
    if (choice) lastChoice.current = choice;
    else if (lastChoice.current) {
      zone.current?.querySelector<HTMLElement>(`[data-choix="${lastChoice.current}"]`)?.focus({ preventScroll: true });
      lastChoice.current = null;
    }
  }, [choice]);

  const send = async (answer: Answer) => {
    if (busy.current) return;
    busy.current = true;
    setSending(true);
    setFailure(null);
    const note = notes[answer].trim();
    const reply = await ask({ jeton, action: answer, ...(note && { note }), ...(answer === "confirmer" && { vu: trip.trajets.map((l) => l.debut) }) }, 60);
    busy.current = false;
    setSending(false);
    if (!reply.ok) {
      const { code } = reply;
      if (code === "corrected") {
        setCorrected(true);
        setChoice(null);
      } else setFailure({ ...reply, code });
      return;
    }
    if (reply.etat === "attente") {
      // L'agenda donne une autre heure que cette page : rien n'est parti, l'encadré « Heure changée » la montre d'abord.
      setTrip(reply.trip);
      setDemande(reply.demande);
      setChoice(null);
      return;
    }
    for (const link of new Set([opened, jeton])) memory.set(link, reply.etat);
    setTrip(reply.trip);
    setCancellable(reply.annulable === true);
    if (reply.jeton) {
      // La page rechargée retrouve le trajet confirmé, et peut encore l'annuler.
      token.replace(reply.jeton);
      setJeton(reply.jeton);
    }
    lastChoice.current = null;
    setChoice(null);
    setState(reply.etat);
    setOutcome({ emailClient: reply.emailClient, rappel: reply.rappel, agenda: reply.agenda, deja: reply.deja, note, demande });
  };

  const choose = (answer: Answer | null) => {
    setFailure(null);
    setChoice(answer);
  };
  const step = (answer: Answer, dark: boolean) => (
    <ReplyStep
      key={answer} trip={trip} demande={demande} answer={answer} dark={dark} note={notes[answer]}
      onNote={(v) => setNotes((n) => ({ ...n, [answer]: v }))}
      onBack={() => choose(null)} onSend={() => void send(answer)} sending={sending} failure={failure}
    />
  );

  const past = trip.trajets.every((l) => Date.parse(l.debut) < now);
  if (state !== "attente")
    return (
      <div ref={zone}>
        <section className="bg-laque text-neige">
          <Result trip={trip} state={state} outcome={outcome} rappel={outcome ? outcome.rappel : first.rappel} />
          <RideRidge trip={trip} />
        </section>
        <section className="bg-neige [--soft:var(--color-granit)]">
          <div className="wrap grid gap-x-12 gap-y-10 pb-16 pt-6 lg:grid-cols-12 lg:pb-24 lg:pt-10">
            <div className="lg:col-span-6"><Ride trip={trip} now={now} as="h2" /></div>
            <div className="lg:col-span-5 lg:col-start-8">
              <Client trip={trip} />
              {state === "confirme" && !past && (
                <div className="mt-8 border-t border-encre/20 pt-6">
                  {!cancellable ? (
                    <p className="max-w-[44ch]">Pour annuler ce trajet, ouvrez le lien de l’e-mail que vous avez reçu après votre confirmation.</p>
                  ) : choice === "annuler" ? step("annuler", false) : (
                    <>
                      <p className="max-w-[40ch] text-granit">Un empêchement&nbsp;? {trip.nom} recevra un e-mail.</p>
                      <Button variant="outline" data-choix="annuler" onClick={() => choose("annuler")} className="mt-3 min-h-14 max-sm:w-full">Annuler ce trajet</Button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    );

  const closed = corrected
    ? { title: "Demande corrigée", text: <>{trip.nom} l’a changée depuis. Répondez depuis le dernier e-mail reçu.</> }
    : past
      ? { title: "Trajet passé", text: "Il ne se confirme plus en ligne." }
      : null;
  return (
    <div ref={zone} className="lg:grid lg:grid-cols-[minmax(0,1fr)]">
      <section className="bg-laque text-neige [--soft:var(--color-brume)] lg:col-start-1 lg:row-start-1">
        <div className="wrap pt-24 lg:pt-34">
          <div className="lg:mr-[31rem]"><Ride trip={trip} now={now} as="h1" big /></div>
        </div>
        <RideRidge trip={trip} className="mt-2 lg:mt-4" />
      </section>
      <section aria-label="Le client" className="bg-neige lg:col-start-1 lg:row-start-2">
        <div className="wrap pb-10 pt-3 lg:min-h-80 lg:pb-24 lg:pt-8">
          <div className="lg:mr-[31rem]"><Client trip={trip} big /></div>
        </div>
      </section>
      {/* Sur téléphone, les deux réponses restent sous le pouce ; sur ordinateur, à côté du trajet. */}
      <div className="demande-dock sticky bottom-0 z-30 lg:pointer-events-none lg:static lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <div className="lg:wrap lg:flex lg:h-full lg:items-start lg:justify-end">
          <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain border-t border-neige/15 bg-laque px-[clamp(1.25rem,4vw,4rem)] pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 text-neige max-[23rem]:px-3.5 lg:pointer-events-auto lg:sticky lg:top-26 lg:mt-34 lg:w-[27rem] lg:rounded-card lg:border-0 lg:bg-ardoise lg:p-7">
            {closed ? (
              <section role="status">
                <h2 className="display-md">{closed.title}</h2>
                <p className="mt-2 pb-2 leading-snug text-brume">{closed.text}</p>
              </section>
            ) : choice ? <div className="max-lg:pt-3">{step(choice, true)}</div> : (
              <section aria-label="Votre réponse">
                <h2 className="display-md max-lg:hidden">Votre réponse</h2>
                <p className="mb-6 mt-2 text-brume [overflow-wrap:anywhere] max-lg:hidden">{trip.nom} la reçoit par e-mail, à l’adresse {trip.email}.</p>
                <Moved trip={trip} demande={demande} />
                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5 max-[23rem]:gap-2 lg:grid-cols-1">
                  <Button variant="ghost" data-choix="refuser" onClick={() => choose("refuser")} className="min-h-14 max-sm:px-4 max-[23rem]:px-2.5 max-[23rem]:text-[0.9375rem] lg:order-2">Décliner</Button>
                  <Button variant="snow" data-choix="confirmer" onClick={() => choose("confirmer")} className="min-h-14 max-sm:px-3 max-[23rem]:px-2 max-[23rem]:text-[0.9375rem]">Confirmer le trajet</Button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** L'entreprise a déplacé l'événement : le client recevra cette heure-là, à elle de le savoir avant d'envoyer. */
function Moved({ trip, demande }: { trip: TripMail; demande?: AskedTime[] }) {
  const moved = movedTimes(trip, demande);
  if (!moved.length) return null;
  return (
    <div role="status" className="mb-3 border-l-2 border-neige pl-3.5 leading-snug lg:mb-6">
      <p className="text-brume">Heure changée dans votre agenda</p>
      {moved.map(({ label, text }) => <p key={label} className="nums">{label && `${label}\u00A0: `}{text}</p>)}
    </div>
  );
}

/** Qui demande : son nom, deux façons de lui parler, son message. */
function Client({ trip, big = false }: { trip: TripMail; big?: boolean }) {
  const chat = chatHref(trip.telephone, questionMessage(trip));
  const { message } = readBoard(trip.message);
  return (
    <div>
      <h2 className={`[overflow-wrap:anywhere] ${big && trip.nom.length < 40 ? "display-lg" : "display-md"}`}>{trip.nom}</h2>
      <div className={`mt-3 grid gap-2.5 sm:max-w-md lg:mt-5 ${chat ? "grid-cols-2" : ""}`}>
        <ButtonLink href={telLink(trip.telephone)} variant="black" className="min-h-14 max-sm:px-3" aria-label={`Appeler ${trip.nom}`}>
          <Phone aria-hidden size={18} strokeWidth={1.5} /> Appeler
        </ButtonLink>
        {chat && (
          <ButtonLink href={chat} variant="outline" className="min-h-14 max-sm:px-3" aria-label={`Écrire à ${trip.nom} sur WhatsApp`}>
            <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> WhatsApp
          </ButtonLink>
        )}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-5 text-granit">
        <span className="nums inline-flex min-h-11 items-center">{trip.telephone}</span>
        <a href={`mailto:${trip.email}`} className="inline-flex min-h-11 items-center underline underline-offset-4 [overflow-wrap:anywhere]">{trip.email}</a>
      </p>
      {message && (
        <div className="mt-3 border-t border-encre/20 pt-4">
          <h3 className="small text-granit">Son message</h3>
          <p className="lead mt-1 max-w-[52ch] whitespace-pre-line [overflow-wrap:anywhere]">{message}</p>
        </div>
      )}
      <p className="small nums mt-4 border-t border-encre/20 pt-4 text-granit">Référence de la demande&nbsp;: <span className="font-medium text-encre">{trip.reference}</span></p>
    </div>
  );
}

function Loading() {
  return (
    <>
      <section className="bg-laque text-neige">
        <div className="wrap flex min-h-[62svh] flex-col justify-end pb-6 pt-32">
          <h1 className="display-lg">Demande de trajet</h1>
          <p role="status" className="js-only mt-2 text-brume">Ouverture de la demande…</p>
          <noscript>
            <style>{".js-only{display:none}"}</style>
            <p className="mt-4 max-w-[60ch] rounded-control border border-neige/30 p-4">
              Cette page a besoin de JavaScript. Répondez au client depuis l’e-mail de la demande&nbsp;: son téléphone et son adresse y figurent.
            </p>
          </noscript>
        </div>
        <RideRidge />
      </section>
      <div className="min-h-[24svh] bg-neige" />
    </>
  );
}

const Exit = ({ href, children }: { href: string; children: ReactNode }) => (
  <li><Link href={href} className={exitRow}>{children} <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
);

/** Adresse ouverte à la main : la page dit à quoi elle sert, et à qui. */
function NoToken() {
  return (
    <Horizon
      title={["Répondre", "à une demande"]}
      size="text-[11.2cqw] sm:text-[7.4cqw]"
      text="Cette page sert à Black Alps Transport pour répondre aux clients. Elle s’ouvre depuis le bouton de l’e-mail « nouvelle demande », pas à la main."
    >
      <ul className="border-t border-encre/20">
        <Exit href="/">Retour à l’accueil</Exit>
        <Exit href="/reservation">Réserver un trajet</Exit>
        <li>
          <a href={telHref} className={`${exitRow} nums`}>
            <span><span className="sr-only">Appeler le </span>{site.phone}</span> <Phone aria-hidden size={20} strokeWidth={1.5} />
          </a>
        </li>
      </ul>
    </Horizon>
  );
}

const unavailable: Record<FailureCode, { title: string[]; size: string; text: string; retry?: boolean }> = {
  invalid: {
    title: ["Lien", "incomplet"],
    size: "text-[17cqw] sm:text-[11.6cqw]",
    text: "Le site ne reconnaît pas ce lien. Rouvrez le message reçu et touchez de nouveau son bouton, sans copier l’adresse à la main.",
  },
  expired: {
    title: ["Lien", "expiré"],
    size: "text-[24cqw] sm:text-[14cqw]",
    text: "Cette demande ne se traite plus en ligne. Le nom, le téléphone et l’adresse du client restent dans l’e-mail de la demande.",
  },
  not_configured: {
    title: ["Réponse", "pas activée"],
    size: "text-[14.6cqw] sm:text-[9cqw]",
    text: "L’envoi d’e-mails n’est pas encore activé sur le site. Répondez au client par téléphone ou par WhatsApp, depuis l’e-mail de la demande.",
  },
  rate_limited: {
    title: ["Trop", "d’essais"],
    size: "text-[20cqw] sm:text-[12cqw]",
    text: "La page a été ouverte trop de fois à la suite. Attendez quelques minutes, puis réessayez.",
    retry: true,
  },
  error: {
    title: ["Demande", "indisponible"],
    size: "text-[14cqw] sm:text-[8.6cqw]",
    text: "Le problème vient de notre site. Rien n’a été envoyé au client. Réessayez dans un instant.",
    retry: true,
  },
  network: {
    title: ["Pas de", "connexion"],
    size: "text-[16cqw] sm:text-[10.6cqw]",
    text: "La demande n’a pas pu s’ouvrir. Rien n’a été envoyé au client. Vérifiez le réseau, puis réessayez.",
    retry: true,
  },
};

function Unavailable({ code, onRetry }: { code: FailureCode; onRetry: () => void }) {
  const u = unavailable[code] ?? unavailable.error;
  return (
    <div role="alert">
      <Horizon title={u.title} size={u.size} text={u.text}>
        <ul className="border-t border-encre/20">
          {u.retry && <li><button type="button" onClick={onRetry} className={exitRow}>Réessayer <RotateCw aria-hidden size={20} strokeWidth={1.5} /></button></li>}
          <Exit href="/">Retour à l’accueil</Exit>
        </ul>
      </Horizon>
    </div>
  );
}
