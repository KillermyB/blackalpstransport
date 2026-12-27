import { shareImage } from "@/lib/share-image";

export const alt = "Last Minute, les trajets privés de dernière minute de Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Last", "Minute"], photo: "v-ciel-bleu", y: 0.3 });
}
