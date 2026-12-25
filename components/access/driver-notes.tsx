"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { accesses, chairs, companions, noAnswers, notesHref, readAnswers, type Answers } from "@/components/access/notes";
import { ButtonLink } from "@/components/ui/button";
import { site, telHref } from "@/lib/site";

/**
 * Les questions du chauffeur ; les réponses s'écrivent dans le message WhatsApp.
 * Les champs ne sont pas contrôlés : ce qui est coché avant le chargement du script compte aussi.
 * Sans JavaScript, le lien WhatsApp ouvre les mêmes questions à compléter.
 */
export function DriverNotes() {
  const [answers, setAnswers] = useState<Answers>(noAnswers);
  const form = useRef<HTMLFormElement>(null);

  const read = () => {
    if (form.current) setAnswers(readAnswers(new FormData(form.current)));
  };
  useEffect(() => {
    const frame = requestAnimationFrame(read);
    return () => cancelAnimationFrame(frame);
  }, []);

  const onFoot = answers.fauteuil === "sans";

  return (
    <section id="notes" aria-labelledby="notes-titre" className="bg-givre lg:scroll-mt-20">
      <div className="wrap section-y grid grid-cols-1 items-start gap-x-16 gap-y-10 lg:grid-cols-[5fr_7fr]">
        <h2 id="notes-titre" className="display-xl max-w-[13ch]">Ce qu’il faut dire au chauffeur</h2>
        <form ref={form} autoComplete="off" onSubmit={(e) => e.preventDefault()} onChange={read} className="grid grid-cols-1 gap-10">
          <Group legend="Quel fauteuil&nbsp;?">
            <Choices name="fauteuil" options={chairs} />
          </Group>
          <Group legend="Quelle largeur&nbsp;?" hidden={onFoot}>
            <Measure name="largeur" unit="cm" label="Largeur du fauteuil en centimètres, d’une roue à l’autre" />
          </Group>
          <Group legend="Et son poids&nbsp;?" hidden={answers.fauteuil !== "electrique"}>
            <Measure name="poids" unit="kg" label="Poids du fauteuil en kilos, batteries comprises" />
          </Group>
          <Group legend="Quelqu’un voyage avec vous&nbsp;?">
            <Choices name="accompagnant" options={companions} />
          </Group>
          <Group legend="Comment est l’accès à l’adresse&nbsp;?">
            <Choices name="acces" options={accesses} multiple />
          </Group>
          <div className="grid gap-3 sm:grid-cols-2">
            <ButtonLink href={notesHref(answers)} variant="black" className="min-h-16 text-[1.125rem]!">
              <MessageCircle aria-hidden size={20} strokeWidth={1.5} className="shrink-0" /> Envoyer par WhatsApp
            </ButtonLink>
            <ButtonLink href={telHref} variant="outline" className="nums min-h-16 text-[1.125rem]!">
              <Phone aria-hidden size={20} strokeWidth={1.5} className="shrink-0" /> <span className="sr-only">Appeler le </span>{site.phone}
            </ButtonLink>
          </div>
        </form>
      </div>
    </section>
  );
}

function Measure({ name, unit, label }: { name: string; unit: string; label: string }) {
  return (
    <div className="flex items-center gap-4">
      <input name={name} type="text" inputMode="decimal" maxLength={20} aria-label={label} className="answer-line nums max-w-36" />
      <span aria-hidden>{unit}</span>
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

function Choices({ name, options, multiple }: { name: string; options: Record<string, string>; multiple?: boolean }) {
  return (
    <div className={`grid gap-3 ${Object.keys(options).length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      {Object.entries(options).map(([value, label]) => (
        <label key={value} className="answer">
          <input type={multiple ? "checkbox" : "radio"} name={name} value={value} />
          {label}
        </label>
      ))}
    </div>
  );
}
