"use client";

import { Check, Copy, Mail, MessageCircle, Phone, Printer, Share } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  accesses, chairs, companions, hasAnswers, noAnswers, noteLines, notesHref, notesMailHref, notesMessage, readAnswers, seats, type Answers,
} from "@/components/access/notes";
import { ButtonLink } from "@/components/ui/button";
import { site, telHref } from "@/lib/site";

/** Au doigt, la feuille de partage du téléphone contient déjà « Copier ». */
const canShare = () => "share" in navigator && matchMedia("(pointer: coarse)").matches;

/**
 * Les questions du chauffeur, et les notes qui s'écrivent à mesure : à envoyer ou à lire au téléphone.
 * Les champs ne sont pas contrôlés : ce qui est coché avant le chargement du script compte aussi.
 * Sans JavaScript, le lien WhatsApp ouvre les mêmes questions à compléter.
 */
export function DriverNotes() {
  const [answers, setAnswers] = useState<Answers>(noAnswers);
  const [notice, setNotice] = useState<"" | "copied" | "failed" | "cleared">("");
  const form = useRef<HTMLFormElement>(null);
  const sheet = useRef<HTMLHeadingElement>(null);

  const shares = useSyncExternalStore(() => () => {}, canShare, () => false);

  const sync = useEffectEvent(() => {
    if (form.current) setAnswers(readAnswers(new FormData(form.current)));
  });
  useEffect(() => {
    const frame = requestAnimationFrame(() => sync());
    return () => cancelAnimationFrame(frame);
  }, []);

  // Les événements du navigateur, pas `onChange` : après « Tout effacer », React croirait la même
  // réponse encore cochée et la fiche resterait vide.
  useEffect(() => {
    const el = form.current!;
    const read = () => sync();
    el.addEventListener("input", read);
    el.addEventListener("change", read);
    return () => {
      el.removeEventListener("input", read);
      el.removeEventListener("change", read);
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(notesMessage(answers));
      setNotice("copied");
    } catch {
      setNotice("failed");
    }
  }

  async function share() {
    try {
      await navigator.share({ text: notesMessage(answers) });
    } catch (error) {
      // Refermer la feuille de partage n'est pas une erreur.
      if (!(error instanceof DOMException && error.name === "AbortError")) await copy();
    }
  }

  const onFoot = answers.fauteuil === "sans";
  const filled = hasAnswers(answers);

  return (
    <section id="notes" aria-labelledby="notes-titre" className="bg-givre lg:scroll-mt-20">
      <div className="wrap section-y">
        <div className="grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:items-end">
          <h2 id="notes-titre" className="display-xl max-w-[13ch] lg:col-span-7">Ce qu’il faut dire au chauffeur</h2>
          <p className="max-w-[38ch] text-encre/85 lg:col-span-5">
            Pour vous ou pour un proche. Répondez à ce que vous savez, le message s’écrit tout seul. Nous parlerons du reste ensemble.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 items-start gap-x-16 gap-y-14 lg:mt-20 lg:grid-cols-[7fr_5fr]">
          <form
            ref={form}
            autoComplete="off"
            onSubmit={(e) => e.preventDefault()}
            onReset={() => { setAnswers(noAnswers); setNotice("cleared"); sheet.current?.focus(); }}
            id="notes-questions"
            className="grid grid-cols-1 gap-12 lg:gap-14"
          >
            <Group legend="Quel fauteuil&nbsp;?">
              <Choices name="fauteuil" options={chairs} />
            </Group>
            <Group legend="Quelle largeur&nbsp;?" hidden={onFoot} hint={<span id="largeur-aide">Au plus large, d’une roue à l’autre. Passez si vous ne savez pas.</span>}>
              <div className="flex items-center gap-4">
                <input name="largeur" type="text" inputMode="decimal" maxLength={20} aria-label="Largeur du fauteuil en centimètres" aria-describedby="largeur-aide" className="answer-line nums max-w-36" />
                <span aria-hidden>cm</span>
              </div>
            </Group>
            <Group legend="Et son poids&nbsp;?" hidden={answers.fauteuil !== "electrique"} hint={<span id="poids-aide">Celui du fauteuil seul, batteries comprises. Passez si vous ne savez pas.</span>}>
              <div className="flex items-center gap-4">
                <input name="poids" type="text" inputMode="decimal" maxLength={20} aria-label="Poids du fauteuil en kilos" aria-describedby="poids-aide" className="answer-line nums max-w-36" />
                <span aria-hidden>kg</span>
              </div>
            </Group>
            <Group legend="Pendant le trajet&nbsp;?" hidden={onFoot}>
              <Choices name="place" options={seats} />
            </Group>
            <Group legend="Quelqu’un voyage avec vous&nbsp;?">
              <Choices name="accompagnant" options={companions} />
            </Group>
            <Group legend="Comment est l’accès à l’adresse&nbsp;?" hint="Plusieurs réponses possibles.">
              <Choices name="acces" options={accesses} multiple />
              <label className="mt-6 block">
                <span className="mb-2 block">Étage, entrée à utiliser</span>
                <input name="adresse" type="text" maxLength={160} className="answer-line" />
              </label>
            </Group>
            <Group legend="Quel trajet&nbsp;?" hint={<span id="trajet-aide">D’où, vers où, quel jour et à quelle heure. Ajoutez l’heure du retour si vous la connaissez.</span>}>
              <textarea name="trajet" rows={3} maxLength={400} aria-label="Le trajet" aria-describedby="trajet-aide" className="answer-line resize-y" />
            </Group>
          </form>

          <div className="notes-sheet rounded-card bg-neige p-5 xs:p-6 sm:p-8">
            <p className="notes-letterhead">Transport adapté, {site.name}<br />{site.phone}, {site.email}</p>
            <h3 ref={sheet} tabIndex={-1} className="display-md outline-none">Vos notes</h3>
            <dl className="mt-4">
              {noteLines(answers).map(({ label, value }) => (
                <div key={label} className="grid min-h-14 grid-cols-[8rem_1fr] items-baseline gap-x-3 border-b border-encre/25 py-3 max-[22rem]:grid-cols-1">
                  <dt className="text-[1.0625rem] text-granit">{label}</dt>
                  <dd className="min-w-0 font-medium leading-snug text-pretty break-words">{value || <span className="sr-only">pas encore répondu</span>}</dd>
                </div>
              ))}
            </dl>
            <div className="notes-tools mt-6 grid grid-cols-1 gap-3">
              <ButtonLink href={notesHref(filled ? answers : undefined)} variant="black" className="min-h-16 text-[1.125rem]! max-[22rem]:px-2 max-[22rem]:text-[1rem]!">
                <MessageCircle aria-hidden size={20} strokeWidth={1.5} className="shrink-0" /> Envoyer par WhatsApp
              </ButtonLink>
              <ButtonLink href={telHref} variant="outline" className="nums min-h-16 text-[1.125rem]! max-[22rem]:px-2 max-[22rem]:text-[1rem]!">
                <Phone aria-hidden size={20} strokeWidth={1.5} className="shrink-0" /> <span className="sr-only">Appeler le </span>{site.phone}
              </ButtonLink>
            </div>
            <div className="notes-tools mt-3 flex flex-wrap gap-x-6">
              <a href={notesMailHref(filled ? answers : undefined)} className={plain}><Mail {...icon} /> Envoyer par e-mail</a>
              {filled && (shares
                ? <button type="button" onClick={share} className={plain}><Share {...icon} /> Partager</button>
                : <button type="button" onClick={copy} className={plain}>{notice === "copied" ? <><Check {...icon} /> Copié</> : <><Copy {...icon} /> Copier</>}</button>)}
              <button type="button" onClick={() => window.print()} className={`${plain} [html:not(.js)_&]:hidden`}><Printer {...icon} /> Imprimer</button>
              {filled && <button type="reset" form="notes-questions" className={plain}>Tout effacer</button>}
            </div>
            <p role="status" className={notice === "failed" ? "text-[1.0625rem]" : "sr-only"}>
              {{ "": "", copied: "Notes copiées.", cleared: "Réponses effacées.", failed: "La copie n’a pas marché. Sélectionnez le texte des notes à la main." }[notice]}
            </p>
            <p className="notes-tools mt-3 text-[1.0625rem] leading-normal text-granit">
              Au téléphone, lisez simplement vos notes. Cette page n’enregistre pas vos réponses.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

const icon = { "aria-hidden": true, size: 18, strokeWidth: 1.5, className: "shrink-0" } as const;
const plain = "inline-flex min-h-12 items-center gap-2 text-[1.0625rem] font-medium underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 hover:decoration-current";

function Group({ legend, hint, hidden, children }: { legend: ReactNode; hint?: ReactNode; hidden?: boolean; children: ReactNode }) {
  return (
    <fieldset hidden={hidden} disabled={hidden} className="min-w-0">
      <legend className="display-md text-balance">{legend}</legend>
      {hint && <p className="mt-2 max-w-[44ch] text-encre/80">{hint}</p>}
      <div className="mt-5">{children}</div>
    </fieldset>
  );
}

function Choices({ name, options, multiple }: { name: string; options: Record<string, string>; multiple?: boolean }) {
  return (
    <div className={`grid gap-3 ${Object.keys(options).length === 3 ? "sm:grid-cols-3 lg:max-xl:grid-cols-2" : "sm:grid-cols-2"}`}>
      {Object.entries(options).map(([value, label]) => (
        <label key={value} className="answer">
          <input type={multiple ? "checkbox" : "radio"} name={name} value={value} />
          {label}
        </label>
      ))}
    </div>
  );
}
