"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
import { pick, routeOf, type Lang } from "@/lib/i18n";

const LangContext = createContext<Lang>("fr");

export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  return <LangContext value={lang}>{children}</LangContext>;
}

/** La langue de la page, dans un composant du navigateur : `const { t } = useLang()`, puis `t("Réserver", "Book")`. */
export function useLang() {
  const lang = useContext(LangContext);
  return { lang, t: pick(lang) };
}

/** La page ouverte, par son adresse française, pour la comparer aux liens du code. */
export const useRoute = () => routeOf(usePathname());
