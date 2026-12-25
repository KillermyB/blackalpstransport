import { ShareButton } from "@/components/last-minute/share-button";

/** L'invitation de la maison : penser à quelqu'un qui part bientôt. */
export function Share() {
  return (
    <section aria-labelledby="lm-ami" className="bg-givre">
      <div className="wrap grid items-center gap-x-12 gap-y-7 py-14 lg:grid-cols-[1fr_auto] lg:py-20">
        <div>
          <h2 id="lm-ami" className="display-lg">Quelqu’un part bientôt&nbsp;?</h2>
          <p className="mt-3 max-w-[46ch] text-granit">Envoyez-lui la page. Un trajet de dernière minute <span className="whitespace-nowrap">l’arrangera peut-être.</span></p>
        </div>
        <ShareButton />
      </div>
    </section>
  );
}
