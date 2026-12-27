import { Expand } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import { photo, type PhotoName } from "@/lib/media";

/**
 * Photo que l'on peut agrandir. C'est un lien vers l'image elle-même, donc il marche sans
 * JavaScript ; viewer.tsx l'intercepte pour ouvrir la visionneuse.
 * `soft` : la photo se fond dans le noir. Elle n'a pas de bord à suivre : la visionneuse l'ouvre en fondu.
 */
export function Zoom({ lang, name, sizes, focus, soft, className = "", photoClassName = "rounded-card" }: {
  lang: Lang; name: PhotoName; sizes: string; focus?: string; soft?: boolean; className?: string; photoClassName?: string;
}) {
  return (
    <a href={photo(name).src} data-photo={name} data-soft={soft || undefined} className={`zoom ${className}`}>
      <span className="sr-only">{pick(lang)("Agrandir la photo\u00A0:", "Enlarge the photo:")} </span>
      <Photo lang={lang} name={name} quality={82} sizes={sizes} focus={focus} className={`h-full w-full ${photoClassName}`} />
      <span aria-hidden className="zoom-mark"><Expand size={18} strokeWidth={1.75} /></span>
    </a>
  );
}
