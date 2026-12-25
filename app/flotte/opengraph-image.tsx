import { shareImage } from "@/lib/share-image";

export const alt = "Mercedes Classe S de Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Notre flotte", "Mercedes"], photo: "s-lac", x: 0.47 });
}
