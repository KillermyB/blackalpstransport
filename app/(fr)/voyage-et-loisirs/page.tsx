import { TravelPage, travelMeta } from "@/components/pages/travel";

export const metadata = travelMeta("fr");

export default function Page() {
  return <TravelPage lang="fr" />;
}
