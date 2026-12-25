"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { Contact, Draft, Errors } from "./draft";
import { describedBy, FieldError, fieldId, inputClass, Label, TextField } from "./fields";

type Props = {
  draft: Draft;
  contact: Contact;
  errors: Errors;
  /** Agenda relié : la demande part du site. Sinon elle part du WhatsApp du visiteur, qui porte déjà son numéro. */
  linked: boolean;
  onDraft: (patch: Partial<Draft>) => void;
  onChange: (patch: Partial<Contact>) => void;
};

export function SectionContact({ draft: d, contact: c, errors, linked, onDraft, onChange }: Props) {
  const [more, setMore] = useState(!!d.bagages);
  return (
    <div>
      <h2 className="display-md mb-4">{linked ? "Où vous répondre\u00A0?" : "À quel nom\u00A0?"}</h2>
      <div className="grid gap-5">
        <TextField
          name="nom" label="Nom et prénom" autoComplete="name" autoCapitalize="words" maxLength={100}
          value={c.nom} onValue={(nom) => onChange({ nom })} error={errors.nom}
        />
        {linked && (
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <TextField
              name="telephone" label="Téléphone" type="tel" inputMode="tel" autoComplete="tel" maxLength={24}
              value={c.telephone} onValue={(telephone) => onChange({ telephone })} error={errors.telephone}
            />
            <TextField
              name="email" label="E-mail" type="email" inputMode="email" autoComplete="email" maxLength={160} spellCheck={false}
              value={c.email} onValue={(email) => onChange({ email })} error={errors.email}
            />
          </div>
        )}

        <details className="group border-y border-encre/15" open={more || !!errors.message || !!errors.bagages} onToggle={(e) => setMore(e.currentTarget.open)}>
          <summary className="flex min-h-14 cursor-pointer py-2 leading-snug list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
            <span>Bagages, siège enfant, message <span className="text-granit">(facultatif)</span></span>
            <ChevronDown aria-hidden size={20} strokeWidth={1.5} className="shrink-0 transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <div className="grid gap-5 pb-6 pt-2">
            <TextField
              name="bagages" label="Bagages" optional maxLength={120} autoComplete="off" placeholder="Par exemple 3 valises et 2 paires de skis"
              value={d.bagages} onValue={(bagages) => onDraft({ bagages })} error={errors.bagages}
            />
            <div>
              <Label htmlFor={fieldId("message")} optional>Message</Label>
              <textarea
                id={fieldId("message")} name="message" rows={3} maxLength={1000}
                placeholder="Par exemple une étape en route ou l’âge des enfants"
                value={c.message} onChange={(e) => onChange({ message: e.target.value })}
                aria-invalid={errors.message ? true : undefined} aria-describedby={describedBy("message", errors.message)}
                className={`${inputClass} resize-y py-3`}
              />
              <FieldError name="message">{errors.message}</FieldError>
            </div>
          </div>
        </details>

        {/* Champ piège, invisible pour les personnes */}
        <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
          <label htmlFor={fieldId("ba_controle")}>Ne pas remplir</label>
          <input
            id={fieldId("ba_controle")} name="ba_controle" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore
            value={c.ba_controle} onChange={(e) => onChange({ ba_controle: e.target.value })}
          />
        </div>
        <p className="small max-w-[60ch] text-granit">
          {linked
            ? "Vos données servent uniquement à traiter votre demande. "
            : "La demande part de votre WhatsApp, déjà rédigée\u00A0: il ne reste qu’à l’envoyer. "}
          <Link href="/privacy" target="_blank" className="inline-block py-1 text-encre underline underline-offset-4">Protection des données</Link>
        </p>
      </div>
    </div>
  );
}
