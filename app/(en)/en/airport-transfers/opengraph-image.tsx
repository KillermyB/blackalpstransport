import { shareImage } from "@/lib/share-image";

export const alt = "Airport transfers with Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Airport", "transfers"], photo: "v-aeroport-sion", y: 0.46 });
}
