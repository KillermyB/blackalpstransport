import { LastMinutePage, lastMinuteMeta } from "@/components/pages/last-minute";

export const metadata = lastMinuteMeta("en");

export default function Page() {
  return <LastMinutePage lang="en" />;
}
