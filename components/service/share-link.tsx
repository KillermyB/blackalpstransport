"use client";

import { Check, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * Envoie une adresse du site : la feuille de partage du téléphone ; ailleurs, le lien est copié ;
 * en dernier recours, il s'affiche. `path` commence par une barre oblique.
 */
export function ShareLink({ path, title, text, className = "", children }: { path: string; title: string; text: string; className?: string; children: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [url, setUrl] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function share() {
    const link = location.origin + path;
    setUrl(link);
    // Sur ordinateur, copier le lien est plus direct que la fenêtre de partage du système.
    if (matchMedia("(pointer: coarse)").matches && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url: link });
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

  const copied = state === "copied";
  const Icon = copied ? Check : Share2;
  return (
    <>
      <button
        type="button"
        onClick={share}
        className={`inline-flex min-h-11 items-center gap-2.5 rounded-control font-medium underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 ease-route hover:decoration-current ${className}`}
      >
        <Icon aria-hidden size={16} strokeWidth={1.5} className="shrink-0" />
        {/* Les deux libellés occupent la même place : rien ne bouge. */}
        <span className="grid text-left">
          <span className={`col-start-1 row-start-1 ${copied ? "invisible" : ""}`}>{children}</span>
          <span aria-hidden className={`col-start-1 row-start-1 ${copied ? "" : "invisible"}`}>Lien copié</span>
        </span>
      </button>
      <span role="status" className={state === "manual" ? "small w-full select-all break-all" : "sr-only"}>
        {copied ? "Lien copié" : state === "manual" ? url : ""}
      </span>
    </>
  );
}
