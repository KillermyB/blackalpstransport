import { shareImage } from "@/lib/share-image";

export const alt = "Business and VIP transport with Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Business", "and VIP"], photo: "s-aviation", y: 0.56 });
}
