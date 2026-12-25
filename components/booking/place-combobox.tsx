"use client";

import { MapPin } from "lucide-react";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { describedBy, FieldError, fieldId, Hint, inputClass, Label } from "./fields";
import { suggest } from "./places";

type Props = {
  name: "depart" | "arrivee";
  label: string;
  value: string;
  onValue: (v: string) => void;
  /** L'autre lieu du trajet, à ne pas proposer deux fois */
  other: string;
  placeholder?: string;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
};

/** Champ libre avec suggestions (modèle ARIA « combobox » à liste). */
export function PlaceCombobox({ name, label, value, onValue, other, placeholder, optional, hint, error }: Props) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = open ? suggest(value, other) : [];
  const shown = options.length > 0 && !(options.length === 1 && options[0] === value);

  const close = () => { setOpen(false); setActive(-1); };
  const choose = (v: string) => { onValue(v); close(); };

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
    <div className="relative">
      <Label htmlFor={fieldId(name)} optional={optional}>{label}</Label>
      <div className="relative">
        <input
          id={fieldId(name)}
          name={name}
          type="text"
          role="combobox"
          aria-expanded={shown}
          aria-controls={shown ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(name, error, hint)}
          aria-required={optional ? undefined : true}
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
          className={inputClass}
        />
        {shown && (
          <ul id={listId} role="listbox" aria-label={`Suggestions, ${label.toLowerCase()}`} className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-control border border-granit/70 bg-white py-1">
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
      <Hint name={name}>{hint}</Hint>
      <FieldError name={name}>{error}</FieldError>
    </div>
  );
}
