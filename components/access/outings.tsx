import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";

const reasons = [
  { title: "Un rendez-vous médical", text: "À l’hôpital, chez le médecin ou chez le thérapeute. Dites-nous l’heure du rendez-vous et s’il faut prévoir le retour." },
  { title: "La vie de tous les jours", text: "Des courses, une démarche administrative, une visite à un proche." },
  { title: "Les loisirs", text: "Un repas de famille, un concert, une journée à la montagne." },
  { title: "Une sortie de groupe", text: "Pour des seniors qui partent ensemble, le Sprinter accueille jusqu’à 16\u00A0passagers. Nous préparons l’itinéraire et les arrêts avec vous." },
];

export function Outings() {
  return (
    <section className="bg-givre">
      <Photo name="pmr-exterieur" sizes="100vw" quality={82} className="aspect-square sm:aspect-[16/10] lg:aspect-auto lg:h-[min(48vw,44rem)]" focus="50% 60%" />
      <div className="wrap section-y">
        <h2 className="display-lg max-w-[20ch]" data-reveal>Rendez-vous médicaux, courses et sorties</h2>
        <ul className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2 lg:mt-14 lg:gap-y-14" data-reveal>
          {reasons.map((r) => (
            <li key={r.title} className="border-t border-encre/25 pt-6">
              <h3 className="display-md">{r.title}</h3>
              <p className="mt-3 max-w-[44ch] text-encre/85">{r.text}</p>
            </li>
          ))}
        </ul>
        <TextLink href="/voyage-et-loisirs" className="mt-10">Voir les sorties et les loisirs</TextLink>
      </div>
    </section>
  );
}
