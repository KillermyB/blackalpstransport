"use client";

import { MessageCircle } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type SubmitEvent } from "react";
import { TextLink } from "@/components/service/text-link";
import { Button, ButtonLink } from "@/components/ui/button";
import type { ContactResponse } from "@/lib/booking/types";
import { mailHref, site, telHref, whatsappHref } from "@/lib/site";

const names = ["nom", "email", "telephone", "message"] as const;
type Name = (typeof names)[number];
type Values = Record<Name, string>;
type Errors = Partial<Record<Name, string>>;

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent"; email: string }
  | { kind: "failed"; reason: "not_configured" | "rate_limited" | "error" };

const empty: Values = { nom: "", email: "", telephone: "", message: "" };

const Nowrap = ({ children }: { children: string }) => <span className="whitespace-nowrap">{children}</span>;

const failure = {
  not_configured: {
    title: "Le formulaire n’est pas encore relié à notre messagerie",
    text: <>Votre message n’est pas parti. Envoyez-le par WhatsApp ou par <Nowrap>e-mail</Nowrap>&nbsp;: il est déjà rédigé.</>,
  },
  rate_limited: {
    title: "Trop d’envois en peu de temps",
    text: <>Votre message n’est pas parti. Réessayez dans un moment, ou envoyez-le par WhatsApp ou par <Nowrap>e-mail</Nowrap>&nbsp;: il est déjà rédigé.</>,
  },
  error: {
    title: "L’envoi n’a pas abouti",
    text: <>Nous ne pouvons pas confirmer que votre message est arrivé. Réessayez, ou envoyez-le par WhatsApp ou par <Nowrap>e-mail</Nowrap>&nbsp;: il est déjà rédigé.</>,
  },
};

const compose = (v: Values) =>
  `${v.message.trim()}\n\n${v.nom.trim()}\n${v.telephone.trim()}\n${v.email.trim()}`;

const readForm = (form: HTMLFormElement) => {
  const data = new FormData(form);
  return Object.fromEntries(names.map((n) => [n, String(data.get(n) ?? "")])) as Values;
};

const isName = (key: unknown): key is Name => names.includes(key as Name);

/** Les règles de validation se chargent dès que l'on touche au formulaire, pas avec la page. */
const loadSchema = () => import("@/lib/booking/types");

