"use client";

import { ArrowRight, ArrowUpRight, ChevronDown, Maximize2, Printer, X } from "lucide-react";
import Form from "next/form";
import { useCallback, useEffect, useRef, useSyncExternalStore, type ClipboardEvent, type KeyboardEvent } from "react";
import { ButtonLink, buttonClass } from "@/components/ui/button";
import { site } from "@/lib/site";
import { boardHref, departWithBoard, NAME_MAX, pastedLines, pickupPlaces, readSign, type Sign as SignText } from "./name-board";
import { usePrintSheet } from "./print-sheet";
import { Sign } from "./sign";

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
const noSubscription = () => () => {};

/** Un panneau d'accueil à écrire soi-même. Le nom part avec la demande. */
export function NameBoard() {
  const sign = useSyncExternalStore(store.subscribe, store.read, () => blank);
  const origin = useSyncExternalStore(noSubscription, () => window.location.origin, () => site.url);
  const dialog = useRef<HTMLDialogElement>(null);
  const awake = useRef<WakeLockSentinel | null>(null);
  const { print, sheet } = usePrintSheet("A4 landscape");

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
  const field = { type: "text", maxLength: NAME_MAX, autoComplete: "off", spellCheck: false, enterKeyHint: "done", dir: "auto", onKeyDown } as const;

  return (
    <Form action="/reservation" autoComplete="off" aria-labelledby="panneau" className="sign-form">
      <div className="sign-card">
        <Sign sign={sign} />
        <button type="button" onClick={show} className="sign-enlarge">
          <Maximize2 aria-hidden size={18} strokeWidth={1.5} /> Afficher en grand
        </button>
      </div>

      <div className="sign-fields">
        <div className="sign-field">
          <label htmlFor="panneau-nom">Nom sur le panneau</label>
          <input id="panneau-nom" {...field} autoCapitalize="words" value={sign.name} onChange={(e) => store.write({ name: e.target.value })} onPaste={onPaste} />
        </div>
        <div className="sign-field">
          <label htmlFor="panneau-ligne">Société ou second invité, facultatif</label>
          <input id="panneau-ligne" {...field} autoCapitalize="words" value={sign.second} onChange={(e) => store.write({ second: e.target.value })} />
        </div>
        <div className="sign-field sign-field-place">
          <label htmlFor="panneau-lieu">Arrivée</label>
          <select id="panneau-lieu" name="depart" value={departWithBoard(sign.place, sign)} onChange={(e) => store.write({ place: pickupPlaces[e.target.selectedIndex] })}>
            {pickupPlaces.map((p) => <option key={p} value={departWithBoard(p, sign)}>{p}</option>)}
          </select>
          <ChevronDown aria-hidden size={20} strokeWidth={1.5} />
        </div>
        <input type="hidden" name="vehicule" value="classe-s" />
        <div className="sign-actions">
          <ButtonLink href={boardHref(sign.place, sign, origin)} variant="black">
            Demander sur WhatsApp <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
          </ButtonLink>
          <button type="submit" className={buttonClass("outline")}>
            Réserver ce trajet <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <dialog ref={dialog} tabIndex={-1} aria-label="Panneau à montrer" className="show" onClose={closed}>
        <div className="show-board">
          <Sign sign={sign} largest={34} />
          <div className="show-actions">
            <button type="button" onClick={print}><Printer aria-hidden size={20} strokeWidth={1.5} /> Imprimer</button>
            <button type="button" onClick={() => dialog.current?.close()}><X aria-hidden size={22} strokeWidth={1.5} /> Fermer</button>
          </div>
        </div>
      </dialog>
      {sheet(<div className="sheet-sign"><Sign sign={sign} largest={34} /></div>)}
    </Form>
  );
}
