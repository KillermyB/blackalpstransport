import { Photo } from "@/components/ui/photo";

/** L'autre façon de monter à bord : la porte latérale, dans le même noir que la plateforme. */
export function SideDoor() {
  return (
    <section className="bg-laque text-neige">
      <div className="lg:grid lg:grid-cols-[48vw_1fr] min-[72rem]:grid-cols-[52vw_1fr] lg:items-center lg:gap-x-[clamp(1.5rem,3vw,3rem)]">
        <Photo
          name="pmr-lateral"
          sizes="(max-width: 1023px) 100vw, 52vw"
          className="access-door aspect-[8/9] sm:aspect-[4/3] short:max-lg:aspect-[2/1] lg:aspect-auto"
          imgClassName="max-lg:object-[50%_96%]!"
          focus="50% 70%"
        />
        <div className="wrap relative pb-16 lg:pb-0 lg:max-w-none lg:pl-0">
          <h2 className="display-xl">
            <span className="block">Prenez </span>
            <span className="block">le temps </span>
            <span className="block">qu’il vous faut</span>
          </h2>
          <p data-reveal className="lead mt-6 max-w-[36ch] text-neige/80 lg:mt-8">
            Pour les personnes qui marchent, la porte latérale a un marchepied. <span className="whitespace-nowrap">Dites-nous</span> comment vous montez à bord.
          </p>
        </div>
      </div>
    </section>
  );
}
