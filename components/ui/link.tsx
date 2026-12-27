"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { useLang } from "@/components/site/lang";
import { localize } from "@/lib/i18n";

/** Lien interne, écrit avec l'adresse française : il mène à la page dans la langue ouverte. */
export default function Link({ href, ...rest }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={localize(useLang().lang, href)} {...rest} />;
}
