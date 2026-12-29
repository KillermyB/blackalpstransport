import { shareImage } from "@/lib/share-image";

export const alt = "Votre avis sur Black Alps Transport, chauffeur privé en Valais";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Votre", "avis"], photo: "v-montagnes", y: 0.6 });
}
