import Image from "next/image";
import type { Lang } from "@/lib/i18n";
import { photo, type PhotoName } from "@/lib/media";

type Props = {
  /** Langue du texte alternatif */
  lang: Lang;
  name: PhotoName;
  sizes: string;
  /** Classes du cadre : donner un ratio (aspect-*) ou une hauteur. */
  className?: string;
  imgClassName?: string;
  /** Remplace le texte alternatif ; "" pour une image purement décorative. */
  alt?: string;
  focus?: string;
  priority?: boolean;
  quality?: 75 | 82;
};

/** Photo recadrée dans son cadre (object-cover), avec point d'intérêt. */
export function Photo({ lang, name, sizes, className = "", imgClassName = "", alt, focus, priority, quality = 75 }: Props) {
  const p = photo(name, lang);
  return (
    <div className={`relative overflow-hidden bg-ardoise ${className}`}>
      <Image
        src={p.src}
        alt={alt ?? p.alt}
        fill
        sizes={sizes}
        quality={quality}
        preload={priority}
        fetchPriority={priority ? "high" : undefined}
        className={`object-cover ${imgClassName}`}
        style={{ objectPosition: focus ?? p.focus }}
      />
    </div>
  );
}
