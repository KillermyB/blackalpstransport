"use client";

import Link from "next/link";
import type { Contact, Errors } from "./draft";
import { describedBy, FieldError, fieldId, inputClass, Label, TextField } from "./fields";

type Props = { contact: Contact; errors: Errors; onChange: (patch: Partial<Contact>) => void };

export function StepContact({ contact: c, errors, onChange }: Props) {
  return (
    <div className="grid gap-6">
      <TextField
        name="nom" label="Nom et prénom" autoComplete="name" autoCapitalize="words" maxLength={100}
        value={c.nom} onValue={(nom) => onChange({ nom })} error={errors.nom}
      />
      <div className="grid items-start gap-6 sm:grid-cols-2">
        <TextField
          name="telephone" label="Téléphone" type="tel" inputMode="tel" autoComplete="tel" maxLength={24}
          hint="Pour vous joindre le jour du trajet"
          value={c.telephone} onValue={(telephone) => onChange({ telephone })} error={errors.telephone}
        />
        <TextField
          name="email" label="E-mail" type="email" inputMode="email" autoComplete="email" maxLength={160} spellCheck={false}
          hint="Pour recevoir la copie de votre demande"
          value={c.email} onValue={(email) => onChange({ email })} error={errors.email}
        />
      </div>
      <div>
        <Label htmlFor={fieldId("message")} optional>Message</Label>
        <textarea
          id={fieldId("message")}
          name="message"
          rows={4}
          maxLength={1000}
          placeholder="Par exemple une étape en route ou une aide pour monter à bord"
          value={c.message}
          onChange={(e) => onChange({ message: e.target.value })}
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describedBy("message", errors.message)}
          className={`${inputClass} resize-y py-3`}
        />
        <FieldError name="message">{errors.message}</FieldError>
      </div>
      {/* Champ piège, invisible pour les personnes */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
        <label htmlFor={fieldId("site")}>Ne pas remplir</label>
        <input id={fieldId("site")} name="site" type="text" tabIndex={-1} autoComplete="off" value={c.site} onChange={(e) => onChange({ site: e.target.value })} />
      </div>
      <p className="small max-w-[60ch] text-granit">
        Vos données servent uniquement à traiter votre demande.{" "}
        <Link href="/privacy" target="_blank" className="inline-block py-1 text-encre underline underline-offset-4">Protection des données</Link>
      </p>
    </div>
  );
}
