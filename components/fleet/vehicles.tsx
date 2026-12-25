import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import { photo, type PhotoName } from "@/lib/media";
import { bookingHref, newClasseS, typo, withArticle } from "./details";
import { StarryCeiling } from "./starry-ceiling";
import { Zoom } from "./zoom";
import "./vehicles.css";

const Title = ({ id, className = "" }: { id: VehicleId; className?: string }) => (
  <h2 id={`${id}-titre`} className={`display-xl ${className}`}>{vehicleById(id).name}</h2>
);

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
          <div key={name} className="strip-item" style={{ "--ratio": width / height } as CSSProperties}>
            <Zoom name={name} sizes="(max-width: 767px) 75vw, 32vw" className="h-full" />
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
        <div data-reveal className="wrap flex flex-col items-start gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Title id="classe-s" />
            <p className="lead mt-4 max-w-[44ch] text-granit">{newClasseS}</p>
          </div>
          <Book id="classe-s" />
        </div>
        <Strip photos={["s-face", "s-interieur-arriere", "s-route"]} label={v.name} className="mt-9 lg:mt-14" />
      </div>
    </section>
  );
}

/** Classe V : l'habitacle et son plafond étoilé, que le visiteur allume lui-même. */
export function ClasseV() {
  return (
    <section id="classe-v" aria-labelledby="classe-v-titre" className="van scroll-mt-20 bg-laque text-neige">
      <StarryCeiling className="van-open" />
      <div className="van-text">
        <Title id="classe-v" />
        <p className="lead mt-4 max-w-[30ch] text-neige/80">{typo(vehicleById("classe-v").description)}</p>
        <div className="mt-8"><Book id="classe-v" dark /></div>
      </div>
      <Zoom name="v-interieur-clair" sizes="(max-width: 1023px) 92vw, 38vw" className="van-inside" />
      <Zoom name="v-automne-face" focus="50% 78%" sizes="(max-width: 1023px) 92vw, 54vw" className="van-face" />
    </section>
  );
}

/** Sprinter : la route sur toute la largeur, puis l'intérieur posé à cheval sur la photo. */
export function Sprinter() {
  return (
    <section id="sprinter" aria-labelledby="sprinter-titre" className="scroll-mt-20 bg-neige">
      <Zoom name="sprinter-prairie" focus="50% 62%" sizes="100vw" photoClassName="" className="aspect-[4/3] max-h-[82svh] w-full md:aspect-[2/1]" />
      <div className="wrap grid gap-x-12 pb-[clamp(4.5rem,9vw,8.5rem)] md:grid-cols-12">
        <Zoom
          name="sprinter-interieur"
          sizes="(max-width: 1023px) 60vw, 38vw"
          photoClassName="rounded-card outline-8 outline-neige"
          className="-mt-12 aspect-[3/4] w-[62%] sm:-mt-28 sm:w-[46%] md:col-span-5 md:w-full lg:-mt-52"
        />
        <div className="mt-8 md:col-span-7 lg:mt-14">
          <Title id="sprinter" />
          <p className="lead mt-4 max-w-[34ch] text-granit">Seize places et des sièges en cuir matelassé.</p>
          <div className="mt-8"><Book id="sprinter" /></div>
        </div>
      </div>
    </section>
  );
}

function Access({ name, title, focus }: { name: PhotoName; title: string; focus?: string }) {
  return (
    <figure>
      <Zoom name={name} focus={focus} sizes="(max-width: 767px) 100vw, 50vw" photoClassName="" className="aspect-[4/5]" />
      <figcaption className="edge-pad display-md pt-6">{title}</figcaption>
    </figure>
  );
}

/** Sprinter adapté : les deux façons de monter à bord, côte à côte et bord à bord. */
export function Adapted() {
  return (
    <section id="pmr" aria-labelledby="pmr-titre" className="scroll-mt-20 bg-givre">
      <div data-reveal className="wrap flex flex-col items-start gap-7 pt-[clamp(4.5rem,9vw,8.5rem)] lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Title id="pmr" />
          <p className="lead mt-4 max-w-[34ch] text-granit">{typo(vehicleById("pmr").tagline)}</p>
        </div>
        <Book id="pmr" />
      </div>
      <div className="mt-10 grid gap-x-1 gap-y-12 pb-[clamp(4.5rem,9vw,8.5rem)] md:grid-cols-2 lg:mt-14">
        <Access name="pmr-rampe" title="À l’arrière, la plateforme" focus="50% 58%" />
        <Access name="pmr-lateral" title="Sur le côté, le marchepied" focus="50% 60%" />
      </div>
    </section>
  );
}
