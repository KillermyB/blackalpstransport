import { ArrowRight } from "lucide-react";
import Link from "@/components/ui/link";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import type { PhotoName } from "@/lib/media";
import { servicesIn, type services } from "@/lib/site";
import "./services.css";

const photos: Record<(typeof services)[number]["href"], { name: PhotoName; focus?: string; sizes: string }> = {
  "/voyage-et-loisirs": { name: "v-aeroport-sion", focus: "50% var(--focus-y)", sizes: "(max-width: 767px) 100vw, 28vw" },
  "/business-et-vip": { name: "s-aviation", focus: "45% 64%", sizes: "(max-width: 767px) 50vw, 38vw" },
  "/transport-handicap-et-seniors": { name: "pmr-rampe", focus: "45% 62%", sizes: "(max-width: 767px) 50vw, 28vw" },
  "/transport-sur-mesure": { name: "sprinter-soir", focus: "40% 62%", sizes: "(max-width: 767px) 100vw, 21vw" },
};

/**
 * Sommaire des services : quatre grands titres et quatre formats de photo qui s'emboîtent
 * en quinconce. Un lien par service, sans JavaScript. Au survol ou au clavier, un trait part
 * du titre et rejoint sa photo, comme un trajet.
 */
export function Services({ lang }: { lang: Lang }) {
  return (
    <section aria-labelledby="services-titre" className="services overflow-x-clip bg-neige">
      <div className="wrap py-[clamp(4rem,7vw,6.75rem)]">
        <h2 id="services-titre" data-reveal className="display-md max-w-[30ch] text-granit">
          {pick(lang)("Nos services de\u00A0transport avec\u00A0chauffeur", "Our chauffeur\u00A0services")}
        </h2>
        <ul className="svc-list">
          {servicesIn(lang).map((s) => (
            <li key={s.href}>
              <Link href={s.href} className="svc">
                <Photo lang={lang} {...photos[s.href]} alt="" quality={82} className="svc-photo" />
                <span className="svc-text">
                  <span data-reveal className="svc-title">{s.label}</span>
                  <span className="svc-short">
                    {s.short.slice(0, s.short.lastIndexOf(" ") + 1)}
                    {/* La flèche reste avec le dernier mot. */}
                    <span className="whitespace-nowrap">
                      {s.short.slice(s.short.lastIndexOf(" ") + 1)}
                      <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="svc-arrow" />
                    </span>
                  </span>
                </span>
                <span className="svc-trace" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
