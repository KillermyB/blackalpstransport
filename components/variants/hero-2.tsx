import Image from "next/image";
import { HeroBooking } from "@/components/home/hero-booking";
import { ButtonLink } from "@/components/ui/button";
import { photo } from "@/lib/media";
import "./hero-2.css";

/**
 * Une page blanche, et une seule photo : elle n'existe que dans la montagne du logo.
 * La crête en facettes est un clip-path en polygone (Safari compris), voir hero-2.css.
 */
export function Hero2() {
  const p = photo("sprinter-foret");
  return (
    <section className="h2 relative flex flex-col bg-neige text-encre">
      <div className="h2-sky wrap relative z-10">
        <h1 className="h2-title">
          <span className="h2-line">Chauffeur </span><span className="h2-line">privé </span>
          <span className="h2-line">en&nbsp;Valais</span>
        </h1>
        <p className="h2-lead">Une entreprise familiale, de la berline au minibus de seize places.</p>
        <ButtonLink href="/reservation" variant="black" className="h2-cta lg:hidden">Réserver un trajet</ButtonLink>
      </div>

      <div className="h2-mountain">
        <div className="h2-frame"><div className="h2-photo">
          <Image src={p.src} alt={p.alt} fill preload fetchPriority="high" quality={82} sizes="(max-width: 1023px) 160vw, 140vw" className="object-cover" />
        </div></div>
      </div>

      <div className="h2-bar relative z-10 hidden lg:block"><div className="wrap"><HeroBooking /></div></div>
    </section>
  );
}
