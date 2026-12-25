import { ArrowUpRight } from "lucide-react";
import { StoryDay } from "@/components/last-minute/story-day";
import { site } from "@/lib/site";

/** D'abord, regarder les stories : elles durent vingt-quatre heures, montrées à l'échelle de la page. */
export function Stories() {
  return (
    <section aria-labelledby="lm-stories" className="bg-neige">
      <div className="wrap section-y">
        <div className="grid items-end gap-x-12 gap-y-5 lg:grid-cols-12">
          <h2 id="lm-stories" className="display-lg max-w-[18ch] lg:col-span-7">Regardez d’abord nos stories Instagram</h2>
          <p className="max-w-[42ch] text-granit lg:col-span-4 lg:col-start-9">
            Toutes les offres y sont publiées. Une story reste en ligne vingt-quatre heures.
          </p>
        </div>
        <div data-reveal><StoryDay /></div>
        <div className="mt-8 grid gap-x-12 gap-y-3 lg:mt-10 lg:grid-cols-12">
          <p className="max-w-[46ch] lg:col-span-5 lg:col-start-1">
            Pour ne pas en manquer une, suivez le compte et activez les notifications de ses stories.
          </p>
          <p className="lg:col-span-4 lg:col-start-9">
            <a
              href={site.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 font-medium underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 hover:decoration-current lg:-mt-2"
            >
              Suivre {site.instagramHandle} <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
