import { ButtonLink } from "@/components/ui/button";
import type { Vehicle } from "@/lib/fleet";
import { bookingHref, details, typo, withArticle } from "./details";
import { Gallery } from "./gallery";
import "./fleet-page.css";

const surfaces = {
  neige: "bg-neige text-encre",
  givre: "bg-givre text-encre",
  laque: "bg-laque text-neige",
} as const;

export function VehicleSection({ vehicle, surface }: { vehicle: Vehicle; surface: keyof typeof surfaces }) {
  const dark = surface === "laque";
  const line = dark ? "border-neige/15" : "border-encre/15";
  const quiet = dark ? "text-brume" : "text-granit";
  const d = details[vehicle.id];
  return (
    <section id={vehicle.id} aria-labelledby={`${vehicle.id}-titre`} className={`section-y scroll-mt-20 ${surfaces[surface]}`}>
      <div data-reveal className="wrap grid gap-x-16 gap-y-8 pb-10 lg:grid-cols-[1.1fr_1fr] lg:pb-14">
        <div>
          <h2 id={`${vehicle.id}-titre`} className="display-lg">{vehicle.name}</h2>
          <p className={`lead mt-3 max-w-[34ch] ${dark ? "text-neige/80" : "text-granit"}`}>{typo(vehicle.tagline)}</p>
        </div>
        <div>
          <p className="max-w-[54ch]">{typo(vehicle.description)}</p>
          <dl className={`mt-6 border-b ${line}`}>
            {[
              ["Passagers", d.passengers],
              ["Fauteuil roulant", d.wheelchair],
              ["Idéal pour", d.idealFor],
            ]
              .filter(([k]) => k !== "Fauteuil roulant" || vehicle.id === "pmr")
              .map(([k, v]) => (
                <div key={k} className={`grid grid-cols-[7.75rem_1fr] sm:grid-cols-[9.5rem_1fr] gap-4 border-t py-3 ${line}`}>
                  <dt className={quiet}>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          <ButtonLink href={bookingHref(vehicle.id)} variant={dark ? "snow" : "black"} className="mt-7">
            Réserver {withArticle[vehicle.id]}
          </ButtonLink>
        </div>
      </div>
      <Gallery photos={vehicle.photos} label={vehicle.name} dark={dark} />
    </section>
  );
}
