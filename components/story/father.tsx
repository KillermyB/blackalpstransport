import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import "./story.css";

/** Le père : la même nuit que la couverture. La photo tient le bord gauche et se fond dans le noir partout ailleurs. */
export function Father({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="pere-titre" className="bleed-frame bg-laque text-neige">
      <div className="flex flex-col-reverse pb-6 lg:grid lg:grid-cols-12 lg:pb-14">
        <figure className="lg:col-span-7">
          <Photo lang={lang}
            name="v-fleurs"
            focus="50% 62%"
            sizes="(max-width: 1023px) 100vw, 59vw"
            className="father-photo"
          />
        </figure>
        <div className="flex flex-col bleed-text gap-8 pb-6 pt-10 lg:col-span-5 lg:justify-center lg:gap-10 lg:py-24 lg:pl-[clamp(1rem,2vw,3rem)]!">
          <h2 id="pere-titre" className="display-lg max-w-[13ch] lg:text-[clamp(2.5rem,4.1vw,4.25rem)]">{t("Mon père a plus de vingt ans de métier", "My father has over twenty years’ experience")}</h2>
          <div data-reveal className="max-w-[38ch] text-neige/80">
            <p>
              {t(
                "Il travaillait déjà dans le transport avant d’ouvrir son entreprise. Au fil des ans, sa flotte est montée en\u00A0gamme.",
                "He was already working in transport before he started his own business. Over the years, his fleet moved up to\u00A0premium.",
              )}
            </p>
            <TextLink href="/flotte" className="mt-4 text-neige">{t("Voir la flotte", "See the fleet")}</TextLink>
          </div>
        </div>
      </div>
    </section>
  );
}
