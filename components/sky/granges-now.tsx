"use client";

import { useEffect, useRef, useState } from "react";
import { skyCaption } from "@/lib/sky";

/** L'heure et le soleil, ou la lune, à Granges : une phrase à la minute, calculée seulement quand elle est à l'écran. */
export function GrangesNow({ className = "" }: { className?: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let near = false;
    const update = () => {
      clearTimeout(timer);
      if (!near || document.hidden) return;
      const now = Date.now();
      setText(skyCaption(now));
      timer = setTimeout(update, 60_000 - (now % 60_000) + 50);
    };
    const io = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; update(); }, { rootMargin: "25% 0px" });
    if (root.current) io.observe(root.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return <p ref={root} className={`nums ${className}`}>{text}</p>;
}
