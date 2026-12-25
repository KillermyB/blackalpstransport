"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Photo } from "@/components/ui/photo";
import type { PhotoName } from "@/lib/media";
import { services } from "@/lib/site";

const photos: Record<(typeof services)[number]["href"], { name: PhotoName; focus?: string }> = {
  "/voyage-et-loisirs": { name: "v-aeroport-sion" },
  "/business-et-vip": { name: "s-aviation", focus: "45% 70%" },
  "/transport-handicap-et-seniors": { name: "pmr-lateral" },
  "/transport-sur-mesure": { name: "sprinter-soir" },
};

/**
 * Index des services. Un seul balisage : sur téléphone, chaque ligne a sa photo ;
 * sur ordinateur, les photos se superposent à droite et la ligne active montre la sienne.
 */
export function Services() {
  const [active, setActive] = useState(0);
  return (
    <section aria-labelledby="services-titre" className="bg-neige">
      <div className="wrap section-y">
        <div className="relative lg:flex lg:min-h-[min(46rem,54vw)] lg:flex-col lg:justify-between lg:gap-16">
          <h2 id="services-titre" data-reveal className="display-md max-w-[24ch] text-granit lg:w-[54%]">
            Nos services de transport avec chauffeur
          </h2>
          <ul className="mt-8 border-b border-encre/15 md:grid md:grid-cols-2 md:gap-x-8 md:border-b-0 lg:mt-0 lg:block lg:w-[54%] lg:border-b">
            {services.map((s, i) => {
              const on = active === i;
              return (
                <li key={s.href} className="border-t border-encre/15">
                  <Link
                    href={s.href}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
                    onFocus={() => setActive(i)}
                    className="grid grid-cols-[38%_1fr] items-center gap-5 py-5 lg:grid-cols-[1fr_auto] lg:gap-8 lg:py-7"
                  >
                    <Photo
                      {...photos[s.href]}
                      alt=""
                      sizes="(max-width: 767px) 38vw, (max-width: 1023px) 20vw, 40vw"
                      className={`aspect-[3/4] rounded-card transition-opacity duration-300 ease-route lg:pointer-events-none lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[40%] ${
                        on ? "lg:opacity-100" : "lg:opacity-0"
                      }`}
                    />
                    <span className="block">
                      <span className={`display-md block hyphens-none transition-colors duration-200 lg:text-[clamp(2rem,1rem+2.1vw,3.125rem)] lg:font-[340] lg:leading-[1.1] lg:tracking-[-0.02em] ${on ? "text-encre" : "lg:text-granit"}`}>
                        {s.label}
                      </span>
                      <span className="mt-2 block text-granit">{s.short}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      size={20}
                      strokeWidth={1.5}
                      className={`hidden transition-[opacity,transform] duration-200 ease-route lg:block ${on ? "opacity-100" : "-translate-x-2 opacity-0"}`}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
