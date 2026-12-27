import { shareImage } from "@/lib/share-image";

export const alt = "Transport sur mesure avec Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Transport", "sur mesure"], photo: "s-porte-ouverte", y: 0.55 });
}
