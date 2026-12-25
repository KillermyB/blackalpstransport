import { Photo } from "@/components/ui/photo";

/** La porte latérale : la photo remonte dans le noir de la section précédente. */
export function SideDoor() {
  return (
    <section className="bg-neige">
      <div className="lg:grid lg:grid-cols-[46vw_1fr] lg:gap-x-[clamp(2.5rem,5vw,6rem)] lg:pb-[clamp(4.5rem,9vw,8.5rem)]">
        <figure className="lg:-mt-28">
          <Photo
            name="pmr-lateral"
            sizes="(max-width: 1023px) 100vw, 46vw"
            className="aspect-[4/5] sm:aspect-[5/4] lg:aspect-[4/5] lg:rounded-r-card"
            focus="62% 62%"
          />
          <figcaption className="small px-[clamp(1.25rem,4vw,4rem)] pt-3 text-granit">
            Porte latérale du Sprinter adapté, fauteuil roulant à bord et marchepied au sol.
          </figcaption>
        </figure>
        <div className="wrap flex flex-col gap-12 pb-20 pt-14 lg:max-w-none lg:justify-between lg:pb-10 lg:pl-0 lg:pt-24">
          <h2 className="access-time -ml-[0.04em]">
            <span className="block">Prenez </span>
            <span className="block">le temps </span>
            <span className="block">qu’il vous faut</span>
          </h2>
          <div data-reveal className="max-w-[40ch]">
            <p className="text-[1.375rem] leading-snug">Pour monter et pour vous installer. Dites-nous l’aide dont vous avez besoin, nous la prévoyons avec vous.</p>
            <h3 className="mt-8 font-medium">Sur le côté, par la porte avec marchepied</h3>
            <p className="mt-2 text-encre/85">
              Pour les personnes qui marchent, avec ou sans aide, et pour celles qui les accompagnent. Le marchepied rend la montée
              moins haute.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
