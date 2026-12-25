import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";

const reasons = [
  { title: <>Un <span className="whitespace-nowrap">rendez-vous</span> médical</>, text: <>À l’hôpital, chez le médecin ou chez le thérapeute. <span className="whitespace-nowrap">Dites-nous</span> l’heure du <span className="whitespace-nowrap">rendez-vous</span> et s’il faut prévoir le retour.</> },
  { title: "La vie de tous les jours", text: "Des courses, une démarche administrative, une visite à un proche." },
  { title: "Les loisirs", text: "Un repas de famille, un concert, une journée à la montagne." },
  { title: "Une sortie de groupe", text: "Pour des seniors qui partent ensemble, le Sprinter accueille jusqu’à 16\u00A0passagers. Nous préparons l’itinéraire et les arrêts avec vous." },
];

/** Où aller : la photo bord à bord, puis quatre lignes de titres larges. */
export function Outings() {
  return (
    <section className="bg-neige">
      <figure>
        <Photo name="pmr-exterieur" sizes="100vw" quality={82} className="aspect-[4/5] sm:aspect-[16/10] lg:aspect-auto lg:h-[min(56vw,56rem)]" focus="50% 58%" />
        <figcaption className="small wrap pt-3 text-granit">Sprinter adapté, montagnes en fond.</figcaption>
      </figure>
      <div className="wrap pb-[clamp(4.5rem,9vw,8.5rem)] pt-16 lg:pt-24">
        <h2 className="display-md max-w-[24ch]">Rendez-vous médicaux, courses et sorties</h2>
        <ul className="mt-8 border-t border-encre/25 lg:mt-10" data-reveal>
          {reasons.map((r, i) => (
            <li key={i} className="grid grid-cols-1 gap-x-12 gap-y-3 border-b border-encre/25 py-7 lg:grid-cols-12 lg:items-baseline lg:py-9">
              <h3 className="display-lg max-sm:text-[min(max(1.875rem,1.25rem+2.3vw),9.4vw)] lg:col-span-7 lg:text-[min(4vw,3.5rem)]">{r.title}</h3>
              <p className="max-w-[44ch] text-encre/85 lg:col-span-5">{r.text}</p>
            </li>
          ))}
        </ul>
        <TextLink href="/voyage-et-loisirs" className="mt-8">Voir les sorties et les loisirs</TextLink>
      </div>
    </section>
  );
}
