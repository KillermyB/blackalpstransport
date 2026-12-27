import { notFound } from "next/navigation";
import { notFoundMeta } from "@/components/site/not-found-page";

export const metadata = notFoundMeta("fr");

/** Toute adresse inconnue : avec deux mises en page racines, Next ne sait pas laquelle prendre pour la page 404. */
export default function Unknown() {
  notFound();
}
