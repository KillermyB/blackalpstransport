"use client";

import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import Form from "next/form";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { boardHref, boardLines, cleanName, departWithBoard, NAME_MAX, pickupPlaces } from "./name-board";

/** Corps le plus grand et corps de lecture, en centièmes de la largeur utile du panneau. */
const LARGEST = 19;
const READABLE = 12.5;
const widths = [125, 115, 105, 95, 85, 75, 62];

/**
 * Le nom remplit le panneau. Il garde les lettres larges du logo tant qu'il reste grand,
 * puis la police se resserre, et ne rapetisse qu'en dernier.
 */
function fit(name: HTMLElement) {
  const room = name.clientWidth;
  if (!room) return;
  const widest = (size: number, width: number) => {
    name.style.fontSize = `${size}cqw`;
    name.style.fontStretch = `${width}%`;
    return Math.max(...Array.from(name.children, (line) => (line as HTMLElement).offsetWidth));
  };
  const cap = name.children.length > 1 ? 15 : LARGEST;
  const size = Math.min(cap, (cap * room) / widest(cap, 125));
  if (size >= READABLE) return void widest(size * 0.995, 125);
  for (const width of widths) if (widest(READABLE, width) <= room) return;
  widest(READABLE * 0.995 * (room / widest(READABLE, 62)), 62);
}

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Un panneau d'accueil à écrire soi-même. Le nom part avec la demande. */
export function NameBoard() {
  const [name, setName] = useState("");
  const [place, setPlace] = useState<string>(pickupPlaces[0]);
  const written = useRef<HTMLParagraphElement>(null);
  const shown = cleanName(name) || "Votre invité";

  useBeforePaint(() => {
    if (written.current) fit(written.current);
  }, [shown]);
  useEffect(() => {
    // Les largeurs ne sont justes qu'une fois la police chargée.
    void document.fonts?.ready.then(() => written.current && fit(written.current));
  }, []);

  return (
    <Form action="/reservation" autoComplete="off" aria-labelledby="panneau" className="sign-form">
      <div role="img" aria-label={`Aperçu du panneau\u00A0: ${shown}`} className="sign">
        <Logo className="sign-logo" />
        <div className="sign-room">
          <p ref={written} className="sign-name" data-blank={!cleanName(name) || undefined}>
            {boardLines(shown).map((line, i) => <span key={i}>{line}</span>)}
          </p>
        </div>
      </div>

      <div className="sign-fields">
        <div className="sign-field sign-field-name">
          <label htmlFor="panneau-nom">Nom sur le panneau</label>
          <input
            id="panneau-nom" type="text" value={name} maxLength={NAME_MAX} autoComplete="off" autoCapitalize="words" spellCheck={false}
            enterKeyHint="done" onChange={(e) => setName(e.target.value)}
            // Entrée ferme le clavier : le panneau se regarde avant d'être envoyé.
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
              e.preventDefault();
              e.currentTarget.blur();
            }}
          />
        </div>
        <div className="sign-field">
          <label htmlFor="panneau-lieu">Arrivée</label>
          <select id="panneau-lieu" name="depart" value={departWithBoard(place, name)} onChange={(e) => setPlace(pickupPlaces[e.target.selectedIndex])}>
            {pickupPlaces.map((p) => <option key={p} value={departWithBoard(p, name)}>{p}</option>)}
          </select>
          <ChevronDown aria-hidden size={20} strokeWidth={1.5} />
        </div>
        <input type="hidden" name="vehicule" value="classe-s" />
        <div className="sign-actions">
          <ButtonLink href={boardHref(place, name)} variant="black">
            Demander sur WhatsApp <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
          </ButtonLink>
          <button type="submit" className={buttonClass("outline")}>
            Réserver ce trajet <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </Form>
  );
}
