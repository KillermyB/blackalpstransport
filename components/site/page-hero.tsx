import type { ReactNode } from "react";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";

/** Ouverture des pages intérieures : texte à gauche, photo pleine hauteur à droite. */
export function PageHero({
  title, lead, photo, focus, children,
}: { title: string; lead: ReactNode; photo?: PhotoName; focus?: string; children?: ReactNode }) {
  if (!photo) {
    return (
      <section className="bg-laque text-neige">
        <div className="wrap pb-16 pt-36 lg:pb-20 lg:pt-44">
          <h1 className="display-xl max-w-[18ch]">{title}</h1>
          <div className="lead mt-6 max-w-[52ch] text-neige/80">{lead}</div>
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
      </section>
    );
  }
  return (
    <section className="relative bg-laque text-neige lg:min-h-[min(100svh,54rem)]">
      <div className="wrap grid lg:min-h-[min(100svh,54rem)] lg:grid-cols-2 lg:items-end">
        <div className="pb-12 pt-32 lg:pb-20 lg:pr-12 lg:pt-40">
          <h1 className="display-xl max-w-[15ch]">{title}</h1>
          <div className="lead mt-6 max-w-[44ch] text-neige/80">{lead}</div>
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </div>
      </div>
      <Photo
        name={photo}
        focus={focus}
        priority
        quality={82}
        sizes="(max-width: 1023px) 100vw, 50vw"
        className="aspect-[4/5] sm:aspect-[4/3] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-1/2"
      />
    </section>
  );
}
