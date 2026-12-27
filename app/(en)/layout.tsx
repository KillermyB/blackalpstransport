import type { ReactNode } from "react";
import { Shell, siteMeta } from "@/components/site/shell";

export const metadata = siteMeta("en");
export { viewport } from "@/components/site/shell";

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <Shell lang="en">{children}</Shell>;
}
