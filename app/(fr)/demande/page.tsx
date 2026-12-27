import type { Metadata } from "next";
import { RequestPage } from "@/components/demande/request-page";

/** Page privée : le lien de l'e-mail porte le jeton après le #, il ne doit partir nulle part. */
export const metadata: Metadata = {
  title: "Répondre à une demande",
  description: "Page réservée à Black Alps Transport pour répondre aux demandes de trajet.",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function DemandePage() {
  return <RequestPage />;
}
