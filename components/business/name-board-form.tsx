"use client";

import { ChevronDown, Maximize2, MessageCircle, Printer, X } from "lucide-react";
import Form from "next/form";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ClipboardEvent, type KeyboardEvent, type MouseEvent } from "react";
import { useLang } from "@/components/site/lang";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { localize } from "@/lib/i18n";
import { site } from "@/lib/site";
import { boardHref, boardText, caretInField, NAME_MAX, pastedLines, pickupLabel, pickupPlaces, readSign, type Sign as SignText } from "./name-board";
import { usePrintSheet } from "./print-sheet";
import { Sign, type Selection } from "./sign";

type Board = SignText & { place: string };

/** Le panneau écrit est gardé le temps de l'onglet : il est encore là au retour de WhatsApp ou de la réservation. */
const KEY = "black-alps-panneau";
const blank: Board = { name: "", second: "", place: pickupPlaces[0] };
let board: Board | null = null;
const listeners = new Set<() => void>();
const store = {
  subscribe(run: () => void) {
    listeners.add(run);
    return () => void listeners.delete(run);
  },
  read(): Board {
    if (board) return board;
    board = blank;
    try {
      const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Record<string, unknown> | null;
      const text = (x: unknown) => (typeof x === "string" ? x.slice(0, NAME_MAX) : "");
      if (v) board = { name: text(v.name), second: text(v.second), place: pickupPlaces.find((p) => p === v.place) ?? blank.place };
    } catch {}
    return board;
  },
  write(patch: Partial<Board>) {
    board = { ...store.read(), ...patch };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(board));
    } catch {}
    listeners.forEach((run) => run());
  },
};

/** La lettre du nom la plus proche d'un point de l'écran : sa ligne, et sa place dans la ligne. */
function letterAt(room: Element, x: number, y: number): { line: number; at: number } {
  const lines = [...room.querySelectorAll(".sign-name > span:not(.sign-second)")];
  const tops = lines.map((l) => l.getBoundingClientRect());
  const line = tops.length > 1 && y > (tops[0].bottom + tops[1].top) / 2 ? 1 : 0;
  const walk = document.createTreeWalker(lines[line], NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let best = { at: 0, far: Infinity };
  let before = 0;
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const { length } = node as Text;
    for (let i = 0; i < length; i++) {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const box = range.getBoundingClientRect();
      const rtl = lines[line].classList.contains("sign-rtl");
      for (const [edge, at] of [[box.left, before + i + (rtl ? 1 : 0)], [box.right, before + i + (rtl ? 0 : 1)]])
        if (Math.abs(edge - x) < best.far) best = { at, far: Math.abs(edge - x) };
    }
    before += length;
  }
  return { line, at: best.at };
}

