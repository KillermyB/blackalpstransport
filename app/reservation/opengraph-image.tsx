import { shareImage } from "@/lib/share-image";

export const alt = "Réserver un trajet avec Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Réserver", "un trajet"], photo: "sprinter-foret", x: 0.48, y: 0.6 });
}
