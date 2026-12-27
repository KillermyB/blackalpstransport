import { ContactPage, contactMeta } from "@/components/pages/contact";

export const metadata = contactMeta("fr");

export default function Page() {
  return <ContactPage lang="fr" />;
}
