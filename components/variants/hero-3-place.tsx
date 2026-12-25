"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { normalize, placeSuggestions, suggest } from "@/components/booking/places";
import { formatDuration } from "@/components/routes/geometry";
import { destinations } from "@/lib/routes";

type Props = {
  name: "depart" | "arrivee";
  label: string;
  value: string;
  /** À chaque frappe */
  onValue: (v: string) => void;
  /** Quand le lieu est choisi ou le champ quitté */
  onSettle: (v: string) => void;
  /** L'autre lieu du trajet, à ne pas proposer deux fois */
  other: string;
};

const minutes = new Map(destinations.map((d) => [d.name, d.minutes]));

/** Un lieu de la phrase : saisie libre avec suggestions (modèle ARIA « combobox » à liste). */
export function Place({ name, label, value, onValue, onSettle, other }: Props) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [active, setActive] = useState(-1);

  const all = name === "arrivee"
    ? destinations.map((d) => d.name).filter((n) => normalize(n) !== normalize(other))
    : suggest("", other);
  const options = !open ? [] : typed && value.trim() ? suggest(value, other) : all;
  const shown = options.length > 0;

  const close = () => { setOpen(false); setActive(-1); };
  const settle = (v: string) => {
    const known = placeSuggestions.find((p) => normalize(p) === normalize(v));
    onSettle(known ?? v.trim());
    setTyped(false);
    close();
  };
  const move = (to: number) => {
    setActive(to);
    listRef.current?.children[to]?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!shown) return setOpen(true);
      const step = e.key === "ArrowDown" ? 1 : -1;
      move(active === -1 && step === -1 ? options.length - 1 : (active + step + options.length) % options.length);
    } else if (e.key === "Enter" && shown && active >= 0) {
      e.preventDefault();
      settle(options[active]);
    } else if (e.key === "Escape" && shown) {
      e.preventDefault();
      close();
    }
  };

  return (
    <span className="h3-place">
      <label htmlFor={id} className="sr-only">{label}</label>
      <span className="h3-field">
        <span aria-hidden="true" className="h3-ghost">{value || "où"}</span>
        <input
          id={id}
          name={name}
          type="text"
          size={1}
          role="combobox"
          aria-expanded={shown}
          aria-controls={shown ? `${id}-liste` : undefined}
          aria-autocomplete="list"
          aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="words"
          enterKeyHint="done"
          spellCheck={false}
          maxLength={160}
          placeholder="où"
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          onClick={() => setOpen(true)}
          onChange={(e) => { onValue(e.target.value); setTyped(true); setOpen(true); setActive(-1); }}
          onKeyDown={onKeyDown}
          onBlur={() => settle(value)}
        />
      </span>
      {shown && (
        <span className="h3-popover">
          <ul ref={listRef} id={`${id}-liste`} role="listbox" aria-label={label}>
            {options.map((o, i) => (
              <li
                key={o}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => settle(o)}
              >
                {o}
                {name === "arrivee" && minutes.has(o) && <span className="nums small text-granit">{formatDuration(minutes.get(o)!)}</span>}
              </li>
            ))}
          </ul>
          <span className="small h3-hint">Ou écrivez une adresse.</span>
        </span>
      )}
    </span>
  );
}
