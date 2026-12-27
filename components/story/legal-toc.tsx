"use client";

import { useEffect, useState } from "react";

/** Sommaire qui suit la lecture : la section qui passe sous l'en-tête garde le trait. */
export function LegalToc({ items }: { items: { id: string; title: string }[] }) {
  const [current, setCurrent] = useState<string>();
  useEffect(() => {
    const read = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) read[isIntersecting ? "add" : "delete"](target.id);
        const first = items.find(({ id }) => read.has(id));
        if (first) setCurrent(first.id);
      },
      { rootMargin: "-20% 0px -70%" },
    );
    for (const { id } of items) observer.observe(document.getElementById(id)!);
    return () => observer.disconnect();
  }, [items]);

  return (
    <ul className="mt-3">
      {items.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={current === id || undefined}
            className="inline-flex min-h-11 items-center leading-snug text-granit transition-colors duration-200 hover:text-encre aria-[current]:text-encre"
          >
            <span className="nav-label">{title}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
