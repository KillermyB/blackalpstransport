const partners = [
  { name: "Favela", detail: "À Sierre", href: "https://www.favelabarsierre.ch" },
  { name: "L’association des étudiants de\u00A0la\u00A0HEG\u00A0Sierre", detail: "Sur Instagram", href: "https://www.instagram.com/ae_heg/" },
];

export function Partners() {
  return (
    <section aria-labelledby="partenaires-titre" className="bg-neige">
      <div className="wrap grid gap-x-6 gap-y-6 py-12 md:grid-cols-12 md:items-baseline lg:py-16">
        <h2 id="partenaires-titre" className="text-granit md:col-span-3 lg:col-span-2">Nos partenaires</h2>
        <ul className="grid gap-x-6 gap-y-6 md:col-span-9 lg:col-span-10 md:grid-cols-[1fr_2.6fr] md:items-baseline">
          {partners.map((p) => (
            <li key={p.href}>
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group block min-h-11"
              >
                <span className="display-md block text-balance underline decoration-encre/25 decoration-1 underline-offset-[0.2em] transition-colors duration-200 group-hover:decoration-(--trace) group-active:decoration-encre">
                  {p.name}
                </span>
                <span className="mt-1.5 block text-granit">{p.detail}<span className="sr-only"> (nouvel onglet)</span></span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
