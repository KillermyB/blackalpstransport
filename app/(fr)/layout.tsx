import type { ReactNode } from "react";
import { Shell, siteMeta } from "@/components/site/shell";

export const metadata = siteMeta("fr");
export { viewport } from "@/components/site/shell";

export default function FrenchLayout({ children }: { children: ReactNode }) {
  return <Shell lang="fr">{children}</Shell>;
}
