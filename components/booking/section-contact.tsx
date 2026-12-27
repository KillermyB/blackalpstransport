"use client";

import { ChevronDown } from "lucide-react";
import { useLang } from "@/components/site/lang";
import Link from "@/components/ui/link";
import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { say } from "@/lib/messages";
import { hasEnoughDigits, international } from "@/lib/booking/phone";
import { mailRequestHref, showsTransportNumber, type Contact, type Draft, type Errors, type FieldName } from "./draft";
import { errorId, fieldId, hintId } from "./fields";
import { NameSign } from "./name-sign";

type Props = {
  draft: Draft;
  contact: Contact;
  errors: Errors;
  /** Agenda relié : la demande part du site. Sinon elle part du WhatsApp du visiteur, qui porte déjà son numéro. */
  linked: boolean;
  onDraft: (patch: Partial<Draft>) => void;
  onChange: (patch: Partial<Contact>) => void;
};

type CellProps = { name: FieldName; label: string; error?: string; /** Une aide portée par hintId(name) est affichée */ hint?: boolean; optional?: boolean; onValue: (v: string) => void };
type TextProps = CellProps & { long?: false } & Omit<ComponentProps<"input">, "name" | "onChange" | "id">;
type LongProps = CellProps & { long: true } & Omit<ComponentProps<"textarea">, "name" | "onChange" | "id">;

/** Une case de la carte blanche, libellé dedans, comme « Départ » et « Arrivée ». */
function Cell({ name, label, error, hint, optional, onValue, long, ...field }: TextProps | LongProps) {
  const { t } = useLang();
  const shared = {
    id: fieldId(name), name, "aria-required": optional ? undefined : true, "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId(name) : hint ? hintId(name) : undefined, className: "contact-input",
  } as const;
  return (
    <label htmlFor={fieldId(name)} data-invalid={error ? true : undefined} className="contact-cell">
      <span className="block truncate text-[0.9375rem] font-medium leading-snug text-granit">
        {label}{optional && <span className="font-normal"> {t("(facultatif)", "(optional)")}</span>}
      </span>
      {long ? (
        <textarea rows={2} {...shared} {...(field as ComponentProps<"textarea">)} onChange={(e) => onValue(e.target.value)} />
      ) : (
        <input {...shared} {...(field as ComponentProps<"input">)} onChange={(e) => onValue(e.target.value)} />
      )}
    </label>
  );
}

/** Les messages viennent sous la carte, en entier, chacun relié à sa case. */
function CardErrors({ errors, names }: { errors: Errors; names: FieldName[] }): ReactNode {
  const { lang } = useLang();
  return names.filter((n) => errors[n]).map((n) => (
    <p key={n} id={errorId(n)} className="mt-2 text-center font-medium leading-snug text-erreur-clair">{say(lang, errors[n])}</p>
  ));
}

