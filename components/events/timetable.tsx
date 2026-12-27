import { pick, type Lang } from "@/lib/i18n";
import { Composer } from "./composer";

/** La feuille de route de la journée, que le visiteur compose lui-même. */
export function Timetable({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section data-own-actions aria-labelledby="horaire" className="bg-neige">
      <div className="wrap section-y">
        <div className="timetable">
          <h2 id="horaire" className="display-lg">{t("Composez votre horaire", "Build your schedule")}</h2>
          <Composer />
        </div>
      </div>
    </section>
  );
}
