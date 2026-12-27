"use client";

import { Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { useLang } from "@/components/site/lang";
import { say } from "@/lib/messages";
import { phoneIn, telHref } from "@/lib/site";
import type { FieldName } from "./draft";

/** 17px : iOS ne zoome pas à la saisie. */
export const inputClass =
  "block w-full min-h-13 rounded-control border border-granit/70 bg-white px-4 text-[1.0625rem] text-encre placeholder:text-granit transition-colors duration-150 hover:border-encre focus-visible:border-encre focus-visible:outline-offset-1 aria-invalid:border-erreur aria-invalid:bg-white";

export const fieldId = (name: FieldName) => `b-${name}`;
export const errorId = (name: FieldName) => `b-${name}-erreur`;
export const hintId = (name: FieldName) => `b-${name}-aide`;

export const describedBy = (name: FieldName, error?: string) => (error ? errorId(name) : undefined);

type FieldErrorProps = { name: FieldName; /** Le message vient de nous, pas d'une saisie : il est lu sans attendre */ alert?: boolean; children?: ReactNode };

export function FieldError({ name, alert, children }: FieldErrorProps) {
  const { lang } = useLang();
  if (!children) return null;
  return (
    <p id={errorId(name)} role={alert ? "alert" : undefined} className="mt-2 text-[1rem] font-medium leading-snug text-erreur-clair">
      {typeof children === "string" ? say(lang, children) : children}
    </p>
  );
}

type StepperProps = {
  name: FieldName;
  label: string;
  value: number;
  min: number;
  max: number;
  onValue: (v: number) => void;
  less: string;
  more: string;
  unit?: string;
  error?: string;
  /** Le message est affiché ailleurs, sur toute la largeur */
  errorBelow?: boolean;
  /** Libellé à gauche : la réponse se lit comme une phrase, sur une seule ligne */
  inline?: boolean;
};

export function Stepper({ name, label, value, min, max, onValue, less, more, unit, error, errorBelow, inline }: StepperProps) {
  const button =
    "inline-flex size-13 shrink-0 items-center justify-center transition-colors duration-150 hover:bg-neige/10 focus-visible:outline-neige focus-visible:-outline-offset-2 aria-disabled:cursor-default aria-disabled:text-neige/30 aria-disabled:hover:bg-transparent";
  return (
    <div role="group" aria-labelledby={`${fieldId(name)}-label`} aria-describedby={describedBy(name, error)} className={inline ? "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4" : ""}>
      <p
        id={`${fieldId(name)}-label`}
        className={`whitespace-nowrap text-center text-[1.0625rem] leading-snug max-[23rem]:text-[1rem] max-[23rem]:tracking-tight ${inline ? "" : "mb-1.5 font-medium"}`}
      >
        {label}
      </p>
      <div className={`flex items-center justify-between rounded-control border ${error ? "border-erreur-clair" : "border-neige/30"}`}>
        <button type="button" aria-label={less} aria-disabled={value <= min} onClick={() => value > min && onValue(value - 1)} className={`${button} rounded-l-[7px]`}>
          <Minus aria-hidden size={20} strokeWidth={1.5} />
        </button>
        <output aria-live="polite" className="nums text-[1.125rem] font-medium">
          {value}{unit && <span className="font-normal"> {unit}</span>}
        </output>
        <button id={fieldId(name)} type="button" aria-label={more} aria-disabled={value >= max} onClick={() => value < max && onValue(value + 1)} className={`${button} rounded-r-[7px]`}>
          <Plus aria-hidden size={20} strokeWidth={1.5} />
        </button>
      </div>
      {!errorBelow && <FieldError name={name}>{error}</FieldError>}
    </div>
  );
}

export function PhoneLink({ className = "" }: { className?: string }) {
  const { lang } = useLang();
  return (
    <a href={telHref} className={`nums -my-3 inline-block whitespace-nowrap py-3 font-medium underline underline-offset-4 ${className}`}>
      {phoneIn(lang)}
    </a>
  );
}
