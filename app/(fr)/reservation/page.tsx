import { ReservationPage, reservationMeta } from "@/components/pages/reservation";

export const metadata = reservationMeta("fr");

export default function Page() {
  return <ReservationPage lang="fr" />;
}
