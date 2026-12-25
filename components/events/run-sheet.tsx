import { formatDate, formatTime, isRealDate } from "@/components/booking/dates";
import { Logo } from "@/components/ui/logo";
import { site } from "@/lib/site";
import { isNextDay, nextDayLabel, occasionById, shortName, summary, type Plan } from "./schedule";

const blank = "à préciser";

/** L'horaire sur une feuille A4, à garder ou à donner aux proches. */
export function RunSheet({ occasion, rows, date, people }: Plan) {
  return (
    <table className="run-sheet">
      {/* L'en-tête et le pied du tableau se répètent : ils font la marge de chaque page. */}
      <thead><tr><td colSpan={3} /></tr></thead>
      <tfoot><tr><td colSpan={3} /></tr></tfoot>
      <tbody>
        <tr>
          <td colSpan={3} className="run-sheet-top">
            <Logo size="large" />
            <p className="run-sheet-title">{occasionById(occasion).label}</p>
            {isRealDate(date) && <p className="run-sheet-date">{formatDate(date)}</p>}
            <p>{summary(rows)}{people && `, environ ${people}\u00A0personne${Number(people) > 1 ? "s" : ""}`}</p>
          </td>
        </tr>
        {rows.map((r, i) => (
          <tr key={r.id} className="run-sheet-run">
            <td className="run-sheet-time">
              {isNextDay(r.time) && (i === 0 || !isNextDay(rows[i - 1].time)) && <span className="run-sheet-next">{nextDayLabel(date)}</span>}
              {formatTime(r.time)}
            </td>
            <td><strong>{r.from.trim() || blank} → {r.to.trim() || blank}</strong><br />{r.who.trim()}</td>
            <td>{shortName(r.vehicle)}</td>
          </tr>
        ))}
        <tr>
          <td colSpan={3} className="run-sheet-end">
            Proposition d’horaire, à confirmer avec {site.name}. {site.phone}, {site.email}
          </td>
        </tr>
      </tbody>
    </table>
  );
}
