import { shareImage } from "@/lib/share-image";

export const alt = "Transport business et VIP avec Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Business", "et VIP"], photo: "s-aviation", y: 0.56 });
}
