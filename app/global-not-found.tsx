import { NotFoundPage, notFoundMeta } from "@/components/site/not-found-page";
import { Shell, siteMeta } from "@/components/site/shell";

/**
 * Toute adresse inconnue. Avec une mise en page racine par langue, Next demande une page 404 entière, hors des deux.
 * Sous /en, app/(en)/en/[...rest] prend la main et la donne en anglais.
 */
export const metadata = { ...siteMeta("fr"), ...notFoundMeta("fr"), title: `${notFoundMeta("fr").title} | Black Alps Transport` };
export { viewport } from "@/components/site/shell";

export default function GlobalNotFound() {
  return (
    <Shell lang="fr">
      <NotFoundPage lang="fr" />
    </Shell>
  );
}
