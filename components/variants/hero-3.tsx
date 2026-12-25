import { Sentence } from "./hero-3-sentence";
import "./hero-3.css";

/**
 * « La phrase » : la réservation est le hero. Le visiteur complète une phrase,
 * et la montagne noire prend le relief de la route choisie.
 */
export function Hero3() {
  return (
    <section className="h3 bg-neige text-encre">
      <div className="h3-intro">
        <h1>Votre chauffeur privé en&nbsp;Valais</h1>
        <p className="text-granit">Changez les mots soulignés<span className="max-sm:hidden">, la phrase devient votre réservation</span>.</p>
      </div>
      <Sentence />
    </section>
  );
}
