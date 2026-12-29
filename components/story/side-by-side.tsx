import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";

/** « À ses côtés » : le poste de conduite et le siège passager, l'un contre l'autre. */
export function SideBySide({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="cotes-titre" className="relative bg-laque text-neige">
      <div className="wrap pb-20 pt-20 lg:grid lg:grid-cols-12 lg:gap-x-12 lg:pb-32 lg:pt-20">
        <h2 id="cotes-titre" className="display-xl lg:col-span-12 lg:text-[min(5.6vw,5.25rem)]">
          {t("J’ai travaillé des années", "I worked for years")}{" "}
          <span className="lg:block lg:pl-[calc((100%+3rem)/3)]">{t("à ses côtés", "at his side")}</span>
        </h2>
        <div className="mt-10 grid grid-cols-2 gap-2 sm:gap-4 lg:order-2 lg:col-span-8 lg:col-start-5 lg:mt-12">
          <figure>
            <Photo lang={lang} name="s-volant" focus="30% 62%" sizes="(max-width: 1023px) 50vw, 31vw" className="aspect-[3/4.4] rounded-card lg:aspect-[3/3.9]" />
          </figure>
          <figure>
            <Photo lang={lang} name="v-siege-vigne" focus="62% 45%" sizes="(max-width: 1023px) 58vw, 33vw" className="aspect-[3/4.4] rounded-card lg:aspect-[3/3.9]" />
          </figure>
        </div>
        <div data-reveal className="mt-10 max-w-[38ch] space-y-5 lg:order-1 lg:col-span-4 lg:mb-9 lg:mt-12 lg:self-end">
          <p className="lead lg:display-md lg:text-balance">
            {t(
              "Le nom a changé, pas les exigences\u00A0: sérieux, confiance, confort, sécurité et\u00A0respect.",
              "The name has changed, the standards have not: reliability, trust, comfort, safety and\u00A0respect.",
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
