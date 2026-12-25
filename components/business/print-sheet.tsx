"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import "./print-sheet.css";

/** Lance l'impression d'une feuille à part ; la page elle-même n'est pas imprimée. */
export function usePrintSheet(page: "A4" | "A4 landscape") {
  const [printing, setPrinting] = useState(0);

  useEffect(() => {
    if (!printing) return;
    let stop = false;
    const done = () => setPrinting(0);
    window.addEventListener("afterprint", done);
    void document.fonts.ready.then(() =>
      // Deux images : la feuille est posée, puis mesurée, avant d'être imprimée.
      requestAnimationFrame(() => requestAnimationFrame(() => !stop && window.print())),
    );
    return () => {
      stop = true;
      window.removeEventListener("afterprint", done);
    };
  }, [printing]);

  return {
    /** Un compteur : certains téléphones n'annoncent pas la fin de l'impression, un second appui doit marcher. */
    print: () => setPrinting((n) => n + 1),
    sheet: (children: ReactNode) =>
      printing > 0 &&
      createPortal(
        <div aria-hidden className={`print-sheet ${page === "A4" ? "" : "print-sheet-wide"}`}>
          <style>{`@page { size: ${page}; margin: 0; }`}</style>
          {children}
        </div>,
        document.body,
      ),
  };
}
