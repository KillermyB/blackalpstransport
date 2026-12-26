import { Photo } from "@/components/ui/photo";
import "./story.css";

/** Couverture : Emi en grand à droite, le titre traverse la page et finit sur la route. */
export function Cover() {
  return (
    <section className="cover relative isolate flex flex-col justify-end overflow-hidden bg-laque text-neige">
      <div className="cover-photo relative -z-10 overflow-hidden lg:absolute lg:inset-y-0 lg:right-0 lg:w-[62%]">
        <Photo
          name="emi"
          priority
          quality={82}
          sizes="(max-width: 1023px) 130vw, 75vw"
          className="cover-portrait"
        />
        <div aria-hidden className="cover-shade absolute inset-0" />
      </div>
      <div className="wrap -mt-[30vw] flex flex-col pb-14 sm:-mt-56 lg:mt-0 lg:pb-14">
        <h1 className="cover-title lg:order-2 lg:mt-14">
          J’ai grandi <br />
          entourée <br className="lg:hidden" />
          de voitures
        </h1>
        <p className="display-md mt-7 max-w-[25ch] text-balance text-neige/90 sm:max-w-[34ch] lg:mt-0 lg:w-[34%] xl:w-[min(34%,27rem)] lg:max-xl:text-[1.25rem] lg:max-w-none">
          Je m’appelle Emi. En 2026, j’ai repris l’entreprise de transport de mon père et je lui ai donné un nouveau nom&nbsp;: <span className="xs:whitespace-nowrap">Black Alps Transport.</span>
        </p>
      </div>
    </section>
  );
}
