import { shareImage } from "@/lib/share-image";

export const alt = "Adapted Sprinter of Black Alps Transport with the wheelchair lift lowered";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Accessible", "transport"], photo: "pmr-rampe", y: 0.52 });
}
