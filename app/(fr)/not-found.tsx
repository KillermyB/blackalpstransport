import { NotFoundPage, notFoundMeta } from "@/components/site/not-found-page";

export const metadata = notFoundMeta("fr");

export default function NotFound() {
  return <NotFoundPage lang="fr" />;
}
