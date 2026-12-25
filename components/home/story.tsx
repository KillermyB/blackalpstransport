import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";

export function Story() {
  return (
    <section aria-labelledby="histoire-titre" className="bg-givre">
      <div className="lg:grid lg:grid-cols-2">
        <Photo
          name="emi"
          focus="50% 70%"
          quality={82}
          sizes="(max-width: 1023px) 100vw, 50vw"
          className="aspect-[4/5] sm:aspect-square lg:aspect-auto lg:min-h-[min(62vw,60rem)]"
        />
        <div data-reveal className="flex max-w-[44rem] flex-col justify-between gap-12 px-[clamp(1.25rem,4vw,4rem)] py-14 lg:gap-16 lg:py-24 lg:pl-[clamp(3rem,6vw,6rem)]">
          <blockquote className="display-lg">
            <p>«&nbsp;Chaque trajet compte. Chaque client aussi.&nbsp;»</p>
          </blockquote>
          <div className="max-w-[50ch]">
            <h2 id="histoire-titre" className="display-md">Une entreprise familiale, de père en fille</h2>
            <p className="mt-4">
              En 2026, Emi a repris l’entreprise de transport de son père et lui a donné le nom de Black Alps Transport.
            </p>
            <p className="mt-4">
              Son père a plus de vingt ans de métier. Il s’était mis à son compte en 2014.
            </p>
            <ButtonLink href="/notre-histoire" variant="outline" className="mt-7">Lire notre histoire</ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
