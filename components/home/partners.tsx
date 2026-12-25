const partners = [
  { name: "Favela", detail: "À Sierre", href: "https://www.favelabarsierre.ch" },
  { name: "L’association des étudiants de la HEG Sierre", detail: "Sur Instagram", href: "https://www.instagram.com/ae_heg/" },
];

export function Partners() {
  return (
    <section aria-labelledby="partenaires-titre" className="bg-neige">
      <div className="wrap grid gap-x-6 gap-y-6 py-12 md:grid-cols-12 lg:py-16">
        <h2 id="partenaires-titre" className="text-granit md:col-span-3 lg:col-span-2">Nos partenaires</h2>
        <ul className="grid gap-x-6 gap-y-6 md:col-span-9 lg:col-span-10 md:grid-cols-[1fr_2.6fr]">
          {partners.map((p) => (
            <li key={p.href}>
              <a
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group block min-h-11"
              >
                <span className="display-md block underline decoration-encre/25 decoration-1 underline-offset-[0.2em] transition-colors duration-200 group-hover:decoration-encre">
                  {p.name}
                </span>
                <span className="mt-1.5 block text-granit">{p.detail}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
