import { TravelPage, travelMeta } from "@/components/pages/travel";

export const metadata = travelMeta("en");

export default function Page() {
  return <TravelPage lang="en" />;
}
