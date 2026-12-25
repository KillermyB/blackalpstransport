import { Photo } from "@/components/ui/photo";

/** L'intérieur de la Classe S, bord à bord : la place du passager d'abord. */
export function Interior() {
  return (
    <section className="bg-laque text-neige">
      <div className="grid gap-2 lg:grid-cols-12 lg:grid-rows-[1fr_auto]">
        <Photo
          name="s-interieur-arriere"
          sizes="(max-width: 1023px) 100vw, 58vw"
          className="aspect-[4/5] sm:aspect-square lg:col-span-7 lg:row-span-2 lg:aspect-auto lg:min-h-[60rem]"
          focus="50% 58%"
        />
        <div className="px-[clamp(1.25rem,4vw,4rem)] py-14 lg:col-span-5 lg:self-center lg:py-16">
          <h2 className="display-lg max-w-[13ch]" data-reveal>Travailler ou se reposer</h2>
          <p className="lead mt-6 max-w-[36ch] text-neige/85">
            Sièges en cuir clair et écrans à l’arrière de la Classe&nbsp;S. Relisez un dossier, passez un appel, ou fermez les yeux jusqu’à
            l’arrivée.
          </p>
          <p className="mt-6 max-w-[38ch] text-brume">Vos conversations, vos invités et vos déplacements restent confidentiels.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:col-span-5">
          <Photo name="s-console" sizes="(max-width: 1023px) 50vw, 21vw" className="aspect-[9/16] sm:aspect-[3/4] lg:aspect-[9/16]" focus="50% 60%" />
          <Photo name="s-volant" sizes="(max-width: 1023px) 50vw, 21vw" className="aspect-[9/16] sm:aspect-[3/4] lg:aspect-[9/16]" focus="50% 60%" />
        </div>
      </div>
    </section>
  );
}
