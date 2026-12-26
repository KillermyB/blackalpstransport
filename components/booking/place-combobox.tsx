"use client";

import { MapPin } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { suggest } from "./places";

type Props = {
  id: string;
  name: "depart" | "arrivee";
  label: string;
  value: string;
  onValue: (v: string) => void;
  /** Une suggestion vient d’être choisie */
  onPick?: (v: string) => void;
  /** L'autre lieu du trajet, à ne pas proposer deux fois */
  other: string;
  placeholder?: string;
  optional?: boolean;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
};

/** Lieu en saisie libre avec suggestions (modèle ARIA « combobox » à liste), dans une barre blanche. */
export function PlaceCombobox({ id, name, label, value, onValue, onPick, other, placeholder, optional, invalid, describedBy, className = "" }: Props) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = open ? suggest(value, other) : [];
  const shown = options.length > 0 && !(options.length === 1 && options[0] === value);

  // Petit écran ou clavier ouvert : la page avance juste assez pour montrer la liste, puis la liste suit les flèches.
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (shown) list.current?.scrollIntoView({ block: "nearest" });
  }, [shown]);
  useEffect(() => {
    if (active >= 0) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const close = () => { setOpen(false); setActive(-1); };
  const choose = (v: string) => { onValue(v); close(); onPick?.(v); };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!shown) { setOpen(true); setActive(-1); return; }
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a === -1 && step === -1 ? options.length - 1 : (a + step + options.length) % options.length));
    } else if (e.key === "Enter" && shown && active >= 0) {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Escape" && shown) {
      e.preventDefault();
      close();
    }
  };

  return (
    <div className={`relative min-w-0 rounded-[6px] text-encre focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-encre ${invalid ? "outline-2 -outline-offset-2 outline-erreur" : ""} ${className}`}>
      <label htmlFor={id} className="block cursor-text px-5 pb-3 pt-3">
        <span className="block text-[0.9375rem] font-medium leading-snug text-granit">
          {label}{optional && <span className="font-normal"> (facultatif)</span>}
        </span>
        <input
          id={id}
          name={name}
          type="text"
          role="combobox"
          aria-expanded={shown}
          aria-controls={shown ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
          aria-invalid={invalid || undefined}
          aria-required={optional ? undefined : true}
          aria-describedby={describedBy}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={160}
          placeholder={placeholder}
          value={value}
          onChange={(e) => { onValue(e.target.value); setOpen(true); setActive(-1); }}
          onClick={() => !value && setOpen(true)}
          onKeyDown={onKeyDown}
          onBlur={close}
          className="mt-0.5 h-7 w-full bg-transparent text-[1.0625rem] outline-none placeholder:text-granit"
        />
      </label>
      {shown && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-label={`Suggestions, ${label.toLowerCase()}`}
          className="absolute left-0 top-[calc(100%+0.625rem)] z-30 max-h-[min(19.5rem,46svh)] w-full min-w-64 overflow-y-auto overscroll-contain rounded-control border border-granit/50 bg-white py-1"
        >
          {options.map((o, i) => (
            <li
              key={o}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 px-4 ${i === active ? "bg-givre" : "hover:bg-neige"}`}
            >
              <MapPin aria-hidden size={18} strokeWidth={1.5} className="shrink-0 text-granit" />
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
