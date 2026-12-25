export type PlanStep = { time: string; vehicle: string; trip: string };

const cols = "sm:grid-cols-[8.5rem_8rem_1fr] sm:gap-x-6";

/** Feuille de route d'une journée, donnée à titre d'exemple. */
export function DayPlan({ steps, caption }: { steps: PlanStep[]; caption: string }) {
  return (
    <div>
      <p id="feuille-de-route" className="text-granit">{caption}</p>
      <div aria-hidden className={`mt-6 hidden border-t border-encre/15 py-3 text-granit sm:grid ${cols}`}>
        <span>Heure</span><span>Véhicule</span><span>Trajet</span>
      </div>
      <ol aria-labelledby="feuille-de-route" className="border-t border-encre/15 max-sm:mt-6">
        {steps.map((s) => (
          <li key={s.time} className={`grid grid-cols-[6.75rem_1fr] items-baseline border-b border-encre/15 py-5 sm:py-6 ${cols}`}>
            <span className="display-md nums whitespace-nowrap">{s.time}</span>
            <span className="font-medium">{s.vehicle}</span>
            <span className="text-granit max-sm:col-start-2">{s.trip}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
