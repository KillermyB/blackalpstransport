import { EventsPage, eventsMeta } from "@/components/pages/events";

export const metadata = eventsMeta("en");

export default function Page() {
  return <EventsPage lang="en" />;
}
