import { ReviewsPage, reviewsMeta } from "@/components/pages/reviews";

export const metadata = reviewsMeta("fr");

export default function Page() {
  return <ReviewsPage lang="fr" />;
}
