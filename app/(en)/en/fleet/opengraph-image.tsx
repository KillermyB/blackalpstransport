import { shareImage } from "@/lib/share-image";

export const alt = "Mercedes S-Class of Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["The Mercedes", "fleet"], photo: "s-lac", x: 0.5 });
}
