import { ViewTransition, type ReactNode } from "react";

/** Passage d'une page à l'autre : un fondu court, l'en-tête ne bouge pas (globals.css). Le retour arrière reste immédiat. */
export default function Template({ children }: { children: ReactNode }) {
  return <ViewTransition enter="page" exit="page" default="none">{children}</ViewTransition>;
}
