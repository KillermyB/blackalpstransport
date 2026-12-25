import { TextLink } from "@/components/service/text-link";
import { fleet, type VehicleId } from "@/lib/fleet";
import { bookingHref, compared, typo } from "./details";

const line = "border-encre/20";

/** Les quatre véhicules l'un sous l'autre : le nombre de places d'abord, puis ce que chacun a de propre. */
export function Compare() {
  return (
    <section aria-labelledby="comparer-titre" id="comparer" className="scroll-mt-20 bg-neige">
      <div className="wrap section-y">
        <h2 id="comparer-titre" className="display-lg max-w-[16ch]">Comparer les quatre véhicules</h2>
        <ul className={`mt-9 border-b lg:mt-14 ${line}`}>
          {fleet.map((v) => (
            <li
              key={v.id}
              className={`grid grid-cols-[5.5rem_1fr] gap-x-4 border-t py-6 sm:grid-cols-[8rem_1fr] sm:gap-x-8 lg:grid-cols-[10rem_minmax(0,1.1fr)_minmax(0,1.5fr)_9rem] lg:items-start lg:py-8 ${line}`}
            >
              <p className="row-span-3 lg:row-span-1">
                <span className="small block text-granit">Jusqu’à</span>
                <span className="fleet-seats nums">{v.maxPassengers}</span>{" "}
                <span className="small block text-granit">passagers</span>
              </p>
              <div className="lg:pt-5">
                <h3 className="display-md">
                  <a href={`#${v.id}`} className="underline decoration-transparent underline-offset-[6px] transition-colors duration-200 hover:decoration-(--trace)">
                    {v.name}
                  </a>
                </h3>
                <p className="mt-1 text-granit">{typo(v.tagline)}</p>
              </div>
              <Points id={v.id} />
              <p className="mt-3 lg:mt-3 lg:justify-self-end">
                <TextLink href={bookingHref(v.id)}>Réserver<span className="sr-only">&nbsp;: {v.name}</span></TextLink>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const Points = ({ id }: { id: VehicleId }) => (
  <ul className="mt-4 lg:mt-0 lg:pt-5">
    {compared[id].map((point) => <li key={point} className="py-0.5">{point}</li>)}
  </ul>
);
