import { BusinessPage, businessMeta } from "@/components/pages/business";

export const metadata = businessMeta("en");

export default function Page() {
  return <BusinessPage lang="en" />;
}
