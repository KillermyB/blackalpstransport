import type { ReactNode } from "react";
import { TextLink } from "@/components/service/text-link";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import { photo, type PhotoName } from "@/lib/media";
import { bookingHref, details, newClasseS, typo, withArticle } from "./details";
import { StarryCeiling } from "./starry-ceiling";
import "./vehicles.css";

const Title = ({ id, className = "" }: { id: VehicleId; className?: string }) => (
  <h2 id={`${id}-titre`} className={`display-xl ${className}`}>{vehicleById(id).name}</h2>
);

function Facts({ id, dark = false, className = "" }: { id: VehicleId; dark?: boolean; className?: string }) {
  const line = dark ? "border-neige/15" : "border-encre/15";
  return (
    <dl className={`border-b ${line} ${className}`}>
      {[["Passagers", details[id].passengers], ["Idéal pour", details[id].idealFor]].map(([k, v]) => (
        <div key={k} className={`grid grid-cols-[6.75rem_1fr] gap-4 border-t py-3 ${line}`}>
          <dt className={dark ? "text-brume" : "text-granit"}>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const Book = ({ id, dark = false }: { id: VehicleId; dark?: boolean }) => (
  <ButtonLink href={bookingHref(id)} variant={dark ? "snow" : "black"}>Réserver {withArticle[id]}</ButtonLink>
);

/** Bande de photos à la même hauteur, sans recadrage ; elle se fait glisser sur téléphone. */
function Strip({ photos, label, className = "" }: { photos: PhotoName[]; label: string; className?: string }) {
  return (
    <div role="group" aria-label={`Photos\u00A0: ${label}`} className={`strip ${className}`}>
      {photos.map((name) => {
        const { width, height } = photo(name);
        return (
          <div key={name} className="strip-item" style={{ "--ratio": width / height } as React.CSSProperties}>
            <Photo name={name} quality={82} sizes="(max-width: 767px) 75vw, 32vw" className="h-full w-full rounded-card" />
          </div>
        );
      })}
    </div>
  );
}

/** Classe S : la berline de face, de dos, et ce que l'on voit une fois assis. */
export function ClasseS() {
  const v = vehicleById("classe-s");
  return (
    <section id="classe-s" aria-labelledby="classe-s-titre" className="scroll-mt-20 bg-neige">
      <div className="section-y">
        <div data-reveal className="wrap grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Title id="classe-s" />
            <p className="lead mt-4 max-w-[34ch] text-granit">{typo(v.tagline)}</p>
          </div>
          <div className="lg:col-span-5">
            <p className="display-md">{newClasseS.model}</p>
            <p className="mt-2 max-w-[50ch]">{newClasseS.claim} {typo(v.description)}</p>
          </div>
        </div>
        <Strip photos={["s-face", "s-interieur-arriere", "s-volant", "s-route"]} label={v.name} className="mt-9 lg:mt-14" />
        <div className="wrap mt-8 flex flex-col items-start gap-7 lg:mt-10 lg:flex-row lg:items-center lg:justify-between">
          <Facts id="classe-s" className="w-full max-w-[40rem]" />
          <Book id="classe-s" />
        </div>
      </div>
    </section>
  );
}

/** Classe V : l'habitacle et son plafond étoilé, que le visiteur allume lui-même. */
export function ClasseV() {
  const v = vehicleById("classe-v");
  return (
    <section id="classe-v" aria-labelledby="classe-v-titre" className="van scroll-mt-20 bg-laque text-neige">
      <StarryCeiling className="van-open" />
      <div className="van-text">
        <Title id="classe-v" />
        <p className="lead mt-4 max-w-[30ch] text-neige/80">{typo(v.tagline)}</p>
        <p className="mt-6 max-w-[44ch] text-neige/80">{typo(v.description)}</p>
        <Facts id="classe-v" dark className="mt-7" />
        <div className="mt-8"><Book id="classe-v" dark /></div>
      </div>
      <Photo name="v-hiver" quality={82} focus="42% 62%" sizes="(max-width: 1023px) 92vw, 55vw" className="van-snow rounded-card" />
      <div className="van-pair">
        <Photo name="v-ciel-bleu" quality={82} focus="58% 50%" sizes="(max-width: 1023px) 62vw, 35vw" className="aspect-[3/4] rounded-card" />
        <Photo name="v-interieur-clair" quality={82} sizes="(max-width: 1023px) 46vw, 26vw" className="aspect-[3/4] rounded-card" />
      </div>
      <Photo name="v-automne-face" quality={82} focus="50% 78%" sizes="(max-width: 1023px) 92vw, 54vw" className="van-face rounded-card" />
    </section>
  );
}

/** Sprinter : la route sur toute la largeur, puis l'intérieur posé à cheval sur la photo. */
export function Sprinter() {
  const v = vehicleById("sprinter");
  return (
    <section id="sprinter" aria-labelledby="sprinter-titre" className="scroll-mt-20 bg-neige">
      <Photo name="sprinter-prairie" quality={82} focus="50% 62%" sizes="100vw" className="aspect-[4/3] max-h-[82svh] w-full md:aspect-[2/1]" />
      <div className="wrap grid gap-x-12 pb-14 md:grid-cols-12 lg:pb-20">
        <Photo
          name="sprinter-interieur"
          quality={82}
          sizes="(max-width: 1023px) 60vw, 38vw"
          className="relative -mt-12 aspect-[3/4] w-[62%] rounded-card outline-8 outline-neige sm:-mt-28 sm:w-[46%] md:col-span-5 md:w-full lg:-mt-52"
        />
        <div className="mt-8 md:col-span-7 lg:mt-14">
          <Title id="sprinter" />
          <p className="lead mt-4 max-w-[34ch] text-granit">{typo(v.tagline)}</p>
          <p className="mt-6 max-w-[52ch]">{typo(v.description)}</p>
          <Facts id="sprinter" className="mt-7" />
          <div className="mt-8"><Book id="sprinter" /></div>
        </div>
      </div>
      <Strip photos={["sprinter-coteaux", "sprinter-foret", "sprinter-montagnes"]} label={v.name} className="pb-[clamp(4.5rem,9vw,8.5rem)]" />
    </section>
  );
}

function Access({ name, title, children, focus }: { name: PhotoName; title: string; children: ReactNode; focus?: string }) {
  return (
    <figure>
      <Photo name={name} quality={82} focus={focus} sizes="(max-width: 767px) 100vw, 50vw" className="aspect-[4/5]" />
      <figcaption className="edge-pad pt-6">
        <strong className="display-md block">{title}</strong>
        <span className="mt-2 block max-w-[42ch] text-granit">{children}</span>
      </figcaption>
    </figure>
  );
}

/** Sprinter adapté : les deux façons de monter à bord, côte à côte et bord à bord. */
export function Adapted() {
  const v = vehicleById("pmr");
  return (
    <section id="pmr" aria-labelledby="pmr-titre" className="scroll-mt-20 bg-givre">
      <div data-reveal className="wrap grid gap-x-12 gap-y-7 pt-[clamp(4.5rem,9vw,8.5rem)] lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <Title id="pmr" />
          <p className="lead mt-4 max-w-[34ch] text-granit">{typo(v.tagline)}</p>
        </div>
        <Facts id="pmr" className="lg:col-span-5" />
      </div>
      <div className="mt-10 grid gap-x-1 gap-y-12 md:grid-cols-2 lg:mt-14">
        <Access name="pmr-rampe" title="À l’arrière, la plateforme" focus="50% 58%">
          Homologuée pour fauteuil roulant, elle descend jusqu’au sol.
        </Access>
        <Access name="pmr-lateral" title="Sur le côté, le marchepied" focus="50% 60%">
          Pour les personnes qui marchent, par la porte latérale.
        </Access>
      </div>
      <div className="wrap flex flex-wrap items-center gap-x-8 gap-y-3 pb-[clamp(4.5rem,9vw,8.5rem)] pt-10">
        <Book id="pmr" />
        <TextLink href="/transport-handicap-et-seniors">Le transport en fauteuil roulant</TextLink>
      </div>
    </section>
  );
}
