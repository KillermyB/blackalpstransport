import { shareImage } from "@/lib/share-image";

export const alt = "Voyages et loisirs avec Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Voyage", "et loisirs"], photo: "v-aeroport-sion", y: 0.46 });
}
