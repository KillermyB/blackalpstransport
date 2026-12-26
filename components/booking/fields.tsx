"use client";

import { Minus, Plus } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { site, telHref } from "@/lib/site";
import type { FieldName } from "./draft";

/** 17px : iOS ne zoome pas à la saisie. */
export const inputClass =
  "block w-full min-h-13 rounded-control border border-granit/70 bg-white px-4 text-[1.0625rem] text-encre placeholder:text-granit transition-colors duration-150 hover:border-encre focus-visible:border-encre focus-visible:outline-offset-1 aria-invalid:border-erreur aria-invalid:bg-white";

export const fieldId = (name: FieldName) => `b-${name}`;
export const errorId = (name: FieldName) => `b-${name}-erreur`;
export const hintId = (name: FieldName) => `b-${name}-aide`;

export const describedBy = (name: FieldName, error?: string, hint?: ReactNode) =>
  [error && errorId(name), hint && hintId(name)].filter(Boolean).join(" ") || undefined;

export function FieldError({ name, children }: { name: FieldName; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={errorId(name)} className="mt-2 text-[1rem] font-medium leading-snug text-erreur-clair">
      {children}
    </p>
  );
}

export function Hint({ name, children }: { name: FieldName; children?: ReactNode }) {
  if (!children) return null;
  return <p id={hintId(name)} className="small mt-1.5 text-brume">{children}</p>;
}

export const Optional = () => <span className="font-normal text-brume"> (facultatif)</span>;

export function Label({ htmlFor, children, optional }: { htmlFor: string; children: ReactNode; optional?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-[1.0625rem] font-medium leading-snug">
      {children}
      {optional && <Optional />}
    </label>
  );
}

type TextFieldProps = {
  name: FieldName;
  label: string;
  value: string;
  onValue: (v: string) => void;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
} & Omit<ComponentProps<"input">, "name" | "value" | "onChange" | "id">;

export function TextField({ name, label, value, onValue, error, hint, optional, ...rest }: TextFieldProps) {
  return (
    <div>
      <Label htmlFor={fieldId(name)} optional={optional}>{label}</Label>
      <input
        id={fieldId(name)}
        name={name}
        value={value}
        onChange={(e) => onValue(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(name, error, hint)}
        aria-required={optional ? undefined : true}
        className={inputClass}
        {...rest}
      />
      <Hint name={name}>{hint}</Hint>
      <FieldError name={name}>{error}</FieldError>
    </div>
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
  hint?: ReactNode;
  error?: string;
  /** Le message est affiché ailleurs, sur toute la largeur */
  errorBelow?: boolean;
};

export function Stepper({ name, label, value, min, max, onValue, less, more, unit, hint, error, errorBelow }: StepperProps) {
  const button =
    "inline-flex size-13 shrink-0 items-center justify-center transition-colors duration-150 hover:bg-neige/10 focus-visible:-outline-offset-2 aria-disabled:cursor-default aria-disabled:text-neige/30 aria-disabled:hover:bg-transparent";
  return (
    <div role="group" aria-labelledby={`${fieldId(name)}-label`} aria-describedby={describedBy(name, error, hint)}>
      <p id={`${fieldId(name)}-label`} className="mb-1.5 whitespace-nowrap text-center text-[1.0625rem] font-medium leading-snug max-[23rem]:text-[1rem] max-[23rem]:tracking-tight">{label}</p>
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
      <Hint name={name}>{hint}</Hint>
      {!errorBelow && <FieldError name={name}>{error}</FieldError>}
    </div>
  );
}

export function PhoneLink({ className = "" }: { className?: string }) {
  return (
    <a href={telHref} className={`nums -my-3 inline-block whitespace-nowrap py-3 font-medium underline underline-offset-4 ${className}`}>
      {site.phone}
    </a>
  );
}
