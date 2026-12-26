/** Ce que la page ouverte dit déjà du trajet, dans les mots de `readDraft` (components/booking/draft.ts). */
const context: Record<string, string> = {
  "/transport-handicap-et-seniors": "vehicule=pmr",
  "/transport-sur-mesure": "type=mise-a-disposition",
};

/** « Réserver » de l'en-tête, du menu et de la barre du téléphone : le fauteuil ou la mise à disposition ne se redemandent pas. */
export const bookingHref = (pathname: string) => (context[pathname] ? `/reservation?${context[pathname]}` : "/reservation");
