import type { VehicleId } from "@/lib/fleet";
import { TextLink } from "./text-link";

export type GroupRow = { size: string; vehicle: string; id: VehicleId; text: string };

/** Choix du véhicule par la taille du groupe : le nombre d'abord, le modèle ensuite. */
export function GroupSize({ rows }: { rows: GroupRow[] }) {
  return (
    <ul className="border-t border-encre/15">
      {rows.map((r) => (
        <li key={r.id} className="grid gap-x-8 gap-y-2 border-b border-encre/15 py-7 sm:grid-cols-[13rem_1fr] lg:py-8">
          <p className="display-lg nums whitespace-nowrap leading-none">{r.size}</p>
          <div>
            <h3 className="text-[1.1875rem] font-medium leading-snug">{r.vehicle}</h3>
            <p className="mt-1 max-w-[44ch] text-granit">{r.text}</p>
            <TextLink href={`/reservation?vehicule=${r.id}`} className="mt-1">
              Réserver<span className="sr-only"> le véhicule {r.vehicle}</span>
            </TextLink>
          </div>
        </li>
      ))}
    </ul>
  );
}
