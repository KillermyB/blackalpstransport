"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { accesses, chairs, clean, companions, noAnswers, notesHref, readAnswers, widthDoubt, type Answers } from "@/components/access/notes";
import { ButtonLink } from "@/components/ui/button";
import { site, telHref } from "@/lib/site";

/**
 * Les questions du chauffeur ; les réponses s'écrivent dans le message WhatsApp.
 * Les champs ne sont pas contrôlés : ce qui est coché avant le chargement du script compte aussi.
 * Sans JavaScript, le lien WhatsApp ouvre les mêmes questions à compléter.
 */
export function DriverNotes() {
  const [answers, setAnswers] = useState<Answers>(noAnswers);
  /** La largeur telle qu'on l'a laissée en quittant le champ : on ne doute pas d'un chiffre en cours de frappe. */
  const [leftAt, setLeftAt] = useState("");
  const form = useRef<HTMLFormElement>(null);

  const read = () => {
    if (form.current) setAnswers(readAnswers(new FormData(form.current)));
  };
  useEffect(() => {
    const frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, []);

  const onFoot = answers.fauteuil === "sans";
  const doubt = answers.largeur === leftAt ? widthDoubt(leftAt) : "";

  return (
    <section id="notes" aria-labelledby="notes-titre" data-own-actions className="bg-givre">
      <div className="wrap py-[clamp(4rem,6vw,7rem)]">
        <form
          ref={form}
          autoComplete="off"
          onSubmit={(e) => e.preventDefault()}
          onChange={read}
          className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-2 xl:gap-x-20"
        >
          <div className="grid content-start gap-10 lg:gap-9">
            <h2 id="notes-titre" className="display-xl max-w-[13ch]">Ce que le chauffeur doit savoir</h2>
            <Group legend="Quel fauteuil&nbsp;?">
              <Choices name="fauteuil" options={chairs} className="sm:grid-cols-[auto_auto_auto]" />
            </Group>
            <div className="flex gap-x-10 max-sm:items-end max-sm:gap-x-3 max-sm:[&>*]:flex-1" hidden={onFoot}>
              <Group legend="Quelle largeur&nbsp;?" hidden={onFoot}>
                <Measure name="largeur" unit="cm" label="Largeur du fauteuil en centimètres, d’une roue à l’autre" doubt={doubt} onLeave={setLeftAt} />
              </Group>
              <Group legend="Et son poids&nbsp;?" hidden={answers.fauteuil !== "electrique"}>
                <Measure name="poids" unit="kg" label="Poids du fauteuil en kilos, batteries comprises" />
              </Group>
            </div>
          </div>
          <div className="grid content-start gap-10 lg:gap-9">
            <Group legend="Quelqu’un voyage avec vous&nbsp;?">
              <Choices name="accompagnant" options={companions} />
            </Group>
            <Group legend="Comment est l’accès à l’adresse&nbsp;?">
              <Choices name="acces" options={accesses} multiple />
            </Group>
            <div className="grid gap-3 sm:grid-cols-2 lg:max-[72rem]:grid-cols-1">
              <ButtonLink href={notesHref(answers)} variant="black" className="min-h-16 text-[1.125rem]!">
                <MessageCircle aria-hidden size={20} strokeWidth={1.5} className="shrink-0" /> Envoyer par WhatsApp
              </ButtonLink>
              <ButtonLink href={telHref} variant="outline" className="nums min-h-16 text-[1.125rem]!">
                <Phone aria-hidden size={20} strokeWidth={1.5} className="shrink-0" /> <span className="sr-only">Appeler le </span>{site.phone}
              </ButtonLink>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}

type MeasureProps = { name: string; unit: string; label: string; doubt?: string; onLeave?: (value: string) => void };

/** Le doute s'écrit dans l'intervalle sous le champ : rien ne bouge sous le doigt qui touche la case suivante. */
function Measure({ name, unit, label, doubt, onLeave }: MeasureProps) {
  return (
    <div className="relative">
      <div className="flex items-center gap-4 max-sm:gap-3">
        <input
          name={name}
          type="text"
          inputMode="decimal"
          enterKeyHint="done"
          maxLength={20}
          aria-label={label}
          aria-describedby={onLeave && `${name}-doute`}
          onBlur={onLeave && ((e) => onLeave(clean(e.target.value)))}
          className="answer-line nums max-w-36 max-sm:max-w-28"
        />
        <span aria-hidden>{unit}</span>
      </div>
      {onLeave && <p id={`${name}-doute`} role="status" className="absolute top-full mt-1.5 text-[1rem] leading-tight whitespace-nowrap">{doubt}</p>}
    </div>
  );
}

function Group({ legend, hidden, children }: { legend: string; hidden?: boolean; children: ReactNode }) {
  return (
    <fieldset hidden={hidden} disabled={hidden} className="min-w-0">
      <legend className="display-md text-balance">{legend}</legend>
      <div className="mt-4">{children}</div>
    </fieldset>
  );
}

type ChoicesProps = { name: string; options: Record<string, string>; multiple?: boolean; className?: string };

function Choices({ name, options, multiple, className = "sm:grid-cols-2" }: ChoicesProps) {
  return (
    <div className={`answers grid grid-cols-2 gap-3 ${className}`}>
      {Object.entries(options).map(([value, label]) => (
        <label key={value} className="answer">
          <input type={multiple ? "checkbox" : "radio"} name={name} value={value} />
          {label}
        </label>
      ))}
    </div>
  );
}
