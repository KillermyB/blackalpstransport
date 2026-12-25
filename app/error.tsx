"use client";

import { Phone } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { RidgeMark } from "@/components/ui/ridge";
import { site, telHref, whatsappHref } from "@/lib/site";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="bg-laque text-neige">
      <div className="wrap flex min-h-[min(100svh,56rem)] flex-col justify-end pb-16 pt-36 lg:pb-24">
        <RidgeMark className="mb-12 h-auto w-full max-w-[44rem] lg:mb-16" />
        <h1 className="display-xl max-w-[16ch]">Cette page ne s’est pas chargée</h1>
        <p className="lead mt-6 max-w-[48ch] text-neige/80">
          Le problème vient du site, pas de vous. Réessayez dans un instant. Si votre trajet ne peut pas attendre,
          appelez-nous ou{" "}
          <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-white">
            écrivez-nous sur WhatsApp
          </a>.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button variant="snow" onClick={() => retry()}>Réessayer</Button>
          <ButtonLink href={telHref} variant="ghost" className="nums">
            <Phone aria-hidden size={18} strokeWidth={1.5} /> {site.phone}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
