import { shareImage } from "@/lib/share-image";

export const alt = "Contacter Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Nous", "contacter"], photo: "v-montagnes", y: 0.63 });
}
