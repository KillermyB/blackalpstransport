"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

/** Copie une valeur d'un geste. Sans JavaScript, le bouton n'existe pas : la valeur reste à sélectionner. */
export function CopyButton({ value, label, done, compact, className = "" }: { value: string; label: string; done: string; compact?: boolean; className?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 3000);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  const copied = state === "copied";
  const Icon = copied ? Check : Copy;
  const says = { idle: label, copied: done, failed: "Copie impossible" };
  return (
    <span className={`${className} [html:not(.js)_&]:hidden`}>
      <button
        type="button"
        onClick={copy}
        aria-label={compact ? label : undefined}
        title={compact ? label : undefined}
        className={`inline-flex min-h-11 min-w-11 items-center gap-2 rounded-control transition-colors duration-200 active:scale-[0.98] ${compact ? "justify-center text-brume hover:text-neige" : "px-2 font-medium text-neige/80 hover:text-neige"}`}
      >
        <Icon aria-hidden size={18} strokeWidth={1.5} className={copied ? "text-lueur" : ""} />
        {/* Les textes partagent la même case : rien ne bouge quand l'un remplace l'autre. */}
        {!compact && (
          <span className="grid text-left">
            {Object.entries(says).map(([key, text]) => (
              <span key={key} aria-hidden={key !== "idle"} className={`[grid-area:1/1] ${key === state ? "" : "invisible"}`}>{text}</span>
            ))}
          </span>
        )}
      </button>
      <span role="status" className="sr-only">{state === "idle" ? "" : says[state]}</span>
    </span>
  );
}
