import { Photo } from "@/components/ui/photo";

/** « À ses côtés » : le poste de conduite et le siège passager, l'un contre l'autre. */
export function SideBySide() {
  return (
    <section aria-labelledby="cotes-titre" className="bg-laque text-neige">
      <div className="wrap pb-20 pt-20 lg:grid lg:grid-cols-12 lg:gap-x-12 lg:pb-32 lg:pt-20">
        <h2 id="cotes-titre" className="display-xl lg:col-span-12 lg:text-[min(5.6vw,5.25rem)]">
          J’ai travaillé des années{" "}
          <span className="lg:block lg:pl-[calc((100%+3rem)/3)]">à ses côtés</span>
        </h2>
        <div className="-mx-[clamp(1.25rem,4vw,4rem)] mt-10 grid grid-cols-2 gap-1 lg:order-2 lg:col-span-8 lg:col-start-5 lg:mx-0 lg:mt-12">
          <figure>
            <Photo name="s-volant" focus="30% 62%" sizes="(max-width: 1023px) 50vw, 31vw" className="aspect-[3/4.4] lg:aspect-[3/3.9]" />
            <figcaption className="small pl-[clamp(1.25rem,4vw,4rem)] pr-3 pt-3 text-brume lg:pl-0">Côté conducteur, Classe&nbsp;S.</figcaption>
          </figure>
          <figure>
            <Photo name="v-siege-vigne" focus="62% 45%" sizes="(max-width: 1023px) 58vw, 36vw" className="aspect-[3/4.4] lg:aspect-[3/3.9]" />
            <figcaption className="small px-3 pt-3 text-brume lg:pl-0">Côté passager, Classe&nbsp;V.</figcaption>
          </figure>
        </div>
        <div data-reveal className="mt-10 max-w-[38ch] space-y-5 lg:order-1 lg:col-span-4 lg:mb-9 lg:mt-12 lg:self-end">
          <p className="lead lg:display-md lg:text-balance">
            J’ai changé le nom, mais l’entreprise reste familiale, avec les mêmes exigences&nbsp;: le sérieux, la
            confiance, le confort, la sécurité et&nbsp;le&nbsp;respect.
          </p>
          <p className="text-neige/80">
            Nous conduisons des voyageurs à l’aéroport, des entreprises à leurs rendez-vous, des familles, des groupes et
            des personnes en fauteuil roulant.
          </p>
        </div>
      </div>
    </section>
  );
}
