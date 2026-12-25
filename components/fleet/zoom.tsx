import { Expand } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { photo, type PhotoName } from "@/lib/media";

/**
 * Photo que l'on peut agrandir. C'est un lien vers l'image elle-même, donc il marche sans
 * JavaScript ; viewer.tsx l'intercepte pour ouvrir la visionneuse.
 */
export function Zoom({ name, sizes, focus, className = "", photoClassName = "rounded-card" }: {
  name: PhotoName; sizes: string; focus?: string; className?: string; photoClassName?: string;
}) {
  return (
    <a href={photo(name).src} data-photo={name} className={`zoom ${className}`}>
      <span className="sr-only">Agrandir la photo&nbsp;: </span>
      <Photo name={name} quality={82} sizes={sizes} focus={focus} className={`h-full w-full ${photoClassName}`} />
      <span aria-hidden className="zoom-mark"><Expand size={18} strokeWidth={1.75} /></span>
    </a>
  );
}
