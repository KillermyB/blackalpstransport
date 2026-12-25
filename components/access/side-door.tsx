import { Photo } from "@/components/ui/photo";

/** La porte latérale : la photo remonte dans le noir de la section précédente. */
export function SideDoor() {
  return (
    <section className="bg-neige">
      <div className="lg:grid lg:grid-cols-[46vw_1fr] lg:gap-x-[clamp(2.5rem,5vw,6rem)] lg:pb-[clamp(4.5rem,9vw,8.5rem)]">
        <div className="lg:-mt-28">
          <Photo
            name="pmr-lateral"
            sizes="(max-width: 1023px) 100vw, 46vw"
            className="aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5] lg:rounded-r-card"
            focus="62% 62%"
          />
        </div>
        <div className="wrap flex flex-col gap-12 pb-20 pt-14 lg:max-w-none lg:justify-between lg:pb-10 lg:pl-0 lg:pt-24">
          <h2 className="access-time -ml-[0.04em]">
            <span className="block">Prenez </span>
            <span className="block">le temps </span>
            <span className="block">qu’il vous faut</span>
          </h2>
          <p data-reveal className="lead max-w-[36ch]">
            Pour les personnes qui marchent, la porte latérale a un marchepied. Dites-nous l’aide dont vous avez besoin.
          </p>
        </div>
      </div>
    </section>
  );
}
