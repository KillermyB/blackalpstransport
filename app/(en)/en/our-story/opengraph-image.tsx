import { shareImage } from "@/lib/share-image";

export const alt = "The story of Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["From father", "to daughter"], photo: "v-automne", y: 0.52 });
}
