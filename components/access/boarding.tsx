import type { CSSProperties } from "react";
import { Again } from "@/components/access/again";
import { Lift } from "@/components/access/lift";

const steps = ["La plateforme descend jusqu’au sol.", "Vous vous y placez avec votre fauteuil.", "Elle monte au niveau du plancher."] as const;

/** Trois dessins sur une même ligne de sol : la plateforme descend, vous avancez, elle monte. */
export function Boarding() {
  return (
    <section className="overflow-hidden bg-laque text-neige">
      <div className="wrap grid gap-x-12 gap-y-5 pt-[clamp(4.5rem,9vw,8.5rem)] lg:grid-cols-12 lg:items-end">
        <h2 className="display-xl max-w-[12ch] lg:col-span-7">Comment monter à bord</h2>
        <div className="lg:col-span-5">
          <h3 className="display-md">À l’arrière, avec la plateforme</h3>
          <p className="mt-2 max-w-[38ch] text-neige/80">Elle est homologuée pour les fauteuils roulants.</p>
          <Again of="etapes" />
        </div>
      </div>
      <ol id="etapes" className="mt-12 grid gap-y-14 pb-20 lg:mt-20 lg:grid-cols-3 lg:pb-44">
        {steps.map((text, i) => (
          <li key={text} data-reveal className="lift-step" style={{ "--turn": `${i * 900}ms` } as CSSProperties}>
            <Lift step={i as 0 | 1 | 2} />
            <p className="mt-6 flex gap-4 px-[clamp(1.25rem,4vw,4rem)] text-[1.5rem] leading-snug lg:mt-8 lg:text-[clamp(1.5rem,2vw,1.875rem)]">
              <span aria-hidden className="nums text-brume">{i + 1}</span>
              <span className="max-w-[18ch]">{text}</span>
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
