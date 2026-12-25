const link =
  "inline-block py-2.5 text-encre underline decoration-encre/30 underline-offset-4 transition-colors duration-200 hover:decoration-encre";

export function Partners() {
  return (
    <section aria-labelledby="partenaires-titre" className="bg-neige">
      <div className="wrap grid gap-x-10 py-12 sm:flex sm:items-baseline lg:py-16">
        <h2 id="partenaires-titre" className="font-medium">Nos partenaires</h2>
        <p className="text-granit">
          <a className={link} href="http://www.favelabarsierre.ch" target="_blank" rel="noopener noreferrer">Favela</a>, à Sierre, et{" "}
          <a className={link} href="https://www.instagram.com/ae_heg" target="_blank" rel="noopener noreferrer">
            l’association des étudiants de la HEG Sierre
          </a>
        </p>
      </div>
    </section>
  );
}
