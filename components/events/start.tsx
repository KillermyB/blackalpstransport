import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";

export function StartProject() {
  return (
    <section className="begin bg-neige">
      <h2 className="begin-title" data-reveal>Une date et un nombre de personnes suffisent pour commencer</h2>
      <figure className="begin-evening">
        <Photo name="sprinter-soir" sizes="(max-width: 1023px) 100vw, 58vw" className="begin-frame" focus="45% 60%" />
        <figcaption className="small text-granit">Sprinter devant une entrée éclairée.</figcaption>
      </figure>
      <div className="begin-text">
        <p className="lead max-w-[34ch]">
          Particuliers, associations ou entreprises&nbsp;: décrivez votre projet, même si tout n’est pas encore décidé.
        </p>
        <p className="mt-4 flex flex-col items-start">
          <TextLink href="/contact">Décrire votre projet</TextLink>
          <TextLink href="/business-et-vip">Chauffeur pour entreprises</TextLink>
          <TextLink href="/transport-handicap-et-seniors">Transport en fauteuil roulant</TextLink>
          <TextLink href="/flotte">Voir la flotte</TextLink>
        </p>
      </div>
      <figure className="begin-seats">
        <Photo name="sprinter-interieur" sizes="(max-width: 1023px) 62vw, 26vw" className="aspect-[4/5]" />
        <figcaption className="small text-granit">À bord du Sprinter, sièges en cuir noir matelassé.</figcaption>
      </figure>
    </section>
  );
}
