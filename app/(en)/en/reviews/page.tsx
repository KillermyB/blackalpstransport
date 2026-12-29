import { ReviewsPage, reviewsMeta } from "@/components/pages/reviews";

export const metadata = reviewsMeta("en");

export default function Page() {
  return <ReviewsPage lang="en" />;
}
