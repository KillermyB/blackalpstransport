import { Photo } from "@/components/ui/photo";

const reasons = ["Un rendez-vous médical", "Des courses, une visite", "Un concert, un repas de famille", "Une sortie de groupe"];

/** Où aller : la photo bord à bord, puis quatre lignes de titres larges. */
export function Outings() {
  return (
    <section aria-labelledby="sorties-titre" className="bg-neige">
      <Photo name="pmr-exterieur" sizes="100vw" quality={82} className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-[min(56vw,56rem)]" focus="50% 58%" />
      <div className="wrap pb-[clamp(4.5rem,9vw,8.5rem)] pt-16 lg:pt-24">
        <h2 id="sorties-titre" className="text-granit">Où allons-nous&nbsp;?</h2>
        <ul className="mt-4 border-t border-encre/25" data-reveal>
          {reasons.map((r) => (
            <li key={r} className="display-lg border-b border-encre/25 py-5 max-sm:text-[min(max(1.625rem,1.25rem+2.3vw),7.4vw)] lg:py-7">{r}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
