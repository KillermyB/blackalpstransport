import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TextLink } from "@/components/service/text-link";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./outings.css";

const groups = [
  { size: "1 à 3", vehicle: "Classe\u00A0S", query: "vehicule=classe-s" },
  { size: "4 à 7", vehicle: "Classe\u00A0V", query: "vehicule=classe-v&passagers=4" },
  { size: "8 à 16", vehicle: "Sprinter", query: "vehicule=sprinter&passagers=8" },
];

/** Excursions et groupes : trois sorties, trois saisons, un seul chauffeur pour la journée. */
export function Outings() {
  return (
    <section id="sorties" aria-labelledby="sorties-titre" className="scroll-mt-20 bg-laque text-neige">
      <div className="outings">
        <div data-reveal className="outings-title">
          <h2 id="sorties-titre" className="display-xl max-w-[13ch]">Excursions et sorties en groupe</h2>
          <p className="lead mt-5 max-w-[40ch] text-neige/80">
            Une sortie en famille, un <span className="whitespace-nowrap">week-end</span> entre amis, une fête privée qui finit tard. Vous choisissez la destination, les arrêts et l’heure de départ.
          </p>
        </div>
        <Photo name="sprinter-foret" quality={82} focus="50% 80%" sizes="(max-width: 1023px) 100vw, 56vw" className="outings-main" />
        <Photo name="v-printemps" quality={82} sizes="(max-width: 1023px) 60vw, 30vw" className="outings-side rounded-card" />
        <div data-reveal className="outings-text">
          <h3 className="display-md max-w-[26ch]">Plusieurs étapes&nbsp;?<br />Le chauffeur reste avec&nbsp;vous</h3>
          <p className="mt-4 max-w-[46ch] text-neige/80">
            Avec une mise à disposition, le véhicule et le chauffeur sont à vous pendant la durée choisie.
          </p>
          <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow" className="mt-7">
            Réserver une mise à disposition
          </ButtonLink>
        </div>
      </div>
      <div className="wrap pb-[clamp(4.5rem,9vw,8.5rem)]">
        <ul className="outings-sizes nums">
          {groups.map((g) => (
            <li key={g.size}>
              <Link href={`/reservation?type=mise-a-disposition&${g.query}`} className="outings-size trace-row group">
                <span className="outings-number">{g.size}</span>
                <span className="flex items-center justify-between gap-3">
                  <span>personnes en {g.vehicle}</span>
                  <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="shrink-0 transition-transform duration-200 ease-route group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <TextLink href="/flotte" className="mt-6">Voir la flotte</TextLink>
      </div>
    </section>
  );
}
