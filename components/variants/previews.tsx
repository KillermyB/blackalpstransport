import "./previews.css";

/** Aperçu vivant : la vraie page en 1440 × 900, réduite à la largeur de la colonne. */
export function Previews({ id }: { id: string }) {
  return (
    <span className="preview" aria-hidden="true">
      <iframe src={`/variantes/${id}`} title="" tabIndex={-1} loading="lazy" scrolling="no" />
    </span>
  );
}