/** Un panneau d'accueil à écrire soi-même, dessus ou dans le champ en dessous. Le nom part avec la demande, à côté du lieu. */
export function NameBoard() {
  const { lang, t } = useLang();
  const sign = useSyncExternalStore(store.subscribe, store.read, () => blank);
  const [origin, setOrigin] = useState<string>(site.url);
  const fields = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const awake = useRef<WakeLockSentinel | null>(null);
  const { print, sheet } = usePrintSheet("A4 landscape");
  /** Le nom s'écrit aussi sur le panneau : un champ invisible y reçoit le clavier, le panneau montre le curseur. */
  const [writing, setWriting] = useState<Selection | null>(null);
  const anchor = useRef<number | null>(null);
  const touch = useRef(false);

  /** L'écran du chauffeur ne doit pas s'éteindre pendant qu'il attend. */
  const stayAwake = useCallback(async () => {
    try {
      const lock = await navigator.wakeLock?.request("screen");
      if (!lock) return;
      if (dialog.current?.open) awake.current = lock;
      else void lock.release();
    } catch {}
  }, []);
  const show = useCallback(() => {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    // Sur le panneau lui-même : aucun bouton ne s'entoure devant l'invité.
    dialog.current.focus();
    void stayAwake();
  }, [stayAwake]);

  // Un nom écrit avant le chargement du script entre dans le panneau : sinon le rendu suivant l'effacerait.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const [name, second, place] = [...fields.current!.querySelectorAll<HTMLInputElement>("[id]")].map((f) => f.value);
      if (name || second || place !== blank.place) store.write({ name, second, place });
      setOrigin(window.location.origin);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    // Un lien reçu par WhatsApp porte le nom après le # : le panneau s'ouvre tout de suite.
    const fromLink = () => {
      const received = readSign(window.location.hash);
      if (!received) return;
      store.write(received);
      show();
    };
    const again = () => document.visibilityState === "visible" && dialog.current?.open && void stayAwake();
    fromLink();
    window.addEventListener("hashchange", fromLink);
    document.addEventListener("visibilitychange", again);
    return () => {
      window.removeEventListener("hashchange", fromLink);
      document.removeEventListener("visibilitychange", again);
      void awake.current?.release();
    };
  }, [show, stayAwake]);

  const closed = () => {
    void awake.current?.release();
    awake.current = null;
    if (readSign(window.location.hash)) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  };

  // Entrée ferme le clavier : le panneau se regarde avant d'être envoyé.
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    e.currentTarget.blur();
  };
  /** Une carte de visite collée d'un bloc : la première ligne est le nom, la suite va dessous. */
  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const lines = pastedLines(e.clipboardData.getData("text"));
    if (!lines) return;
    e.preventDefault();
    store.write(lines);
  };
  const follow = (el: HTMLInputElement) => setWriting({ start: el.selectionStart ?? 0, end: el.selectionEnd ?? 0 });
  /** Place le curseur sous le doigt ou la souris ; la souris peut aussi tirer une sélection. */
  const point = (e: MouseEvent<HTMLInputElement>, extend: boolean) => {
    const el = e.currentTarget;
    const touched = letterAt(el.parentElement!, e.clientX, e.clientY);
    const at = el.value.trim() ? caretInField(el.value, touched.line, touched.at) : 0;
    if (!extend || anchor.current === null) anchor.current = at;
    el.setSelectionRange(Math.min(anchor.current, at), Math.max(anchor.current, at));
    follow(el);
  };
  const text = boardText(sign);
  const field = { type: "text", maxLength: NAME_MAX, autoComplete: "off", spellCheck: false, enterKeyHint: "done", dir: "auto", onKeyDown } as const;

  return (
    <Form action={localize(lang, "/reservation")} autoComplete="off" aria-labelledby="panneau" className="sign-form">
      <div className="sign-card">
        <Sign sign={sign} writing={writing}>
          <input
            {...field} autoCapitalize="words" tabIndex={-1} aria-label={t("Nom, écrit directement sur le panneau", "Name, written straight onto the sign")} className="sign-write"
            value={sign.name}
            onChange={(e) => { store.write({ name: e.target.value }); follow(e.target); }}
            onPaste={onPaste}
            onFocus={(e) => follow(e.target)}
            onSelect={(e) => follow(e.currentTarget)}
            onBlur={() => setWriting(null)}
            onPointerDown={(e) => { touch.current = e.pointerType !== "mouse"; }}
            // Au doigt, le champ prend le focus lui-même : c'est ce qui ouvre le clavier du téléphone.
            onClick={(e) => touch.current && point(e, false)}
            onMouseDown={(e) => {
              if (e.button || touch.current) return;
              e.preventDefault();
              e.currentTarget.focus({ preventScroll: true });
              point(e, e.shiftKey);
            }}
            onMouseMove={(e) => e.buttons === 1 && !touch.current && anchor.current !== null && point(e, true)}
            onMouseUp={() => { anchor.current = null; }}
            onDoubleClick={(e) => { e.currentTarget.select(); follow(e.currentTarget); }}
          />
        </Sign>
        <button type="button" onClick={show} className="sign-enlarge">
          <Maximize2 aria-hidden size={18} strokeWidth={1.5} /> {t("Afficher en grand", "Show full screen")}
        </button>
      </div>

      <div ref={fields} className="sign-fields">
        <div className="sign-field">
          <label htmlFor="panneau-nom">{t("Nom sur le panneau", "Name on the sign")}</label>
          <input id="panneau-nom" {...field} autoCapitalize="words" value={sign.name} onChange={(e) => store.write({ name: e.target.value })} onPaste={onPaste} />
        </div>
        <div className="sign-field">
          <label htmlFor="panneau-ligne">{t("Société ou second invité (facultatif)", "Company or second guest (optional)")}</label>
          <input id="panneau-ligne" {...field} autoCapitalize="words" value={sign.second} onChange={(e) => store.write({ second: e.target.value })} />
        </div>
        <div className="sign-field sign-field-place">
          <label htmlFor="panneau-lieu">{t("Lieu d’arrivée", "Place of arrival")}</label>
          <select id="panneau-lieu" value={sign.place} onChange={(e) => store.write({ place: pickupPlaces[e.target.selectedIndex] })}>
            {pickupPlaces.map((p) => <option key={p} value={p}>{pickupLabel(p, lang)}</option>)}
          </select>
          <ChevronDown aria-hidden size={20} strokeWidth={1.5} />
        </div>
        <input type="hidden" name="depart" value={pickupLabel(sign.place, lang)} />
        {text && <input type="hidden" name="panneau" value={text} />}
        <input type="hidden" name="vehicule" value="classe-s" />
        <div className="sign-actions">
          <button type="submit" className={buttonClass("black")}>{t("Réserver ce trajet", "Book this ride")}</button>
          <ButtonLink href={boardHref(sign.place, sign, origin, lang)} variant="outline">
            <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> {t("Envoyer par WhatsApp", "Send by WhatsApp")}
          </ButtonLink>
        </div>
      </div>

      <dialog ref={dialog} tabIndex={-1} aria-label={t("Panneau à montrer", "Sign to show")} className="show" onClose={closed}>
        <div className="show-board">
          <Sign sign={sign} largest={34} />
          <div className="show-actions">
            <button type="button" onClick={print}><Printer aria-hidden size={20} strokeWidth={1.5} /> {t("Imprimer", "Print")}</button>
            <button type="button" onClick={() => dialog.current?.close()}><X aria-hidden size={22} strokeWidth={1.5} /> {t("Fermer", "Close")}</button>
          </div>
        </div>
      </dialog>
      {sheet(<div className="sheet-sign"><Sign sign={sign} largest={34} /></div>)}
    </Form>
  );
}
