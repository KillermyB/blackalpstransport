import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { RidgeTimeline } from "@/components/story/ridge-timeline";
import { Photo } from "@/components/ui/photo";

export const metadata: Metadata = {
  title: "Notre histoire, de père en fille",
  description:
    "Le père d’Emi a plus de vingt ans de métier dans le transport. En 2026, sa fille a repris l’entreprise familiale, à Granges en Valais.",
  alternates: { canonical: "/notre-histoire" },
};

const textLink = "underline decoration-encre/35 underline-offset-4 transition-colors duration-200 hover:decoration-encre";

export default function StoryPage() {
  return (
    <>
      <PageHero
        title="J’ai grandi entourée de voitures"
        lead={
          <p>
            Je m’appelle Emi. En 2026, j’ai repris l’entreprise de transport de mon père et je lui ai donné un nouveau
            nom&nbsp;: Black Alps Transport.
          </p>
        }
        photo="emi"
        focus="50% 58%"
      />

      <section className="bg-neige">
        <div className="wrap section-y grid gap-y-10 lg:grid-cols-12 lg:items-center lg:gap-x-12">
          <Photo
            name="v-automne-profil"
            focus="50% 78%"
            sizes="(max-width: 1023px) 100vw, 42vw"
            className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:col-span-5 lg:aspect-[3/4]"
          />
          <div data-reveal className="lg:col-span-6 lg:col-start-7">
            <h2 className="display-lg max-w-[18ch]">Mon père a plus de vingt ans de métier</h2>
            <div className="lead mt-7 max-w-[46ch] space-y-5">
              <p>
                Il travaillait déjà dans le transport quand il s’est mis à son compte, en 2014. Au fil des années, il a renouvelé la flotte avec des véhicules haut de gamme.
              </p>
              <p>
                Nous roulons aujourd’hui en Mercedes&nbsp;: Classe S, Classe V, Sprinter et Sprinter adapté au fauteuil roulant.
                Vous pouvez voir les véhicules sur la page <Link href="/flotte" className={textLink}>Flotte</Link>.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-laque text-neige">
        <div className="wrap section-y">
          <h2 className="display-lg max-w-[22ch]">Les grandes étapes de l’entreprise</h2>
          <div className="mt-14 lg:mt-10">
            <RidgeTimeline />
          </div>
        </div>
      </section>

      <section className="bg-neige">
        <div className="wrap section-y">
          <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-12">
            <div data-reveal className="lg:col-span-6 lg:self-center">
              <h2 className="display-lg max-w-[16ch]">J’ai travaillé des années à ses côtés</h2>
              <div className="lead mt-7 max-w-[46ch] space-y-5">
                <p>
                  J’ai changé le nom, mais l’entreprise reste familiale, avec les mêmes exigences&nbsp;: le sérieux, la confiance,
                  le confort, la sécurité et le respect.
                </p>
                <p>
                  Nous conduisons des voyageurs à l’aéroport, des entreprises à leurs rendez-vous, des familles, des groupes et des
                  personnes en fauteuil roulant.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-[3fr_2fr] items-end gap-4 sm:gap-6 lg:col-span-6">
              <Photo name="v-siege-vigne" sizes="(max-width: 1023px) 60vw, 30vw" className="aspect-[3/4] rounded-card" />
              <Photo name="s-console" sizes="(max-width: 1023px) 40vw, 20vw" className="aspect-[3/4] rounded-card" />
            </div>
          </div>

          <figure className="mt-20 lg:mt-32">
            <Photo
              name="sprinter-montagnes"
              focus="60% 48%"
              sizes="(max-width: 1408px) 100vw, 1280px"
              className="aspect-[4/5] rounded-card sm:aspect-[4/3]"
            />
            <figcaption className="mt-8 grid gap-4 lg:mt-10 lg:grid-cols-12 lg:gap-x-12">
              <p className="display-xl lg:col-span-9 lg:text-[clamp(2.75rem,-0.6rem+5.6vw,4.75rem)]">
                Chaque trajet compte.
                <br />
                Chaque client aussi.
              </p>
              <p className="lead text-granit lg:col-span-3 lg:self-end">C’est la phrase de la maison, pour un vol à prendre comme pour un trajet en fauteuil roulant.</p>
            </figcaption>
          </figure>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
