"use client";

import { ArrowUpRight, MessageCircle } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { useLang } from "@/components/site/lang";
import { Button, ButtonLink } from "@/components/ui/button";
import Link from "@/components/ui/link";
import type { ContactResponse } from "@/lib/booking/types";
import { say } from "@/lib/messages";
import { mailHref, site, whatsappHref } from "@/lib/site";
import { Ceiling } from "./ceiling";
import { composeReview, missing, names, outOfFive, referenceIn, type Errors, type Name, type Values } from "./message";
import { STAR } from "./stars";
import "./reviews.css";

type Status = "idle" | "sending" | "sent" | "opened";
type Problem = "not_configured" | "rate_limited" | "error";

const empty: Values = { note: 0, avis: "", nom: "", trajet: "", email: "" };
const isName = (key: unknown): key is Name => names.includes(key as Name);
/** Les règles de validation se chargent dès que l'on touche au formulaire, pas avec la page. */
const loadSchema = () => import("@/lib/booking/types");

/**
 * Le même chemin pour tous, quelle que soit la note : trier les clients contents avant de les envoyer
 * sur Google est interdit par ses règles (« selectively solicit positive reviews »).
 * `linked` : l'avis part du site. Sinon il part du WhatsApp du visiteur.
 */
export function ReviewForm({ linked: linkedAtStart }: { linked: boolean }) {
  const { lang, t } = useLang();
  const [linked, setLinked] = useState(linkedAtStart);
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [problem, setProblem] = useState<Problem | null>(null);
  /** Avant que la page soit active, un envoi afficherait la réponse brute du serveur. */
  const [active, setActive] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  // Ce qui a été rempli avant le chargement du script entre dans l'état.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!formRef.current) return;
      const data = new FormData(formRef.current);
      const typed = (name: Name) => String(data.get(name) ?? "");
      setValues({ note: Number(typed("note")), avis: typed("avis"), nom: typed("nom"), trajet: typed("trajet"), email: typed("email") });
      setActive(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (status === "sent" || (status === "idle" && problem)) resultRef.current?.focus();
  }, [status, problem]);

  const set = <N extends Name>(name: N, value: Values[N]) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };
  const showErrors = (next: Errors) => {
    setErrors(next);
    const first = names.find((n) => next[n]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return Boolean(first);
  };
  const fail = (reason: Problem) => {
    setProblem(reason);
    setStatus("idle");
  };
  const words = () => composeReview({ ...values, reference: referenceIn(window.location.search) }, lang);

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    if (!linked) {
      if (showErrors(missing(values))) return;
      // Rien ne doit attendre avant : le navigateur bloquerait la fenêtre.
      window.open(whatsappHref(words()), "_blank", "noopener");
      setProblem(null);
      return setStatus("opened");
    }
    const trap = String(new FormData(event.currentTarget).get("ba_controle") ?? "");
    let result: ContactResponse;
    try {
      const { reviewSchema } = await loadSchema();
      const parsed = reviewSchema.safeParse({ ...values, reference: referenceIn(window.location.search), langue: lang, ba_controle: trap });
      if (!parsed.success) {
        const next: Errors = {};
        for (const { path: [key], message } of parsed.error.issues) if (isName(key)) next[key] ??= message;
        setProblem(null);
        showErrors(next);
        return;
      }
      setErrors({});
      setStatus("sending");
      const response = await fetch("/api/avis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        signal: AbortSignal.timeout(60_000),
      });
      result = (await response.json()) as ContactResponse;
      if (typeof result?.ok !== "boolean") throw new Error("réponse inattendue");
    } catch {
      return fail("error");
    }
    if (result.ok) {
      setProblem(null);
      return setStatus("sent");
    }
    if (result.code === "invalid") {
      const next = Object.fromEntries(Object.entries(result.fields ?? {}).filter(([key]) => isName(key))) as Errors;
      if (Object.keys(next).length) {
        setProblem(null);
        setStatus("idle");
        return void showErrors(next);
      }
    }
    if (result.code === "not_configured") setLinked(false);
    fail(result.code === "not_configured" || result.code === "rate_limited" ? result.code : "error");
  }

  const sending = status === "sending";
  const byWhatsApp = <><MessageCircle aria-hidden size={18} strokeWidth={1.5} /> {t("Envoyer par WhatsApp", "Send by WhatsApp")}</>;
  const problems: Record<Problem, string> = {
    not_configured: t("Votre avis n’est pas encore parti. Il est déjà rédigé\u00A0: envoyez-le par WhatsApp.", "Your review has not been sent yet. It is already written: send it by WhatsApp."),
    rate_limited: t("Trop d’envois en peu de temps. Réessayez dans un moment.", "Too many attempts in a short time. Try again in a moment."),
    error: t("L’envoi n’a pas abouti. Réessayez, ou envoyez votre avis par WhatsApp.", "Your review did not go through. Try again, or send it by WhatsApp."),
  };

  return (
    <section data-own-actions className="avis-open bg-laque text-neige">
      <Ceiling lang={lang} note={values.note} />
      <div className="wrap grid gap-x-6 gap-y-8 pb-[clamp(3.5rem,6vw,6rem)] lg:min-h-[min(100svh,56rem)] lg:grid-cols-12">
        <div className="avis-head lg:col-span-6">
          <h1 className="display-xl max-w-[12ch]">{t("Comment s’est passé votre trajet\u00A0?", "How was your\u00A0ride?")}</h1>
          <p className="lead mt-4 max-w-[34ch] text-neige/80 lg:mt-5">
            {t("Quelques mots suffisent. Ils aident ceux qui cherchent un chauffeur.", "A few words are enough. They help people looking for a chauffeur.")}
          </p>
        </div>

        {status === "sent" ? (
          <div ref={resultRef} tabIndex={-1} role="status" className="self-end outline-none lg:col-span-5 lg:col-start-8">
            <h2 className="display-lg">{t("Merci, votre avis est arrivé", "Thank you, we have your review")}</h2>
            <p className="lead mt-4 max-w-[40ch] text-neige/80">
              {site.googleReview
                ? t("Vous pouvez aussi le publier sur Google, où d’autres voyageurs le liront.", "You can also post it on Google, where other travellers will read it.")
                : t("Nous lisons chaque avis. Le vôtre peut ensuite paraître sur cette page.", "We read every review. Yours may then appear on this page.")}
            </p>
            {site.googleReview && (
              // Le texte est copié : il ne reste qu'à le coller chez Google.
              <ButtonLink href={site.googleReview} variant="snow" className="mt-7" onClick={() => void navigator.clipboard?.writeText(values.avis.trim()).catch(() => {})}>
                {t("Copier mon avis et ouvrir Google", "Copy my review and open Google")} <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
              </ButtonLink>
            )}
          </div>
        ) : (
          <form
            ref={formRef} onSubmit={onSubmit} action="/api/avis" method="post" noValidate
            onFocus={linked ? () => void loadSchema().catch(() => {}) : undefined} className="relative grid content-end gap-7 lg:col-span-5 lg:col-start-8 lg:pt-28"
          >
            <noscript>
              <p className="rounded-control border border-neige/30 p-4">
                {t("Ce formulaire a besoin de JavaScript. Sans lui, écrivez-nous à", "This form needs JavaScript. Without it, write to")}{" "}
                <a href={mailHref} className="underline underline-offset-4">{site.email}</a>.
              </p>
            </noscript>
            <fieldset aria-describedby={errors.note ? "avis-note-erreur" : undefined}>
              <legend className="small text-brume">{t("Votre note", "Your rating")}</legend>
              <div className="flex flex-wrap items-center gap-x-4">
                <div className="avis-note">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <label key={n} data-on={values.note === n || undefined}>
                      <input type="radio" name="note" value={n} checked={values.note === n} onChange={() => set("note", n)} aria-label={outOfFive(n, lang)} />
                      <svg aria-hidden viewBox="0 0 24 24"><path d={STAR} /></svg>
                    </label>
                  ))}
                </div>
                {values.note > 0 && <span aria-hidden className="nums">{outOfFive(values.note, lang)}</span>}
              </div>
              {errors.note && <p id="avis-note-erreur" className="small mt-1 text-erreur-clair">{say(lang, errors.note)}</p>}
            </fieldset>
            <Field name="avis" label={t("Votre avis", "Your review")} error={errors.avis} required>
              {(p) => <textarea {...p} rows={2} maxLength={1000} value={values.avis} onChange={(e) => set("avis", e.target.value)} className={`${p.className} max-h-[50svh] min-h-20 resize-y py-2 leading-normal [field-sizing:content]`} />}
            </Field>
            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              <Field name="nom" label={t("Nom", "Name")} error={errors.nom} required>
                {(p) => <input {...p} type="text" autoComplete="name" autoCapitalize="words" maxLength={100} value={values.nom} onChange={(e) => set("nom", e.target.value)} />}
              </Field>
              <Field name="trajet" label={t("Trajet (facultatif)", "Ride (optional)")} error={errors.trajet}>
                {(p) => <input {...p} type="text" autoComplete="off" maxLength={120} value={values.trajet} onChange={(e) => set("trajet", e.target.value)} />}
              </Field>
              {linkedAtStart && (
                <div className="sm:col-span-2">
                  <Field name="email" label="E-mail" error={errors.email} required>
                    {(p) => <input {...p} type="email" autoComplete="email" spellCheck={false} maxLength={160} value={values.email} onChange={(e) => set("email", e.target.value)} />}
                  </Field>
                </div>
              )}
            </div>

            {/* Champ piège pour les robots : invisible, hors tabulation. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="avis-controle">{t("Ne pas remplir", "Leave empty")}</label>
              <input id="avis-controle" name="ba_controle" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore="" data-lpignore="true" data-bwignore="" />
            </div>

            <div>
              {problem && <div ref={resultRef} tabIndex={-1} role="alert" className="mb-5 scroll-my-28 rounded-card border border-neige/30 p-5 outline-none">{problems[problem]}</div>}
              <div className="flex flex-wrap gap-3">
                <Button type="submit" variant={linked && problem ? "ghost" : "snow"} disabled={!active || sending} className="min-w-52 max-sm:w-full">
                  {!linked ? byWhatsApp : sending ? t("Envoi en cours", "Sending") : problem ? t("Réessayer l’envoi", "Try again") : t("Envoyer mon avis", "Send my review")}
                </Button>
                {linked && problem && <ButtonLink href={whatsappHref(composeReview(values, lang))} variant="snow" className="max-sm:w-full">{byWhatsApp}</ButtonLink>}
              </div>
              <p role="status" className={status === "opened" ? "mt-5 max-w-[48ch]" : "sr-only"}>
                {sending && t("Envoi en cours", "Sending")}
                {status === "opened" && t("Merci. Il reste à appuyer sur «\u00A0Envoyer\u00A0» dans WhatsApp.", "Thank you. Now press “Send” in WhatsApp.")}
              </p>
              <p className="small mt-4 max-w-[52ch] text-brume">
                {linkedAtStart
                  ? t("Nous pouvons publier votre avis et votre prénom, jamais votre adresse.", "We may publish your review and first name, never your email.")
                  : t("Nous pouvons publier votre avis et votre prénom, rien d’autre.", "We may publish your review and first name, nothing else.")}{" "}
                <Link href="/privacy" target="_blank" className="underline underline-offset-4 hover:text-neige">{t("Protection des données", "Privacy policy")}</Link>
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

type ControlProps = { id: string; name: string; required?: boolean; className: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

function Field({ name, label, error, required, children }: { name: Name; label: string; error?: string; required?: boolean; children: (props: ControlProps) => ReactNode }) {
  const { lang } = useLang();
  const id = `avis-${name}`;
  return (
    <div>
      <label htmlFor={id} className="small block text-brume">{label}</label>
      {children({
        id, name, required, "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-erreur` : undefined,
        className: "avis-line block min-h-12 w-full rounded-none border-b bg-transparent text-[1.125rem] text-neige",
      })}
      {error && <p id={`${id}-erreur`} className="small mt-2 text-erreur-clair">{say(lang, error)}</p>}
    </div>
  );
}
