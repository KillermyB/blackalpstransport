import { shareImage } from "@/lib/share-image";

export const alt = "Your review of Black Alps Transport, private chauffeur in Valais";
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default function Image() {
  return shareImage({ title: ["Your", "review"], photo: "v-montagnes", y: 0.6 });
}
