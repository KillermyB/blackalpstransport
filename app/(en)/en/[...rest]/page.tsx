import { notFound } from "next/navigation";
import { notFoundMeta } from "@/components/site/not-found-page";

export const metadata = notFoundMeta("en");

/** Une adresse inconnue sous /en. Les autres vont à app/global-not-found.tsx, en français. */
export default function Unknown() {
  notFound();
}
