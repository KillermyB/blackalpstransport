import { DayPlanner } from "./day-planner";

/** Une même journée, deux formules : la voiture repart, ou elle reste avec vous. */
export function WorkingDay() {
  return (
    <section data-own-actions className="overflow-x-clip bg-laque text-neige">
      <div className="wrap section-y">
        <h2 className="day-title" data-reveal>
          La voiture repart, <span className="day-title-end">ou elle reste avec vous</span>
        </h2>
        <DayPlanner />
      </div>
    </section>
  );
}
