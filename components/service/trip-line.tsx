type Stop = { label: string; detail: string };

/** Tracé d'un trajet : vertical sur téléphone, horizontal dès 768 px. Fond sombre. */
export function TripLine({ stops, label }: { stops: Stop[]; label: string }) {
  return (
    <ol aria-label={label} className="flex flex-col md:flex-row">
      {stops.map((s, i) => {
        const last = i === stops.length - 1;
        return (
          <li key={s.label} className={`relative pl-8 md:pl-0 md:pt-8 ${last ? "md:w-36 md:shrink-0 lg:w-44" : "pb-8 md:flex-1 md:pb-0 md:pr-5"}`}>
            {!last && (
              <span
                aria-hidden
                className="absolute bottom-[-0.55rem] left-[5px] top-[0.55rem] w-px bg-lueur md:inset-x-0 md:bottom-auto md:top-[5px] md:h-px md:w-auto"
              />
            )}
            <span
              aria-hidden
              className={`absolute left-0 top-[0.55rem] size-[11px] rounded-full border border-lueur md:top-0 ${i === 0 || last ? "bg-lueur" : "bg-laque"}`}
            />
            <p className="font-medium leading-snug">{s.label}</p>
            <p className="small mt-1 text-brume">{s.detail}</p>
          </li>
        );
      })}
    </ol>
  );
}
