import { Photo } from "@/components/ui/photo";

const steps = ["La plateforme descend jusqu’au sol.", "Vous vous y placez avec votre fauteuil.", "Elle monte au niveau du plancher."];

export function Boarding() {
  return (
    <section className="bg-neige">
      <div className="wrap section-y">
        <h2 className="display-lg" data-reveal>Comment monter à bord</h2>

        <div className="mt-10 lg:mt-14">
          <h3 className="display-md">À l’arrière, avec la plateforme</h3>
          <p className="mt-2 text-encre/85">Elle est homologuée pour les fauteuils roulants.</p>
          <ol className="mt-8 grid border-t border-encre/25 lg:grid-cols-3" data-reveal>
            {steps.map((s, i) => (
              <li
                key={s}
                className="flex items-baseline gap-6 border-b border-encre/25 py-6 lg:flex-col lg:gap-4 lg:border-b-0 lg:py-8 lg:pr-10 lg:not-first:border-l lg:not-first:pl-10"
              >
                <span aria-hidden className="nums w-10 shrink-0 text-[3rem] font-[340] leading-none [font-stretch:125%] lg:w-auto lg:text-[4.5rem]">{i + 1}</span>
                <span className="text-[1.375rem] leading-snug lg:max-w-[19ch] lg:text-[1.625rem]">{s}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-16 grid items-end gap-x-16 gap-y-8 lg:mt-24 lg:grid-cols-[7fr_5fr]">
          <Photo
            name="pmr-lateral"
            sizes="(max-width: 1023px) 100vw, 55vw"
            className="aspect-square rounded-card sm:aspect-[5/4] lg:aspect-[7/6]"
            focus="50% 60%"
          />
          <div className="lg:pb-4">
            <h3 className="display-md max-w-[18ch]">Sur le côté, par la porte avec marchepied</h3>
            <p className="mt-4 max-w-[40ch] text-encre/85">
              Pour les personnes qui marchent, avec ou sans aide, et pour celles qui les accompagnent. Le marchepied rend la montée moins
              haute.
            </p>
            <p className="mt-10 max-w-[34ch] border-t border-encre/25 pt-8 text-[1.375rem] leading-snug">
              Prenez le temps qu’il vous faut pour monter et vous installer. Le chauffeur est là pour vous aider.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
