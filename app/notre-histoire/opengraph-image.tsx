import { shareImage } from "@/lib/share-image";

export const alt = "L’histoire de Black Alps Transport";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Notre histoire,", "de père en fille"], photo: "v-automne", y: 0.52 });
}
