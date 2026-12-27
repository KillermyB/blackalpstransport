"use client";

import { MessageCircle } from "lucide-react";
import { useLang } from "@/components/site/lang";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode, type SubmitEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import type { ContactResponse } from "@/lib/booking/types";
import { mailHref, phoneIn, site, telHref, whatsappHref } from "@/lib/site";
import { compose, mailTo, missing, names, type Errors, type Name, type Values } from "./message";
import type { Lang } from "@/lib/i18n";
import { say } from "@/lib/messages";
import "./contact.css";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; email: string }
  /** Le message est ouvert dans l'application du visiteur : c'est lui qui l'envoie. */
  | { kind: "opened"; by: "whatsapp" | "email" };

type Problem = "not_configured" | "rate_limited" | "error";

const empty: Values = { nom: "", email: "", telephone: "", message: "" };

const Nowrap = ({ children }: { children: string }) => <span className="whitespace-nowrap">{children}</span>;
const PhoneLink = () => <a href={telHref} className="nums whitespace-nowrap underline underline-offset-4">{phoneIn(useLang().lang)}</a>;

type Words = { title: string; text: ReactNode };
const problems: Record<Lang, Record<Problem, Words>> = {
  fr: {
    not_configured: {
      title: "Envoyez-le par WhatsApp",
      text: <>Votre message n’est pas encore parti. Il est déjà rédigé.</>,
    },
    rate_limited: {
      title: "Trop d’envois en peu de temps",
      text: <>Votre message n’est pas parti. Réessayez dans un moment, ou <Nowrap>envoyez-le</Nowrap> autrement&nbsp;: il est déjà rédigé.</>,
    },
    error: {
      title: "L’envoi n’a pas abouti",
      text: <>Nous ne pouvons pas confirmer que votre message est arrivé. Réessayez, ou <Nowrap>envoyez-le</Nowrap> autrement&nbsp;: il est déjà rédigé.</>,
    },
  },
  en: {
    not_configured: {
      title: "Send it by WhatsApp",
      text: <>Your message has not been sent yet. It is already written.</>,
    },
    rate_limited: {
      title: "Too many messages in a short time",
      text: <>Your message was not sent. Try again in a moment, or send it another way: it is already written.</>,
    },
    error: {
      title: "Your message did not go through",
      text: <>We can’t confirm that your message arrived. Try again, or send it another way: it is already written.</>,
    },
  },
};

const readForm = (form: HTMLFormElement) => {
  const data = new FormData(form);
  return Object.fromEntries(names.map((n) => [n, String(data.get(n) ?? "")])) as Values;
};

const isName = (key: unknown): key is Name => names.includes(key as Name);

/** Les règles de validation se chargent dès que l'on touche au formulaire, pas avec la page. */
const loadSchema = () => import("@/lib/booking/types");