/** Dernière question : le nom, en grand sur le panneau du chauffeur, et le strict nécessaire pour répondre. */
export function SectionContact({ draft: d, contact: c, errors, linked, onDraft, onChange }: Props) {
  const { lang, t } = useLang();
  const [more, setMore] = useState(!!d.bagages);
  const extra = useRef<HTMLDivElement>(null);
  const travels = showsTransportNumber(d);
  const back = travels && d.type === "aller-retour";
  const cells = (linked ? 2 : 0) + (travels ? 1 : 0) + (back ? 1 : 0);
  const number = { optional: true, type: "text", placeholder: t("Par exemple LX\u00A01234", "For example LX\u00A01234"), maxLength: 40, autoComplete: "off", autoCapitalize: "characters", spellCheck: false } as const;
  const [phoneLeft, setPhoneLeft] = useState(false);
  const abroad = phoneLeft && !errors.telephone && hasEnoughDigits(c.telephone) && !international(c.telephone);
  return (
    <div className={`contact-card mx-auto ${linked ? "max-w-[46rem]" : "max-w-[34rem]"}`} data-cells={cells} data-linked={linked || undefined}>
      <div className="contact-sheet">
        <NameSign
          id={fieldId("nom")} name="nom" enterKeyHint={cells ? "next" : "send"} invalid={!!errors.nom}
          value={c.nom} onChange={(e) => onChange({ nom: e.target.value })} aria-describedby={errors.nom ? errorId("nom") : undefined}
        />
        {cells > 0 && (
          <div className="contact-cells">
            {linked && (
              <>
                <Cell
                  name="telephone" label={t("Téléphone", "Phone")} type="tel" inputMode="tel" autoComplete="tel" enterKeyHint="next" maxLength={24}
                  value={c.telephone} onValue={(telephone) => onChange({ telephone })} error={errors.telephone} hint={abroad} onBlur={() => setPhoneLeft(true)}
                />
                <Cell
                  name="email" label={t("E-mail", "Email")} type="email" inputMode="email" autoComplete="email" enterKeyHint={travels ? "next" : "send"} maxLength={160} spellCheck={false}
                  value={c.email} onValue={(email) => onChange({ email })} error={errors.email}
                />
              </>
            )}
            {travels && (
              <Cell
                {...number} name="vol" label={back ? t("Vol ou train aller", "Outward flight or train") : t("Vol ou train", "Flight or train")} enterKeyHint={back ? "next" : "send"}
                value={d.vol} onValue={(vol) => onDraft({ vol })} error={errors.vol}
              />
            )}
            {back && (
              <Cell
                {...number} name="volRetour" label={t("Vol ou train retour", "Return flight or train")} enterKeyHint="send"
                value={d.volRetour} onValue={(volRetour) => onDraft({ volRetour })} error={errors.volRetour}
              />
            )}
          </div>
        )}
      </div>
      <CardErrors errors={errors} names={["nom", "telephone", "email", "vol", "volRetour"]} />
      {abroad && <p id={hintId("telephone")} className="mt-2 text-balance text-center leading-snug text-brume">{t("Numéro étranger\u00A0? Ajoutez l’indicatif, par exemple +33.", "Not a Swiss number? Add the country code, for example +44.")}</p>}

      <details
        className="group contact-rest mt-2" open={more || !!errors.message || !!errors.bagages}
        onToggle={(e) => {
          setMore(e.currentTarget.open);
          const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          if (e.currentTarget.open && !more) extra.current?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
        }}
      >
        <summary className="mx-auto flex min-h-11 w-fit cursor-pointer list-none items-center gap-2 rounded-control text-brume transition-colors duration-150 hover:text-neige [&::-webkit-details-marker]:hidden">
          <span className="nav-label">{t("Ajouter des bagages ou un message", "Add luggage or a message")}</span>
          <ChevronDown aria-hidden size={18} strokeWidth={1.5} className="shrink-0 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <div ref={extra} className="pb-1 pt-2">
          <div className="contact-sheet">
            <div className="contact-cells">
              <Cell
                name="bagages" label={t("Bagages", "Luggage")} optional type="text" maxLength={120} autoComplete="off" placeholder={t("Par exemple 3\u00A0valises", "For example 3\u00A0suitcases")}
                value={d.bagages} onValue={(bagages) => onDraft({ bagages })} error={errors.bagages}
              />
              <Cell
                name="message" label="Message" optional long maxLength={1000} placeholder={t("Par exemple une étape en route", "For example a stop on the way")}
                value={c.message} onValue={(message) => onChange({ message })} error={errors.message}
              />
            </div>
          </div>
          <CardErrors errors={errors} names={["bagages", "message"]} />
        </div>
      </details>

      {/* Champ piège, invisible pour les personnes */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
        <label htmlFor={fieldId("ba_controle")}>{t("Ne pas remplir", "Do not fill in")}</label>
        <input
          id={fieldId("ba_controle")} name="ba_controle" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore
          value={c.ba_controle} onChange={(e) => onChange({ ba_controle: e.target.value })}
        />
      </div>
      <p className="contact-rest small mt-1 text-center text-brume">
        {linked ? (
          t("Nous vous répondons avec le prix et la confirmation. ", "We reply with the price and the confirmation. ")
        ) : (
          <>
            {t("Le message s’ouvre déjà rédigé. Pas de WhatsApp\u00A0?", "The message opens ready to send. No WhatsApp?")}{" "}
            <a
              href={mailRequestHref(d, c, lang)} className="text-neige underline underline-offset-4 max-sm:inline-block max-sm:py-1"
              // Sans nom, la demande ne dirait pas de qui elle vient.
              onClick={(e) => { if (!c.nom.trim()) { e.preventDefault(); document.getElementById(fieldId("nom"))?.focus(); } }}
            >
              {t("Envoyez-le par e-mail", "Send it by email")}
            </a>.<br />
          </>
        )}
        <Link href="/privacy" target="_blank" className="text-neige underline underline-offset-4 max-sm:inline-block max-sm:py-1">{t("Protection des données", "Privacy policy")}</Link>
      </p>
    </div>
  );
}
