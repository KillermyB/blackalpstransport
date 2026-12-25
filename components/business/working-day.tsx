import { TextLink } from "@/components/service/text-link";

/** Exemple de journée. L'ordre et le nombre suivent les parts de `.day-track`. */
const stops = [
  { hour: "8\u00A0h", you: "Départ", driving: true },
  { hour: "9\u00A0h", you: "Réunion", driving: false },
  { hour: "12\u00A0h", you: "Déjeuner", driving: false },
  { hour: "14\u00A0h", you: "Visite", driving: false },
  { hour: "17\u00A0h\u00A030", you: "Retour", driving: true },
];

const bar = "day-bar flex p-2.5 text-[0.9375rem] leading-tight lg:items-center lg:px-3 xl:px-4 lg:text-[1rem]";

function Formula({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className="day-formula">
      <h3 className="display-md">{title}</h3>
      <div className="mt-2 flex flex-col items-start gap-x-10 gap-y-2 lg:mt-0 lg:flex-row lg:items-baseline lg:justify-between">
        <p className="max-w-[44ch] text-neige/80">{text}</p>
        <TextLink href={href} className="shrink-0">{action}</TextLink>
      </div>
    </div>
  );
}

/** Une même journée, deux formules : la voiture repart à 9 h, ou elle reste jusqu'au soir. */
export function WorkingDay() {
  return (
    <section className="bg-laque text-neige">
      <div className="wrap section-y">
        <h2 className="day-title" data-reveal>
          La voiture repart, <span className="day-title-end">ou elle reste avec vous</span>
        </h2>
        <p className="mt-6 text-brume">Exemple d’une journée de rendez-vous.</p>

        <div className="mt-10 lg:mt-14">
          <Formula
            title="Transfert"
            text="D’un point à un autre, à l’heure convenue."
            href="/reservation?type=aller-simple"
            action="Réserver un transfert"
          />

          <div data-reveal className="day my-9 lg:my-7">
            {/* Sur téléphone, les deux formules sont des colonnes : elles ont besoin d'un nom. */}
            <p aria-hidden className="small self-end pb-2.5 leading-tight text-brume lg:hidden">Transfert</p>
            <p aria-hidden className="small col-start-3 self-end pb-2.5 leading-tight text-brume lg:hidden">Mise à disposition</p>
            <div className="day-track">
              <p className={`${bar} bg-neige text-laque`}>En route</p>
              <p className={`${bar} text-brume lg:col-span-4`}>Le chauffeur repart</p>
            </div>

            <ol aria-label="Votre journée" className="day-track">
              {stops.map((s) => (
                <li key={s.hour} className="border-t border-neige/20 pt-2 lg:border-l lg:border-t-0 lg:py-3 lg:pl-3 xl:pl-4">
                  <p className="display-md day-hour nums whitespace-nowrap">{s.hour}</p>
                  <p className="mt-0.5 text-neige/85">{s.you}</p>
                </li>
              ))}
            </ol>

            <div className="day-track day-lane border-r-2 border-lueur lg:border-b-2 lg:border-r-0">
              {stops.map((s) => (
                <p key={s.hour} className={`${bar} ${s.driving ? "bg-neige text-laque" : "border-t border-laque/60 bg-ardoise lg:border-l lg:border-t-0"}`}>
                  {s.driving ? "En route" : "Le chauffeur attend"}
                </p>
              ))}
            </div>
          </div>

          <Formula
            title="Mise à disposition"
            text={"Le véhicule et le chauffeur restent avec vous, de 2 à 14\u00A0heures. Le programme peut changer en route."}
            href="/reservation?type=mise-a-disposition"
            action="Réserver une mise à disposition"
          />
        </div>
      </div>
    </section>
  );
}
