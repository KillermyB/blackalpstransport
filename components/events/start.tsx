import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";

export function StartProject() {
  return (
    <section className="bg-neige">
      <div className="wrap section-y grid gap-x-16 gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="display-lg max-w-[19ch]" data-reveal>Une date et un nombre de personnes suffisent pour commencer</h2>
          <p className="lead mt-6 max-w-[44ch]">
            Particuliers, associations ou entreprises&nbsp;: décrivez votre projet, même si tout n’est pas encore décidé.
          </p>
          <p className="mt-4 flex flex-col items-start">
            <TextLink href="/business-et-vip">Chauffeur pour entreprises</TextLink>
            <TextLink href="/transport-handicap-et-seniors">Transport en fauteuil roulant</TextLink>
            <TextLink href="/flotte">Voir la flotte</TextLink>
          </p>
        </div>
        <div className="grid grid-cols-[2fr_3fr] items-end gap-2 lg:col-span-12 lg:-mt-52 lg:grid-cols-12">
          <Photo name="sprinter-interieur" sizes="(max-width: 1023px) 40vw, 30vw" className="aspect-[3/4] rounded-card lg:col-span-4 lg:col-start-3 lg:aspect-[4/5]" />
          <Photo name="sprinter-soir" sizes="(max-width: 1023px) 60vw, 48vw" className="aspect-[3/4] rounded-card lg:col-span-6 lg:aspect-[5/6]" focus="45% 60%" />
        </div>
      </div>
    </section>
  );
}
