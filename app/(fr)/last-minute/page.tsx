import { LastMinutePage, lastMinuteMeta } from "@/components/pages/last-minute";

export const metadata = lastMinuteMeta("fr");

export default function Page() {
  return <LastMinutePage lang="fr" />;
}
