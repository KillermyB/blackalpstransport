import { NotFoundPage, notFoundMeta } from "@/components/site/not-found-page";

export const metadata = notFoundMeta("en");

export default function NotFound() {
  return <NotFoundPage lang="en" />;
}
