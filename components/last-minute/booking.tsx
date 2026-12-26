"use client";

import { ChevronDown, MessageCircle } from "lucide-react";
import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { emptyOffer, offerHref, readTime, type OfferDraft } from "@/components/last-minute/message";
import { ButtonLink } from "@/components/ui/button";

type Name = keyof OfferDraft;
const order: Name[] = ["route", "day", "time", "people"];
const idOf = (name: Name) => `lm-${name}`;
const focusOn = (name: Name) => document.getElementById(idOf(name))?.focus();

/** Enfin, écrire : la phrase à trous devient le message WhatsApp. Sans JavaScript, le lien ouvre un message simple. */
export function Booking() {
  const [draft, setDraft] = useState<OfferDraft>(emptyOffer);
  const [wrongTime, setWrongTime] = useState(false);

  const write = (name: Name, value: string) => setDraft((d) => ({ ...d, [name]: value }));
  const field = (name: Name) => ({
    id: idOf(name),
    value: draft[name],
    onChange: (e: { target: { value: string } }) => {
      write(name, e.target.value);
      if (name === "time") setWrongTime(false);
    },
  });
  /** Entrée passe au trou suivant, comme l'annonce la touche du clavier. */
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const next = order[order.findIndex((name) => idOf(name) === (e.target as HTMLElement).id) + 1];
    if (e.key !== "Enter" || e.nativeEvent.isComposing || !next) return;
    e.preventDefault();
    focusOn(next);
  };
  const checkTime = () => {
    const time = readTime(draft.time);
    if (time === null) setWrongTime(true);
    else write("time", time);
  };
  const onSend = (e: MouseEvent) => {
    if (readTime(draft.time) !== null) return;
    e.preventDefault();
    setWrongTime(true);
    focusOn("time");
  };

  return (
    <section data-own-actions aria-labelledby="lm-message" className="bg-neige">
      <div className="wrap section-y">
        <div className="grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:items-end">
          <h2 id="lm-message" tabIndex={-1} className="display-lg max-w-[12ch] outline-none lg:col-span-6">Réservez par WhatsApp</h2>
          <p className="max-w-[42ch] text-granit lg:col-span-5 lg:col-start-8">
            Recopiez ce que vous avez lu dans la story. Le message s’ouvre déjà écrit, vous pouvez encore le modifier.
          </p>
        </div>
        <div role="group" aria-labelledby="lm-message" onKeyDown={onKeyDown} className="lm-letter">
          <p>«&nbsp;Bonjour, je souhaite réserver cette&nbsp;offre&nbsp;:</p>
          <div className="lm-letter-line">
            <Blank label="Le trajet" name="route">
              <span className="lm-grow" data-value={draft.route}>
                <textarea {...field("route")} rows={1} maxLength={120} autoComplete="off" enterKeyHint="next" />
              </span>
            </Blank>
          </div>
          <div className="lm-letter-line lm-letter-end">
            <Blank before="le" label="La date" name="day">
              <input {...field("day")} type="text" maxLength={40} autoComplete="off" enterKeyHint="next" />
            </Blank>
            <Blank before="à" label={wrongTime ? "Vérifiez l’heure" : "L’heure"} wrong={wrongTime} name="time">
              <input {...field("time")} type="text" maxLength={24} autoComplete="off" enterKeyHint="next" aria-invalid={wrongTime || undefined} onBlur={checkTime} />
            </Blank>
            <Blank before="pour" label="Passagers" name="people" after={<>.&nbsp;»</>}>
              <select {...field("people")}>
                <option value="">{" "}</option>
                {Array.from({ length: 16 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              <ChevronDown aria-hidden size={20} strokeWidth={1.5} />
            </Blank>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-x-10 gap-y-5 sm:flex-row sm:items-center">
          <ButtonLink href={offerHref(draft)} onClick={onSend} variant="black" className="min-h-14 shrink-0">
            <MessageCircle aria-hidden size={20} strokeWidth={1.5} /> Envoyer par WhatsApp
          </ButtonLink>
          <p className="max-w-[48ch] text-granit">
            Les offres dépendent des disponibilités. Celle que vous avez vue peut déjà être prise.
          </p>
        </div>
      </div>
    </section>
  );
}

/** Un trou de la phrase : le mot d'avant, la réponse sur son trait, et son nom dessous. */
function Blank({ before, after, label, wrong, name, children }: {
  before?: string; after?: ReactNode; label: string; wrong?: boolean; name: Name; children: ReactNode;
}) {
  return (
    <span className="lm-blank" data-blank={name}>
      {before && <span className="lm-blank-word">{before}</span>}
      <span className="lm-blank-field">
        <span className="lm-blank-line" data-wrong={wrong || undefined}>{children}</span>
        <label htmlFor={idOf(name)}>{label}</label>
      </span>
      {after && <span className="lm-blank-word lm-blank-after">{after}</span>}
    </span>
  );
}
