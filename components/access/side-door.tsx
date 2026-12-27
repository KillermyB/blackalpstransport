import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";

/** L'autre façon de monter à bord : la porte latérale, dans le même noir que la plateforme. */
export function SideDoor({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section className="bg-laque text-neige">
      <div className="lg:grid lg:grid-cols-[calc(50vw+1.5rem)_1fr] lg:items-center xl:grid-cols-[calc(50vw+2.5rem)_1fr]">
        <Photo lang={lang}
          name="pmr-lateral"
          sizes="(max-width: 1023px) 100vw, 52vw"
          className="access-door aspect-[8/9] sm:aspect-[4/3] short:max-lg:aspect-[2/1] lg:aspect-auto"
          imgClassName="max-lg:object-[50%_96%]!"
          focus="50% 70%"
        />
        <div className="wrap relative pb-16 lg:pb-0 lg:max-w-none lg:pl-0">
          <h2 className="display-xl">
            <span className="block">{t("Prenez", "Take all")} </span>
            <span className="block">{t("le temps", "the time")} </span>
            <span className="block">{t("qu’il vous faut", "you need")}</span>
          </h2>
          <p data-reveal className="lead mt-6 max-w-[36ch] text-neige/80 lg:mt-8">
            {t("Si vous marchez, montez par la porte latérale\u00A0: elle a un\u00A0marchepied.", "If you can walk, use the side door: it has a\u00A0step.")}
          </p>
        </div>
      </div>
    </section>
  );
}
