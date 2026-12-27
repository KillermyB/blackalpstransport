import { shareImage } from "@/lib/share-image";

export const alt = "Sprinter adapté de Black Alps Transport, plateforme pour fauteuil roulant abaissée";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Handicap", "et seniors"], photo: "pmr-rampe", y: 0.52 });
}
