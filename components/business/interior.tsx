import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";

/** La place du passager : une photo nette, une phrase. */
export function Interior({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section className="bg-laque text-neige">
      <div className="wrap cabin">
        <Photo lang={lang} name="s-interieur-arriere" sizes="(max-width: 1023px) 94vw, 56vw" className="cabin-frame rounded-card" focus="50% 58%" />
        <div className="cabin-text">
          <h2 className="display-xl" data-reveal>{t("Travailler ou se\u00A0reposer", "Work or\u00A0rest")}</h2>
          <p className="lead mt-6 max-w-[30ch] text-neige/80">{t("Ce que vous dites à bord ne regarde que\u00A0vous.", "What you say on board stays on\u00A0board.")}</p>
        </div>
      </div>
    </section>
  );
}
