import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import "./contact.css";

/** Entre l'ouverture et la carte, sans quitter la nuit : la photo sort du noir et y retourne. */
export function Granges({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section className="granges bg-laque text-neige">
      <Photo lang={lang} name="v-montagnes" focus="50% 64%" sizes="(max-width: 1023px) 100vw, 68vw" className="granges-photo" />
      <div className="wrap granges-words">
        <div data-reveal>
          <h2 className="display-lg">{t("Nous sommes", "We are based")} <br className="max-sm:hidden" />{t("à\u00A0Granges", "in\u00A0Granges")}</h2>
          <p className="mt-5 max-w-[34ch] text-neige/80">
            {t(
              "Dans la plaine du Rhône, entre Sierre et Sion. Nous roulons dans toute la Suisse et à\u00A0l’étranger.",
              "On the floor of the Rhône valley, between Sierre and Sion. We drive all over Switzerland and\u00A0abroad.",
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
