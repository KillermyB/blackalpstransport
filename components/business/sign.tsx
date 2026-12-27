"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useLang } from "@/components/site/lang";
import { Logo } from "@/components/ui/logo";
import { boardLines, caretOnBoard, cleanName, type Sign as SignText } from "./name-board";

/** Corps de lecture du nom, en centièmes de la largeur utile du panneau. */
const READABLE = 12.5;
/** La deuxième ligne : sa part du corps du nom, et le corps sous lequel elle ne descend que faute de place. */
const SECOND = 0.44;
const SECOND_READABLE = 6;
const widths = [125, 115, 105, 95, 85, 75, 62];

/** Cherche le plus grand corps où ces lignes tiennent en largeur, entre `cap` et le corps de lecture. */
function fitLines(lines: HTMLElement[], room: number, cap: number, readable: number): number {
  const read = Math.min(readable, cap);
  const widest = (size: number, width: number) => {
    for (const line of lines) {
      line.style.fontSize = `${size}cqw`;
      line.style.fontStretch = `${width}%`;
    }
    return Math.max(...lines.map((line) => line.offsetWidth));
  };
  const size = Math.min(cap, (cap * room) / widest(cap, 125)) * 0.995;
  if (size >= read * 0.995) {
    widest(size, 125);
    return size;
  }
  for (const width of widths) if (widest(read, width) <= room) return read;
  const small = read * 0.995 * (room / widest(read, 62));
  widest(small, 62);
  return small;
}

/**
 * Le nom remplit le panneau. Il garde les lettres larges du logo tant qu'il reste grand,
 * puis la police se resserre, et ne rapetisse qu'en dernier. La deuxième ligne suit la même
 * règle de son côté : une société au nom long ne réduit pas celui de l'invité.
 */
function fit(name: HTMLElement, largest: number) {
  const { clientWidth: room, clientHeight: height } = name.parentElement!;
  if (!room || !height) return;
  const all = Array.from(name.children) as HTMLElement[];
  const main = all.filter((line) => !line.classList.contains("sign-second"));
  const second = all.filter((line) => line.classList.contains("sign-second"));
  // Hauteurs des lignes pour un corps de 1, marge comprise : voir .sign-name et .sign-second.
  const tall = (line: HTMLElement) => (line.classList.contains("sign-latin") ? 1.04 : 1.25);
  const names = main.reduce((sum, line) => sum + tall(line), 0);
  const under = second.reduce((sum, line) => sum + tall(line) + 0.35, 0);
  // Un peu d'air en haut : l'accent d'une capitale ne touche pas le logo.
  const space = (95 * height) / room;
  const size = fitLines(main, room, Math.min(largest, space / (names + SECOND * under)), READABLE);
  if (second.length) {
    const cap = Math.min(Math.max(size * SECOND, SECOND_READABLE), size * 0.7, (space - size * names) / under);
    fitLines(second, room, cap, SECOND_READABLE);
  }
}

/** Certaines écritures sont plus hautes que l'alphabet latin, ou se lisent de droite à gauche. */
const script = (text: string) =>
  /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]*$/u.test(text) ? "sign-latin"
    : /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(text) ? "sign-rtl" : "";

/** La sélection du champ posé sur le panneau, en caractères du nom saisi. */
export type Selection = { start: number; end: number };
type Place = { line: number; at: number };

/** Une ligne du nom, avec le curseur ou la sélection à sa place. */
function Line({ text, index, from, to }: { text: string; index: number; from?: Place; to?: Place }) {
  if (!from || !to || index < from.line || index > to.line) return text;
  const start = index === from.line ? from.at : 0;
  const end = index === to.line ? to.at : text.length;
  if (from.line === to.line && start === end) return <>{text.slice(0, start)}<i key={`${index}-${start}-${text}`} className="sign-caret" />{text.slice(start)}</>;
  return <>{text.slice(0, start)}<mark>{text.slice(start, end)}</mark>{text.slice(end)}</>;
}

/**
 * Le panneau : le logo, un nom aussi grand que possible, et une deuxième ligne plus petite.
 * `writing` : le visiteur écrit dessus ; `children` : le champ invisible qui reçoit le clavier.
 */
export function Sign({ sign, largest = 19, writing, children }: { sign: SignText; largest?: number; writing?: Selection | null; children?: ReactNode }) {
  const { t } = useLang();
  const written = useRef<HTMLParagraphElement>(null);
  const [name, second] = [cleanName(sign.name), cleanName(sign.second)];
  const lines = boardLines(name || second || t("Votre invité", "Your guest"));
  const under = name ? second : "";
  const [from, to] = writing ? [caretOnBoard(name ? sign.name : "", writing.start), caretOnBoard(name ? sign.name : "", writing.end)] : [];
  const key = `${lines.join("\n")}\n${under}`;

  useLayoutEffect(() => {
    if (written.current) fit(written.current, largest);
  }, [key, largest]);
  useEffect(() => {
    const el = written.current;
    if (!el) return;
    const again = () => fit(el, largest);
    // Les largeurs ne sont justes qu'une fois la police chargée ; l'écran peut aussi tourner.
    void document.fonts?.ready.then(again);
    const size = new ResizeObserver(again);
    size.observe(el.parentElement!);
    return () => size.disconnect();
  }, [largest]);

  return (
    <div role="group" aria-label={t("Panneau", "Sign")} className="sign">
      <Logo className="sign-logo" />
      <div className="sign-room">
        <p ref={written} className="sign-name" data-blank={(!name && !second) || undefined}>
          {lines.map((line, i) => <span key={i} dir="auto" className={script(line)}><Line text={line} index={i} from={from} to={to} /></span>)}
          {under && <span dir="auto" className={`sign-second ${script(under)}`}>{under}</span>}
        </p>
        {children}
      </div>
    </div>
  );
}
