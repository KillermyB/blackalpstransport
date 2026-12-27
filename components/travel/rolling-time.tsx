import type { CSSProperties } from "react";
import type { Lang } from "@/lib/i18n";

/** Un chiffre du compteur : la colonne 0 à 9, en CSS, glisse derrière une fenêtre d'une ligne. */
const Digit = ({ n }: { n: string }) => <span className="roll" style={{ "--n": n } as CSSProperties}><span>{n}</span></span>;

/**
 * Une heure dont seuls les chiffres qui changent roulent, comme le compteur de Notre histoire.
 * La clé suit le nombre de chiffres : de 9 h à 10 h, la largeur change et rien ne roule.
 */
export function RollingTime({ time, lang }: { time: string; lang: Lang }) {
  if (time === "00:00") return lang === "en" ? "midnight" : "minuit";
  const [h, m] = time.split(":");
  if (lang === "en") {
    return (
      <>
        <span>{[...h].map((n, i) => <Digit key={i} n={n} />)}</span>:
        <span className="roll-late">{[...m].map((n, i) => <Digit key={i} n={n} />)}</span>
      </>
    );
  }
  const hours = String(Number(h));
  return (
    <>
      <span key={hours.length}>{[...hours].map((n, i) => <Digit key={i} n={n} />)}</span>
      {"\u00A0h"}
      {m !== "00" && <>{"\u00A0"}<span className="roll-late">{[...m].map((n, i) => <Digit key={i} n={n} />)}</span></>}
    </>
  );
}
