import { RIDGE_LINE } from "@/components/ui/ridge";
import type { Destination } from "@/lib/routes";
import { formatDuration } from "./dates";
import { tripRows, type Draft, type Row, type StepNumber } from "./draft";
import { knownRoute, normalize } from "./places";

const rank = (r: Row) => (r.label === "Trajet" ? 0 : r.label === "Passagers" ? 1 : 2);

/** `pairs` : trajet et passagers, départ et arrivée côte à côte, pour un panneau qui tient à l’écran. */
function Rows({ rows, dark, pairs = false }: { rows: Row[]; dark: boolean; pairs?: boolean }) {
  const half = ["Trajet", "Passagers", "Départ", "Arrivée"];
  const list = pairs && dark ? [...rows].sort((a, b) => rank(a) - rank(b)) : rows;
  return (
    <dl className={`grid gap-2.5 ${dark ? (pairs ? "grid-cols-2 gap-x-5" : "") : "sm:grid-cols-2 sm:gap-x-8"}`}>
      {list.map((r) => (
        <div key={r.label} className={pairs && dark && !half.includes(r.label) ? "col-span-2" : ""}>
          <dt className={`small ${dark ? "text-brume" : "text-granit"}`}>{r.label}</dt>
          <dd className="nums font-medium leading-snug [overflow-wrap:anywhere] first-letter:uppercase">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Tout le trajet, avec un retour direct vers l'étape à corriger. */
export function Recap({ draft, step, onEdit, dark = false }: { draft: Draft; step?: StepNumber; onEdit?: (s: StepNumber) => void; dark?: boolean }) {
  const { trip, schedule } = tripRows(draft);
  const edit = (to: StepNumber, label: string) =>
    onEdit && step && step > to ? (
      <button type="button" onClick={() => onEdit(to)} className="mt-1 inline-flex min-h-11 items-center text-[1rem] underline underline-offset-4">
        {label}
      </button>
    ) : null;
  return (
    <div className={`divide-y ${dark ? "divide-neige/15" : "divide-encre/15"}`}>
      <div className="pb-4">
        <Rows rows={trip} dark={dark} pairs />
        {edit(1, "Modifier le trajet")}
      </div>
      {schedule.length > 0 && (
        <div className="pt-4">
          <Rows rows={schedule} dark={dark} />
          {edit(2, "Modifier le véhicule ou l’horaire")}
        </div>
      )}
    </div>
  );
}

/**
 * La crête du logo devient le profil d'altitude du trajet dès que la
 * destination est connue.
 */
function RouteLine({ route, reversed }: { route?: Destination; reversed: boolean }) {
  if (!route)
    return (
      <svg viewBox="0 -8 1200 236" fill="none" aria-hidden="true" className="h-auto w-full text-neige/35">
        <path d={RIDGE_LINE} stroke="currentColor" strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    );
  const total = route.profile[route.profile.length - 1].km || 1;
  const alts = route.profile.map((p) => p.alt);
  const low = Math.min(...alts);
  const span = Math.max(500, Math.max(...alts) - low);
  const height = 8 + ((Math.max(...alts) - low) / span) * 56;
  const points = route.profile
    .map((p) => {
      const x = (p.km / total) * 312;
      return `${(4 + (reversed ? 312 - x : x)).toFixed(1)},${(height - 4 - ((p.alt - low) / span) * 56).toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg viewBox={`0 0 320 ${height.toFixed(1)}`} fill="none" aria-hidden="true" className="h-auto w-full text-lueur">
      <polyline points={points} stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Panneau de l'ordinateur, à côté du formulaire. */
export function SummaryPanel({ draft, step, onEdit }: { draft: Draft; step: StepNumber; onEdit: (s: StepNumber) => void }) {
  const route = knownRoute(draft.depart, draft.arrivee);
  const reversed = !!route && knownRoute("", draft.arrivee) !== route;
  const other = normalize(reversed ? draft.arrivee : draft.depart);
  const fromGranges = !other || other.includes("granges");
  return (
    <div className="rounded-card bg-laque p-7 text-neige">
      <h2 className="display-md">Votre trajet</h2>
      <div className="mt-5">
        <RouteLine route={route} reversed={reversed} />
        {route && (
          <p className="small nums mt-3 text-brume">
            {fromGranges ? "" : "Depuis Granges\u00A0: "}
            {route.km}&nbsp;km, environ {formatDuration(route.minutes)} sans trafic
          </p>
        )}
      </div>
      <div className="mt-6 border-t border-neige/15 pt-5">
        <Recap draft={draft} step={step} onEdit={onEdit} dark />
      </div>
    </div>
  );
}

/** Une ou deux lignes au-dessus du bouton, sur téléphone et tablette. */
export function SummaryLine({ draft: d }: { draft: Draft }) {
  const { schedule } = tripRows(d);
  if (!d.depart.trim() && !d.arrivee.trim()) return null;
  const places = [d.depart.trim(), d.arrivee.trim()].filter(Boolean).join(" → ");
  const rest = [`${d.passagers} passager${d.passagers > 1 ? "s" : ""}`, ...schedule.map((r) => (r.label === "Véhicule" ? r.value : `${r.label === "Date" ? "le" : `${r.label.toLowerCase()} le`} ${r.value}`))];
  return (
    <div className="border-t border-encre/15 pt-5 lg:hidden">
      <p className="font-medium leading-snug [overflow-wrap:anywhere]">{places}</p>
      <p className="small nums mt-1 text-granit">{rest.join(", ")}</p>
    </div>
  );
}
