"use client";

import { RotateCcw } from "lucide-react";

/** Rejoue les trois gestes de la liste `of`. Caché quand les animations sont réduites : les dessins disent déjà tout. */
export function Again({ of }: { of: string }) {
  function replay() {
    const list = document.getElementById(of);
    if (!list) return;
    list.classList.add("lift-back");
    void list.offsetWidth;
    list.classList.remove("lift-back");
    list.scrollIntoView({ block: "nearest" });
  }
  return (
    <button
      type="button"
      onClick={replay}
      className="mt-2 inline-flex min-h-12 items-center gap-2 text-[1.0625rem] font-medium underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 hover:decoration-current motion-reduce:hidden max-lg:hidden [html:not(.js)_&]:hidden"
    >
      <RotateCcw aria-hidden size={18} strokeWidth={1.5} /> Revoir les trois étapes
    </button>
  );
}
