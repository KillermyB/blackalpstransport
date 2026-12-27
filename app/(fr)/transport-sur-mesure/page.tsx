import { EventsPage, eventsMeta } from "@/components/pages/events";

export const metadata = eventsMeta("fr");

export default function Page() {
  return <EventsPage lang="fr" />;
}
