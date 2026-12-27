import { DayPlanner } from "./day-planner";

/** Une même journée, deux formules : la voiture repart, ou elle reste avec vous. */
export function WorkingDay() {
  return (
    <section data-own-actions className="overflow-x-clip bg-laque text-neige">
      <div className="wrap section-y">
        <DayPlanner />
      </div>
    </section>
  );
}
