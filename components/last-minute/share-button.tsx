"use client";

import { Check, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

/** Feuille de partage du téléphone ; ailleurs, le lien est copié ; en dernier recours, il s'affiche. */
export function ShareButton() {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function share() {
    const link = `${location.origin}/last-minute`;
    setUrl(link);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Last Minute, Black Alps Transport", text: "Des trajets privés de dernière minute, jusqu’à 50\u00A0% moins chers.", url: link });
        return;
      } catch (error) {
        // Fermer la feuille de partage n'est pas une erreur.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setState("copied");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setState("idle"), 4000);
    } catch {
      setState("manual");
    }
  }

  return (
    <div className="lm-share">
      <Button variant="black" onClick={share} className="min-h-14 w-full sm:w-auto">
        {state === "copied" ? <Check aria-hidden size={18} strokeWidth={1.5} /> : <Share2 aria-hidden size={18} strokeWidth={1.5} />}
        <span className="grid">
          <span className={`col-start-1 row-start-1 ${state === "copied" ? "invisible" : ""}`}>Envoyer la page à un ami</span>
          <span className={`col-start-1 row-start-1 ${state === "copied" ? "" : "invisible"}`} aria-hidden>Lien copié</span>
        </span>
      </Button>
      <p role="status" className={state === "manual" ? "mt-3 select-all break-all" : "sr-only"}>
        {state === "copied" ? "Lien copié" : state === "manual" ? url : ""}
      </p>
    </div>
  );
}
