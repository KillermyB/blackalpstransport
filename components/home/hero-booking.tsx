import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/button";

const field = "min-w-0 rounded-[6px] px-5 py-3 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-encre [&:not(:first-child)]:border-l [&:not(:first-child)]:border-encre/12";
const label = "block text-[0.875rem] font-medium text-granit";
const input = "mt-0.5 h-7 w-full bg-transparent text-[1.0625rem] text-encre outline-none placeholder:text-granit";

/** Amorce de réservation : transmet la saisie à /reservation. */
export function HeroBooking() {
  return (
    <form action="/reservation" aria-label="Demande de trajet" className="grid grid-cols-[1.25fr_1.25fr_1fr_0.75fr_auto] items-center rounded-card bg-neige p-1.5 text-encre">
      <div className={field}>
        <label htmlFor="h-depart" className={label}>Départ</label>
        <input id="h-depart" name="depart" className={input} placeholder="Ex. Granges" autoComplete="off" />
      </div>
      <div className={field}>
        <label htmlFor="h-arrivee" className={label}>Arrivée</label>
        <input id="h-arrivee" name="arrivee" className={input} placeholder="Ex. Genève Aéroport" autoComplete="off" />
      </div>
      <div className={field}>
        <label htmlFor="h-date" className={label}>Date</label>
        <input id="h-date" name="date" type="date" className={input} />
      </div>
      <div className={field}>
        <label htmlFor="h-passagers" className={label}>Passagers</label>
        <input id="h-passagers" name="passagers" type="number" min={1} max={16} defaultValue={2} className={`${input} nums`} />
      </div>
      <button type="submit" className={buttonClass("black", "min-h-16 rounded-[6px] px-7")}>
        Réserver <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
      </button>
    </form>
  );
}
