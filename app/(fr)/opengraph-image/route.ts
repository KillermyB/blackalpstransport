import image from "../opengraph-image";

/**
 * L'image de l'accueil à une adresse fixe, pour les données structurées (json-ld.tsx) et les liens déjà partagés :
 * dans un groupe de routes, Next ajoute un suffixe à la sienne.
 */
export const dynamic = "force-static";
export const GET = () => image();
