import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatDuration } from "@/components/routes/geometry";
import { Photo } from "@/components/ui/photo";
import { airports } from "./airports";
import "./board.css";

const action =
  "btn inline-flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-control border border-neige/30 px-4 font-medium whitespace-nowrap transition-[border-color,color] duration-200 ease-route [--btn-fill:var(--color-neige)] [--btn-ink:var(--color-laque)]";

/** Ouverture : la montagne, puis les départs, un par ligne. */
export function Board() {
  return (
    <section className="board bg-laque text-neige">
      <div className="board-photo">
        <Photo name="sprinter-montagnes" focus="var(--focus)" sizes="100vw" quality={82} priority className="h-full w-full" />
        <span aria-hidden className="board-scrim" />
      </div>
      <div className="wrap relative pb-10 lg:pb-14">
        <h1 className="display-xl board-title max-w-[22ch]">Transferts aéroport et excursions en Valais</h1>
        <table role="table" className="board-table nums mt-6 w-full lg:mt-9">
          <caption className="pb-3 text-left text-brume max-sm:text-[0.9375rem]">
            Depuis Granges, sans trafic.
          </caption>
          <thead role="rowgroup" className="sr-only">
            <tr role="row">
              <th role="columnheader" scope="col">Aéroport</th>
              <th role="columnheader" scope="col">Durée</th>
              <th role="columnheader" scope="col">Distance</th>
              <th role="columnheader" scope="col">Réserver</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {airports.map((a) => (
              <tr key={a.id} role="row" className="board-row">
                <th role="rowheader" scope="row" className="board-name">{a.short}</th>
                <td role="cell" className="board-time">{formatDuration(a.minutes)}</td>
                <td role="cell" className="board-km">{a.km}&nbsp;km</td>
                <td role="cell" className="board-actions">
                  <Link prefetch={false} href={`/reservation?arrivee=${encodeURIComponent(a.name)}`} className={action}>
                    <span className="max-md:sr-only">Réserver</span><span className="sr-only">&nbsp;: {a.name}</span>
                    <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
