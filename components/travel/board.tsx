import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { formatDuration } from "@/components/routes/geometry";
import { Photo } from "@/components/ui/photo";
import { destinations } from "@/lib/routes";
import "./board.css";

/** Aéroports de lib/routes.ts, du plus proche au plus lointain, avec leur nom court. */
const airports = [
  { id: "sion-aeroport", short: "Sion" },
  { id: "geneve-aeroport", short: "Genève" },
  { id: "milan-malpensa", short: "Milan Malpensa" },
  { id: "zurich-aeroport", short: "Zurich" },
].map(({ id, short }) => ({ ...destinations.find((d) => d.id === id)!, short }));

const action =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-control px-4 font-medium whitespace-nowrap transition-colors duration-200 ease-route";

/** Ouverture : la montagne, puis les départs. Chaque ligne se réserve dans les deux sens. */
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
            Durées indicatives depuis Granges, sans trafic.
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
            {airports.map((a) => {
              const place = encodeURIComponent(a.name);
              return (
                <tr key={a.id} role="row" className="board-row">
                  <th role="rowheader" scope="row" className="board-name">{a.short}</th>
                  <td role="cell" className="board-time">{formatDuration(a.minutes)}</td>
                  <td role="cell" className="board-km">{a.km}&nbsp;km</td>
                  <td role="cell" className="board-actions">
                    <Link href={`/reservation?arrivee=${place}`} className={`${action} bg-neige text-laque hover:bg-white`}>
                      Y aller<span className="sr-only">&nbsp;: {a.name}</span>
                      <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
                    </Link>
                    <Link href={`/reservation?depart=${place}`} className={`${action} border border-neige/30 hover:border-neige/60 hover:bg-neige/8`}>
                      En revenir<span className="sr-only">&nbsp;: {a.name}</span>
                      <ArrowDownLeft aria-hidden size={18} strokeWidth={1.5} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-6 max-w-[62ch] text-neige/80">
          Votre adresse de départ, un autre aéroport ou une ville à l’étranger s’indiquent dans la{" "}
          <Link href="/reservation?type=aller-simple" className="text-neige underline decoration-neige/40 underline-offset-4 hover:decoration-neige">demande de réservation</Link>.
        </p>
      </div>
    </section>
  );
}
