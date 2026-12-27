import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { formatDuration } from "@/components/routes/geometry";
import { RouteLine } from "@/components/routes/route-line";
import { Photo } from "@/components/ui/photo";
import { home, priceNote, priceOf } from "@/lib/prices";
import { airports } from "./airports";
import "./board.css";

const rows = airports.map((a) => ({ ...a, price: priceOf(home, a.id) }));
/** Dès qu'un tarif est connu, la colonne des prix remplace celle des kilomètres. */
const priced = rows.some((r) => r.price);

/** Ouverture : la voiture devant l'aéroport de Sion, puis les départs, un par ligne. */
export function Board() {
  return (
    <section className="board bg-laque text-neige">
      <Photo name="v-aeroport-sion" focus="var(--focus)" sizes="(max-width: 767px) 100vw, 56vw" quality={82} priority className="board-photo bg-transparent!" />
      <div className="wrap relative pb-10 lg:pb-14">
        <h1 className="display-xl board-title">Transferts aéroport et excursions en&nbsp;Valais</h1>
        <table role="table" className={`board-table nums w-full ${priced ? "board-priced" : ""}`}>
          <caption className="pb-3 text-left text-brume max-sm:text-[0.9375rem]">
            Depuis Granges, sans trafic.{priced && ` ${priceNote}`}
          </caption>
          <thead role="rowgroup" className="sr-only">
            <tr role="row">
              <th role="columnheader" scope="col">Aéroport</th>
              <th role="columnheader" scope="col">Durée</th>
              <th role="columnheader" scope="col">{priced ? "Prix" : "Distance"}</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((a) => (
              <tr key={a.id} role="row" className="board-row">
                <th role="rowheader" scope="row" className="board-name">
                  {/* Le lien couvre toute la ligne. */}
                  <Link prefetch={false} href={`/reservation?arrivee=${encodeURIComponent(a.name)}`} className="board-link">
                    <span className="board-word">{a.short}</span><span className="sr-only">&nbsp;: réserver</span>
                  </Link>
                  <span aria-hidden className="board-go">
                    <span>Réserver</span>
                    <ArrowRight size={22} strokeWidth={1.5} />
                  </span>
                  <span aria-hidden data-reveal className="board-road"><RouteLine route={a} className="h-full w-full" /></span>
                </th>
                <td role="cell" className="board-time">{formatDuration(a.minutes)}</td>
                {priced
                  ? <td role="cell" className="board-price">{a.price ?? "Sur demande"}</td>
                  : <td role="cell" className="board-km">{a.km}&nbsp;km</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
