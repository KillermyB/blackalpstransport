"use client";

import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { emptyOffer, offerHref, type OfferDraft } from "@/components/last-minute/message";
import { ButtonLink } from "@/components/ui/button";

/** Enfin, écrire : la phrase à trous devient le message WhatsApp. Sans JavaScript, le lien ouvre un message simple. */
export function Booking() {
  const [draft, setDraft] = useState<OfferDraft>(emptyOffer);
  const id = useId();
  const field = (name: keyof OfferDraft) => ({
    id: `${id}-${name}`,
    value: draft[name],
    onChange: (e: { target: { value: string } }) => setDraft((d) => ({ ...d, [name]: e.target.value })),
  });

  return (
    <section aria-labelledby="lm-message" className="bg-neige">
      <div className="wrap section-y">
        <div className="grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:items-end">
          <h2 id="lm-message" className="display-lg max-w-[12ch] lg:col-span-6">Réservez par WhatsApp</h2>
          <p className="max-w-[42ch] text-granit lg:col-span-5 lg:col-start-8">
            Recopiez ce que vous avez lu dans la story. Le message s’ouvre déjà écrit, vous pouvez encore le modifier.
          </p>
        </div>
        <div role="group" aria-labelledby="lm-message" className="lm-letter">
          <p className="lm-letter-line">«&nbsp;Bonjour, je souhaite réserver cette offre&nbsp;:</p>
          <div className="lm-letter-line">
            <Blank label="Le trajet" htmlFor={`${id}-route`} className="lm-blank-route">
              <input {...field("route")} type="text" maxLength={120} autoComplete="off" />
            </Blank>
          </div>
          <div className="lm-letter-line lm-letter-end">
            <Blank before="le" label="La date" htmlFor={`${id}-day`} className="lm-blank-day">
              <input {...field("day")} type="text" maxLength={40} autoComplete="off" />
            </Blank>
            <Blank before="à" label="L’heure" htmlFor={`${id}-time`} className="lm-blank-time">
              <input {...field("time")} type="text" maxLength={12} autoComplete="off" />
            </Blank>
            <Blank before="pour" label="Passagers" htmlFor={`${id}-people`} after={<>.&nbsp;»</>} className="lm-blank-people">
              <select {...field("people")}>
                <option value="">{" "}</option>
                {Array.from({ length: 16 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              <ChevronDown aria-hidden size={20} strokeWidth={1.5} />
            </Blank>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-x-10 gap-y-5 sm:flex-row sm:items-center lg:mt-14">
          <ButtonLink href={offerHref(draft)} variant="black" className="min-h-14 shrink-0">
            Ouvrir le message WhatsApp <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
          </ButtonLink>
          <p className="max-w-[48ch] text-granit">
            Les offres dépendent des disponibilités. Celle que vous avez vue peut déjà être prise.
          </p>
        </div>
      </div>
    </section>
  );
}

function Blank({ before, after, label, htmlFor, className, children }: {
  before?: string; after?: ReactNode; label: string; htmlFor: string; className: string; children: ReactNode;
}) {
  return (
    <span className={`lm-blank ${className}`}>
      {before && <span className="lm-blank-word">{before}</span>}
      <span className="lm-blank-field">
        {children}
        <label htmlFor={htmlFor}>{label}</label>
      </span>
      {after && <span className="lm-blank-word lm-blank-after">{after}</span>}
    </span>
  );
}
