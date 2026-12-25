import { RIDGE_LINE } from "@/components/ui/ridge";

/** Trois repères posés sur la crête du logo. `x` et `y` : position sur le tracé, en pourcentage. */
const points = [
  { x: 0, y: 80, title: "Plus de vingt ans", text: "Mon père fait du transport son métier." },
  { x: 23.33, y: 33.2, title: "2014", text: "Il se met à son compte, puis renouvelle peu à peu la flotte avec des véhicules Mercedes." },
  { x: 75.17, y: 2.3, title: "2026", text: "Je reprends l’entreprise familiale. Elle s’appelle désormais Black Alps Transport." },
];

export function RidgeTimeline() {
  return (
    <div>
      <div aria-hidden="true" className="relative aspect-[1200/220] w-full">
        <svg viewBox="0 0 1200 220" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
          <path d={RIDGE_LINE} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {points.map((p, i) => (
          <div key={p.title} className="absolute bottom-0" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            <span className={`absolute -left-[5px] -top-[5px] size-[11px] rounded-full ${i === points.length - 1 ? "bg-lueur" : "bg-neige"}`} />
            <span className="absolute inset-y-0 left-0 hidden w-px bg-neige/25 lg:block" />
          </div>
        ))}
      </div>
      <ol className="mt-8 lg:mt-0 lg:grid lg:grid-cols-[23.33%_51.84%_1fr]">
        {points.map((p) => (
          <li
            key={p.title}
            className="grid gap-x-6 gap-y-1 border-t border-neige/15 py-5 sm:grid-cols-[14rem_1fr] sm:items-baseline lg:block lg:border-l lg:border-t-0 lg:border-neige/25 lg:pb-2 lg:pl-6 lg:pr-6 lg:pt-10"
          >
            <h3 className="display-md nums">{p.title}</h3>
            <p className="max-w-[34ch] text-neige/80 lg:mt-3">{p.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
