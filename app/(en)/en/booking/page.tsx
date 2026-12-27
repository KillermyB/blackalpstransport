import { ReservationPage, reservationMeta } from "@/components/pages/reservation";

export const metadata = reservationMeta("en");

export default function Page() {
  return <ReservationPage lang="en" />;
}