/** `linked` : l'agenda ou la messagerie est relié, le message part du site. Sinon il part du WhatsApp du visiteur. */
export function ContactForm({ linked: linkedAtStart }: { linked: boolean }) {
  const { lang, t } = useLang();
  const [linked, setLinked] = useState(linkedAtStart);
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  /** Reste affiché pendant un nouvel essai : la page ne saute pas. */
  const [problem, setProblem] = useState<Problem | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const again = useRef(false);
  /** Avant que la page soit active, un envoi afficherait la réponse brute du serveur. */
  const [active, setActive] = useState(false);

  // Ce qui a été écrit avant le chargement du script entre dans l'état : sinon le rendu suivant l'effacerait.
  // Le bouton s'active dans le même rendu, jamais avant.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!formRef.current) return;
      const typed = readForm(formRef.current);
      if (names.some((n) => typed[n])) setValues(typed);
      setActive(true);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (status.kind === "sent" || (status.kind === "idle" && problem)) resultRef.current?.focus();
    if (status.kind === "idle" && again.current) {
      again.current = false;
      formRef.current?.querySelector("input")?.focus();
    }
  }, [status, problem]);

  const set = (name: Name, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  /** Rend `true` s'il y a quelque chose à corriger, et y mène. */
  const showErrors = (next: Errors) => {
    setErrors(next);
    const first = names.find((n) => next[n]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
    return Boolean(first);
  };

  const fail = (reason: Problem) => {
    setProblem(reason);
    setStatus({ kind: "idle" });
  };

  /** Ouvre l'application du visiteur, message rédigé. Rien ne doit attendre avant : le navigateur bloquerait la fenêtre. */
  const handOver = (by: "whatsapp" | "email") => {
    if (showErrors(missing(values))) return;
    const text = compose(values);
    if (by === "whatsapp") window.open(whatsappHref(text), "_blank", "noopener");
    else window.location.href = mailTo(text, lang);
    setProblem(null);
    setStatus({ kind: "opened", by });
  };

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.kind === "sending") return;
    if (!linked) return handOver("whatsapp");
    const trap = String(new FormData(event.currentTarget).get("ba_controle") ?? "");
    let parsed;
    try {
      const { contactSchema } = await loadSchema();
      parsed = contactSchema.safeParse({ ...values, langue: lang, ba_controle: trap });
    } catch {
      return fail("error");
    }
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (isName(key)) next[key] ??= issue.message;
      }
      setProblem(null);
      setStatus({ kind: "idle" });
      showErrors(next);
      return;
    }

    setErrors({});
    setStatus({ kind: "sending" });
    let result: ContactResponse;
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
        // Le serveur peut mettre 51 s quand l'agenda et la messagerie répondent mal.
        signal: AbortSignal.timeout(60_000),
      });
      result = (await response.json()) as ContactResponse;
      if (typeof result?.ok !== "boolean") throw new Error("réponse inattendue");
    } catch {
      return fail("error");
    }

    if (result.ok === true) {
      setProblem(null);
      setStatus({ kind: "sent", email: parsed.data.email });
      setValues(empty);
      return;
    }
    if (result.code === "invalid") {
      const next: Errors = {};
      for (const [key, message] of Object.entries(result.fields ?? {})) if (isName(key)) next[key] = message;
      if (Object.keys(next).length) {
        setProblem(null);
        setStatus({ kind: "idle" });
        showErrors(next);
        return;
      }
    }
    if (result.code === "not_configured") setLinked(false);
    fail(result.code === "not_configured" || result.code === "rate_limited" ? result.code : "error");
  }

  /** La touche Entrée passe au champ suivant ; le message, en dernier, garde ses retours à la ligne. */
  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing || !(e.target instanceof HTMLInputElement)) return;
    e.preventDefault();
    const fields = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-line]")];
    fields[fields.indexOf(e.target) + 1]?.focus();
  };

  if (status.kind === "sent") {
    return (
      <div ref={resultRef} tabIndex={-1} role="status" className={`${spread} outline-none`}>
        <h2 className={`${heading} lg:col-span-5`}>{t("Votre message est parti", "Your message is on its way")}</h2>
        <div className="lg:col-span-6 lg:col-start-7">
          <p className="lead max-w-[46ch]">
            {t("Nous vous répondons à l’adresse", "We’ll reply to")} <span className="font-medium break-words">{status.email}</span>{" "}
            {t("ou par téléphone. En cas d’urgence, appelez-nous au", "or by phone. If it’s urgent, call us on")} <PhoneLink />.
          </p>
          <Button variant="outline" className="mt-7" onClick={() => { again.current = true; setStatus({ kind: "idle" }); }}>
            {t("Écrire un autre message", "Write another message")}
          </Button>
        </div>
      </div>
    );
  }

  const sending = status.kind === "sending";
  const byWhatsApp = <><MessageCircle aria-hidden size={18} strokeWidth={1.5} /> {t("Envoyer par WhatsApp", "Send by WhatsApp")}</>;

  return (
    <div className={spread}>
      <div className="lg:col-span-5">
        <h2 className={heading}>{t("Écrire un message", "Write to us")}</h2>
        <p className="mt-5 max-w-[34ch] text-granit">
          {linkedAtStart
            ? t("Nous vous répondons par e-mail ou par téléphone. Les quatre champs sont obligatoires.", "We reply by e-mail or by phone. All four fields are required.")
            : t("Votre WhatsApp s’ouvre avec le message déjà rédigé.", "Your WhatsApp opens with the message already written.")}
        </p>
      </div>
      <form
        ref={formRef} onSubmit={onSubmit} onKeyDown={onKeyDown} action="/api/contact" method="post" noValidate
        onFocus={linked ? () => void loadSchema().catch(() => {}) : undefined} className="relative grid gap-9 lg:col-span-6 lg:col-start-7"
      >
        <noscript>
          <p className="max-w-[60ch] rounded-control border border-encre/30 p-4">
            {t("Ce formulaire a besoin de JavaScript. Sans lui, appelez-nous au", "This form needs JavaScript. Without it, call us on")} <PhoneLink />, {t("écrivez-nous à", "write to")}{" "}
            <a href={mailHref} className="underline underline-offset-4">{site.email}</a> {t("ou", "or")}{" "}
            <a href={whatsappHref()} className="underline underline-offset-4">{t("sur WhatsApp", "message us on WhatsApp")}</a>.
          </p>
        </noscript>
        <Field name="nom" label={t("Nom", "Name")} error={errors.nom}>
          {(p) => <input {...p} type="text" autoComplete="name" autoCapitalize="words" enterKeyHint="next" maxLength={100} value={values.nom} onChange={(e) => set("nom", e.target.value)} />}
        </Field>
        {linkedAtStart && (
          <div className="grid gap-x-8 gap-y-9 sm:grid-cols-2">
            <Field name="email" label="E-mail" error={errors.email}>
              {(p) => <input {...p} type="email" autoComplete="email" spellCheck={false} enterKeyHint="next" maxLength={160} value={values.email} onChange={(e) => set("email", e.target.value)} />}
            </Field>
            <Field name="telephone" label={t("Téléphone", "Phone")} error={errors.telephone}>
              {(p) => <input {...p} type="tel" autoComplete="tel" enterKeyHint="next" maxLength={24} value={values.telephone} onChange={(e) => set("telephone", e.target.value)} className={`${p.className} nums`} />}
            </Field>
          </div>
        )}
        <Field name="message" label="Message" error={errors.message}>
          {(p) => <textarea {...p} rows={4} maxLength={2000} value={values.message} onChange={(e) => set("message", e.target.value)} className={`${p.className} max-h-[60svh] min-h-36 resize-y py-2 leading-normal [field-sizing:content]`} />}
        </Field>

        {/* Champ piège pour les robots : invisible, hors tabulation. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="contact-controle">{t("Ne pas remplir", "Leave empty")}</label>
          <input id="contact-controle" name="ba_controle" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore="" data-lpignore="true" data-bwignore="" />
        </div>

        {problem && (
          <div ref={resultRef} tabIndex={-1} role="alert" className="scroll-my-28 rounded-card bg-givre p-5 outline-none sm:p-6">
            <h3 className="font-medium">{problems[lang][problem].title}</h3>
            <p className="mt-2 max-w-[52ch]">{problems[lang][problem].text}</p>
            {linked && (
              <div className="mt-5 flex flex-wrap gap-3">
                <ButtonLink href={whatsappHref(compose(values))} variant="black" className="max-sm:w-full">{byWhatsApp}</ButtonLink>
                <ButtonLink href={mailTo(compose(values), lang)} variant="outline" className="max-sm:w-full">{t("Envoyer par e-mail", "Send by e-mail")}</ButtonLink>
              </div>
            )}
          </div>
        )}

        <div>
          <div className="flex flex-wrap gap-3">
            {linked ? (
              <Button type="submit" variant={problem ? "outline" : "black"} disabled={!active || sending} className="min-w-52 max-sm:w-full">
                {sending ? t("Envoi en cours", "Sending") : problem ? t("Réessayer l’envoi", "Try again") : t("Envoyer le message", "Send the message")}
              </Button>
            ) : (
              <>
                <Button type="submit" variant="black" disabled={!active} className="max-sm:w-full">{byWhatsApp}</Button>
                <Button variant="outline" disabled={!active} onClick={() => handOver("email")} className="max-sm:w-full">{t("Envoyer par e-mail", "Send by e-mail")}</Button>
              </>
            )}
          </div>
          <div role="status">
            {sending && <p className="sr-only">{t("Envoi en cours", "Sending")}</p>}
            {status.kind === "opened" && (
              <p className="mt-5 max-w-[52ch]">
                <span className="font-medium">{t("Il reste à appuyer sur «\u00A0Envoyer\u00A0» dans", "Now press “Send” in")} {status.by === "whatsapp" ? "WhatsApp" : t("votre messagerie", "your mail app")}.</span>{" "}
                {t("Rien ne s’est ouvert\u00A0?", "Nothing opened?")} <Nowrap>{t("Appelez-nous", "Call us")}</Nowrap> {t("au", "on")} <PhoneLink />.
              </p>
            )}
          </div>
          <p className="small mt-3 text-granit">
            {t("Vos données servent à vous répondre.", "We only use your details to reply to you.")}{" "}
            <Link href="/privacy" target="_blank" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-encre">{t("Protection des données", "Privacy policy")}</Link>
          </p>
        </div>
      </form>
    </div>
  );
}

const spread = "grid gap-x-12 gap-y-12 lg:grid-cols-12";
const heading = "display-xl max-w-[9ch]";

type ControlProps = {
  id: string;
  name: string;
  required: true;
  className: string;
  "data-line": "";
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

/** Une ligne à remplir, comme sur une carte de correspondance. */
function Field({
  name, label, error, children,
}: { name: Name; label: string; error?: string; children: (props: ControlProps) => ReactNode }) {
  const { lang } = useLang();
  const id = `contact-${name}`;
  return (
    <div>
      <label htmlFor={id} className="small mb-1.5 block text-granit">{label}</label>
      {children({
        id, name, required: true, "data-line": "", "aria-invalid": Boolean(error),
        "aria-describedby": error ? `${id}-erreur` : undefined,
        className: "mail-line block min-h-12 w-full rounded-none border-b bg-transparent text-[1.1875rem] text-encre",
      })}
      {error && <p id={`${id}-erreur`} className="small mt-2 text-erreur">{say(lang, error)}</p>}
    </div>
  );
}