export function ContactForm() {
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ kind: "idle" });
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
    if (status.kind === "sent" || status.kind === "failed") resultRef.current?.focus();
    if (status.kind === "idle" && again.current) {
      again.current = false;
      formRef.current?.querySelector("input")?.focus();
    }
  }, [status]);

  const set = (name: Name, value: string) => {
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const showErrors = (next: Errors) => {
    setErrors(next);
    const first = names.find((n) => next[n]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  };

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.kind === "sending") return;
    const trap = String(new FormData(event.currentTarget).get("ba_controle") ?? "");
    let parsed;
    try {
      const { contactSchema } = await loadSchema();
      parsed = contactSchema.safeParse({ ...values, ba_controle: trap });
    } catch {
      setStatus({ kind: "failed", reason: "error" });
      return;
    }
    if (!parsed.success) {
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (isName(key)) next[key] ??= issue.message;
      }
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
        signal: AbortSignal.timeout(45_000),
      });
      result = (await response.json()) as ContactResponse;
      if (typeof result?.ok !== "boolean") throw new Error("réponse inattendue");
    } catch {
      setStatus({ kind: "failed", reason: "error" });
      return;
    }

    if (result.ok === true) {
      setStatus({ kind: "sent", email: parsed.data.email });
      setValues(empty);
      return;
    }
    if (result.code === "invalid") {
      const next: Errors = {};
      for (const [key, message] of Object.entries(result.fields ?? {})) if (isName(key)) next[key] = message;
      if (Object.keys(next).length) {
        setStatus({ kind: "idle" });
        showErrors(next);
        return;
      }
    }
    setStatus({
      kind: "failed",
      reason: result.code === "not_configured" || result.code === "rate_limited" ? result.code : "error",
    });
  }

  if (status.kind === "sent") {
    return (
      <div ref={resultRef} tabIndex={-1} role="status" className={`${spread} outline-none`}>
        <h2 className={`${heading} lg:col-span-5`}>Votre message est parti</h2>
        <div className="lg:col-span-6 lg:col-start-7">
          <p className="lead max-w-[46ch]">
            Nous vous répondons à l’adresse <span className="font-medium break-words">{status.email}</span> ou par
            téléphone. En cas d’urgence, appelez-nous au{" "}
            <a href={telHref} className="nums whitespace-nowrap underline underline-offset-4">{site.phone}</a>.
          </p>
          <Button variant="outline" className="mt-7" onClick={() => { again.current = true; setStatus({ kind: "idle" }); }}>
            Écrire un autre message
          </Button>
        </div>
      </div>
    );
  }

  const sending = status.kind === "sending";
  const text = compose(values);
  const failed = status.kind === "failed" ? failure[status.reason] : null;

  return (
    <div className={spread}>
      <div className="lg:col-span-5">
        <h2 className={heading}>Écrire un message</h2>
        <p className="mt-5 max-w-[34ch] text-granit">
          Les quatre champs sont obligatoires. Pour un trajet, la réservation en ligne vous demande aussi la date, le lieu
          et le véhicule.
        </p>
        <TextLink href="/reservation" className="mt-3">Réserver un trajet</TextLink>
      </div>
      <form ref={formRef} onSubmit={onSubmit} action="/api/contact" method="post" noValidate onFocus={() => void loadSchema().catch(() => {})} className="relative grid gap-9 lg:col-span-6 lg:col-start-7">
        <noscript>
          <p className="max-w-[60ch] rounded-control border border-encre/30 p-4">
            Ce formulaire a besoin de JavaScript. Sans lui, appelez-nous au{" "}
            <a href={telHref} className="nums whitespace-nowrap underline underline-offset-4">{site.phone}</a>, écrivez-nous à{" "}
            <a href={mailHref} className="underline underline-offset-4">{site.email}</a> ou{" "}
            <a href={whatsappHref()} className="underline underline-offset-4">sur WhatsApp</a>.
          </p>
        </noscript>
        <Field name="nom" label="Nom" error={errors.nom}>
          {(p) => <input {...p} type="text" autoComplete="name" maxLength={100} value={values.nom} onChange={(e) => set("nom", e.target.value)} className={control(errors.nom)} />}
        </Field>
        <div className="grid gap-x-8 gap-y-9 sm:grid-cols-2">
          <Field name="email" label="E-mail" error={errors.email}>
            {(p) => <input {...p} type="email" autoComplete="email" maxLength={160} value={values.email} onChange={(e) => set("email", e.target.value)} className={control(errors.email)} />}
          </Field>
          <Field name="telephone" label="Téléphone" error={errors.telephone}>
            {(p) => <input {...p} type="tel" autoComplete="tel" maxLength={24} value={values.telephone} onChange={(e) => set("telephone", e.target.value)} className={`${control(errors.telephone)} nums`} />}
          </Field>
        </div>
        <Field name="message" label="Message" error={errors.message}>
          {(p) => <textarea {...p} rows={4} maxLength={2000} value={values.message} onChange={(e) => set("message", e.target.value)} className={`${control(errors.message)} min-h-36 resize-y py-2 leading-normal`} />}
        </Field>

        {/* Champ piège pour les robots : invisible, hors tabulation. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="contact-controle">Ne pas remplir</label>
          <input id="contact-controle" name="ba_controle" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore="" data-lpignore="true" data-bwignore="" />
        </div>

        {failed && (
          <div ref={resultRef} tabIndex={-1} role="alert" className="rounded-card bg-givre p-5 outline-none sm:p-6">
            <h3 className="font-medium">{failed.title}</h3>
            <p className="mt-2 max-w-[52ch]">{failed.text}</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <ButtonLink href={whatsappHref(text)} variant="black">
                <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Ouvrir WhatsApp
              </ButtonLink>
              <ButtonLink
                href={`${mailHref}?subject=${encodeURIComponent("Message depuis le site")}&body=${encodeURIComponent(text.replace(/\r?\n/g, "\r\n"))}`}
                variant="outline"
              >
                Ouvrir mon e-mail
              </ButtonLink>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button type="submit" variant={failed ? "outline" : "black"} disabled={!active || sending} className="min-w-52">
            {sending ? "Envoi en cours" : failed ? "Réessayer l’envoi" : "Envoyer le message"}
          </Button>
          <p className="small max-w-[36ch] text-granit">
            Vos données servent à vous répondre.{" "}
            <a href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-encre">Protection des données</a>
          </p>
        </div>
        <p role="status" className="sr-only">{sending ? "Envoi en cours" : ""}</p>
      </form>
    </div>
  );
}

const spread = "grid gap-x-12 gap-y-12 lg:grid-cols-12";
const heading = "display-xl max-w-[9ch]";

/** Des lignes à remplir, comme sur une carte de correspondance. */
const control = (error?: string) =>
  `block min-h-12 w-full rounded-none border-b bg-transparent text-[1.1875rem] text-encre transition-colors duration-150 focus:border-encre focus-visible:outline-offset-4 ${
    error ? "border-erreur" : "border-encre/55 hover:border-encre"
  }`;

type ControlProps = {
  id: string;
  name: string;
  required: true;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
};

function Field({
  name, label, error, children,
}: { name: Name; label: string; error?: string; children: (props: ControlProps) => ReactNode }) {
  const id = `contact-${name}`;
  return (
    <div>
      <label htmlFor={id} className="small mb-1.5 block text-granit">{label}</label>
      {children({
        id, name, required: true, "aria-invalid": Boolean(error),
        "aria-describedby": error ? `${id}-erreur` : undefined,
      })}
      {error && <p id={`${id}-erreur`} className="small mt-2 text-erreur">{error}</p>}
    </div>
  );
}
