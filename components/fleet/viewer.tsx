"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent as Click, type PointerEvent, type WheelEvent } from "react";
import { flushSync } from "react-dom";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import { photo, type PhotoName } from "@/lib/media";
import "./viewer.css";

/** `low` : l'image déjà affichée par la vignette, en attendant la grande. */
type Item = { name: PhotoName; thumb: HTMLElement; low: string };
type Shown = { label: string; items: Item[] };

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** La photo fondue dans le noir (Zoom `soft`) reste en place sous la grande, qui apparaît par-dessus. */
const soft = (item: Item) => item.thumb.hasAttribute("data-soft");

/** Ce que la vignette montre de la photo : `drawn`, sa largeur dessinée, et ce qui dépasse à gauche et en haut. */
function crop({ name, thumb }: Item) {
  const img = thumb.querySelector("img")!;
  const box = img.getBoundingClientRect();
  const { width, height } = photo(name);
  const [px, py] = getComputedStyle(img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
  const drawn = Math.max(box.width, (box.height * width) / height);
  const cutX = drawn - box.width;
  const cutY = (drawn * height) / width - box.height;
  return { img, box, drawn, left: cutX * px, right: cutX * (1 - px), top: cutY * py, bottom: cutY * (1 - py) };
}

/** Transformation et découpe qui posent la photo agrandie exactement sur sa vignette, recadrage compris. */
function onThumb(frame: HTMLElement, item: Item): Keyframe {
  const { img, box, drawn, ...cut } = crop(item);
  const scale = drawn / frame.offsetWidth;
  const radius = parseFloat(getComputedStyle(img.parentElement!).borderRadius) || 0;
  const inset = [cut.top, cut.right, cut.bottom, cut.left].map((v) => `${Math.max(0, v) / scale}px`).join(" ");
  return {
    transform: `translate(${box.left - cut.left - frame.offsetLeft}px, ${box.top - cut.top - frame.offsetTop}px) scale(${scale})`,
    clipPath: `inset(${inset} round ${radius / scale}px)`,
    opacity: soft(item) ? 0 : 1,
  };
}

/** Vue de près : la largeur de l'écran, ou le double si la photo l'occupe déjà, sans dépasser ce que l'image a de détails. */
function nearScale(frame: HTMLElement, { name }: Item) {
  const fit = frame.offsetWidth;
  const wide = innerWidth > fit * 1.25 ? innerWidth : fit * 2;
  return Math.min(wide, Math.max(fit * 1.35, (photo(name).width * 1.6) / devicePixelRatio)) / fit;
}

/** Marge de déplacement d'une photo vue de près : ses bords ne rentrent jamais dans l'écran. */
const within = (at: number, start: number, size: number, screen: number) =>
  size <= screen ? (screen - size) / 2 - start : Math.min(-start, Math.max(screen - size - start, at));

/** Visionneuse de la page Flotte : une par page, elle ouvre les liens [data-photo] du même véhicule. */
export function Viewer() {
  const [shown, setShown] = useState<Shown | null>(null);
  const [index, setIndex] = useState(0);
  /** Photos vues de près : elles débordent de l'écran et se déplacent. Un clic passe de l'un à l'autre. */
  const [near, setNear] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const ground = useRef<HTMLDivElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const leaving = useRef(false);
  /** Photo visée par les flèches : un appui répété pendant le défilement compte aussi. */
  const goal = useRef(0);
  const settled = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ id: number; x: number; y: number; dy: number; active: boolean; trail: [number, number][] } | null>(null);
  /** Le dernier appui : un clic ne vaut que s'il n'a pas bougé, et il ferme seulement s'il a commencé hors de la photo. */
  const press = useRef<{ x: number; y: number; moved: boolean; outside: boolean; from?: { x: number; y: number } } | null>(null);
  /** Souris : la photo que l'on tire de côté suit la main. */
  const grip = useRef<{ x: number; left: number; trail: [number, number][] } | null>(null);
  /** Place de chaque photo vue de près. */
  const spots = useRef<{ x: number; y: number; scale: number }[]>([]);

  const frameAt = (i: number) => track.current?.children[i]?.firstElementChild as HTMLElement | undefined;

  const place = useCallback((i: number, x: number, y: number, scale = spots.current[i].scale) => {
    const frame = frameAt(i)!;
    const slide = frame.parentElement!;
    x = within(x, frame.offsetLeft, frame.offsetWidth * scale, slide.clientWidth);
    y = within(y, frame.offsetTop, frame.offsetHeight * scale, slide.clientHeight);
    spots.current[i] = { x, y, scale };
    frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }, []);

  /** Toutes les photos passent de près, centrées sur ce que leur vignette montrait. */
  const spread = useCallback((items: Item[]) => items.forEach((item, i) => {
    const frame = frameAt(i)!;
    const { box, drawn, left, top } = crop(item);
    const scale = nearScale(frame, item);
    const zoom = (frame.offsetWidth * scale) / drawn;
    place(i, innerWidth / 2 - (left + box.width / 2) * zoom - frame.offsetLeft, innerHeight / 2 - (top + box.height / 2) * zoom - frame.offsetTop, scale);
  }), [place]);

  const open = useCallback((link: HTMLElement) => {
    const section = link.closest("section")!;
    const items = [...section.querySelectorAll<HTMLElement>("a[data-photo]")].map((thumb) => ({
      name: thumb.dataset.photo as PhotoName,
      thumb,
      low: thumb.querySelector("img")?.currentSrc ?? "",
    }));
    const at = items.findIndex((item) => item.thumb === link);
    leaving.current = false;
    goal.current = at;
    flushSync(() => {
      setShown({ label: vehicleById(section.id as VehicleId).name, items });
      setIndex(at);
    });
    dialog.current!.showModal();
    closer.current!.focus();
    // La gouttière garde la place de la barre de défilement, s'il y en a une : la page ne bouge pas derrière.
    const page = document.documentElement;
    Object.assign(page.style, { scrollbarGutter: innerWidth > page.clientWidth ? "stable" : "", overflow: "hidden" });
    track.current!.scrollTo({ left: at * track.current!.clientWidth, behavior: "instant" });
    const frame = frameAt(at)!;
    // Agrandir agrandit toujours : si la photo entière devait être plus petite que dans la page, on l'ouvre de près.
    const small = frame.offsetWidth < crop(items[at]).drawn;
    if (small) spread(items);
    setNear(small);
    if (!still()) {
      frame.animate([onThumb(frame, items[at]), { transform: frame.style.transform || "none", clipPath: "inset(0px round 0px)", opacity: 1 }], { duration: 420, easing: EASE });
      for (const el of [ground.current!, ui.current!]) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
    }
    if (!soft(items[at])) link.setAttribute("data-away", "");
  }, [spread]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest?.<HTMLElement>("a[data-photo]");
      if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      open(link);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      Object.assign(document.documentElement.style, { overflow: "", scrollbarGutter: "" });
    };
  }, [open]);

  // Retour arrière : la visionneuse se ferme avec la page. Zoom à deux doigts : le doigt déplace l'image, il ne ferme plus.
  useEffect(() => {
    if (!shown) return;
    const d = dialog.current;
    const back = () => d?.close();
    const zoom = () => d?.toggleAttribute("data-zoomed", (visualViewport?.scale ?? 1) > 1.02);
    // Fenêtre redimensionnée ou téléphone tourné : la photo vue de près redevient entière.
    const reset = () => {
      const el = track.current;
      for (const slide of el?.children ?? []) (slide.firstElementChild as HTMLElement).style.transform = "";
      setNear(false);
    };
    window.addEventListener("resize", reset);
    window.addEventListener("popstate", back);
    visualViewport?.addEventListener("resize", zoom);
    return () => {
      window.removeEventListener("resize", reset);
      window.removeEventListener("popstate", back);
      visualViewport?.removeEventListener("resize", zoom);
    };
  }, [shown]);

  /** La photo repart vers sa vignette, depuis l'endroit où elle se trouve. */
  const close = () => {
    const d = dialog.current;
    const item = shown?.items[index];
    const frame = frameAt(index);
    if (!d || !item || !frame || leaving.current) return;
    leaving.current = true;
    if (still()) return d.close();
    const { transform, clipPath } = getComputedStyle(frame);
    const from = { transform, clipPath: clipPath === "none" ? "inset(0px round 0px)" : clipPath, opacity: 1 };
    const opacity = getComputedStyle(ground.current!).opacity;
    // Un défilement en cours s'arrête net : la photo part de la position affichée.
    const late = index * track.current!.clientWidth - track.current!.scrollLeft;
    if (Math.abs(late) > 1) {
      track.current!.scrollTo({ left: index * track.current!.clientWidth, behavior: "instant" });
      from.transform = `translate(${late}px, 0) ${transform === "none" ? "" : transform}`;
    }
    const box = item.thumb.getBoundingClientRect();
    const visible = box.bottom > 0 && box.top < innerHeight && box.right > 0 && box.left < innerWidth;
    for (const el of [ground.current!, ui.current!]) el.animate([{ opacity }, { opacity: 0 }], { duration: 240, easing: "ease-out", fill: "forwards" });
    const flight = visible
      ? frame.animate([from, onThumb(frame, item)], { duration: 340, easing: EASE, fill: "forwards" })
      : frame.animate([from, { ...from, opacity: 0 }], { duration: 180, fill: "forwards" });
    flight.onfinish = () => d.close();
  };

  /** Quelle que soit la façon de fermer : tout est remis en place, le focus va à la dernière photo vue. */
  const onClosed = () => {
    Object.assign(document.documentElement.style, { overflow: "", scrollbarGutter: "" });
    shown?.items.forEach((item) => item.thumb.removeAttribute("data-away"));
    shown?.items[index]?.thumb.focus({ preventScroll: true });
    drag.current = grip.current = null;
    clearTimeout(settled.current);
    setNear(false);
    setShown(null);
  };

  /** De près, le point visé reste sous le doigt ; un second clic rend les photos entières. */
  const look = (x = innerWidth / 2, y = innerHeight / 2) => {
    const frame = frameAt(index);
    if (!shown || !frame || leaving.current) return;
    const from = getComputedStyle(frame).transform;
    frame.getAnimations().forEach((a) => a.cancel());
    if (near) shown.items.forEach((_, i) => (frameAt(i)!.style.transform = ""));
    else {
      const box = frame.getBoundingClientRect();
      spread(shown.items);
      const { scale } = spots.current[index];
      place(index, (x - box.left) * (1 - scale), (y - box.top) * (1 - scale));
    }
    setNear(!near);
    if (!still()) frame.animate([{ transform: from }, { transform: frame.style.transform || "none" }], { duration: 360, easing: EASE });
  };
  /** Déplace la photo vue de près. */
  const nudge = (dx: number, dy: number) => place(index, spots.current[index].x + dx, spots.current[index].y + dy);

  /** Le calage du défilement est suspendu pendant qu'on tire à la souris ; il revient une fois la photo arrêtée. */
  const settle = (at: number) => {
    clearTimeout(settled.current);
    settled.current = setTimeout(() => {
      goal.current = at;
      if (!grip.current && track.current) track.current.style.scrollSnapType = "";
    }, 160);
  };

  const go = (to: number) => {
    if (!shown || !track.current || leaving.current || to < 0 || to >= shown.items.length) return;
    goal.current = to;
    track.current.scrollTo({ left: to * track.current.clientWidth, behavior: still() ? "instant" : "smooth" });
  };

  const onScroll = () => {
    const el = track.current;
    if (!el || !shown || leaving.current) return;
    const at = Math.min(shown.items.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    settle(at);
    if (at === index) return;
    setIndex(at);
    // La page suit derrière, pour que la photo retrouve sa place à la fermeture.
    shown.items.forEach((item, i) => item.thumb.toggleAttribute("data-away", i === at && !soft(item)));
    shown.items[at].thumb.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  };

  const onKey = (e: KeyboardEvent) => {
    // Alt + flèche reste le retour du navigateur.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const to = { ArrowLeft: goal.current - 1, ArrowRight: goal.current + 1, Home: 0, End: (shown?.items.length ?? 1) - 1 }[e.key];
    const step = { ArrowUp: 1, PageUp: 4, ArrowDown: -1, PageDown: -4 }[e.key];
    if (to !== undefined) go(to);
    else if ((e.key === "Enter" || e.key === " ") && e.target === track.current) look();
    // Les touches de défilement parcourent la photo vue de près ; sinon, la page cachée derrière ne doit pas bouger.
    else if (step) {
      if (near) nudge(0, step * innerHeight * 0.2);
    } else return;
    e.preventDefault();
  };

  /** Photo tirée vers le bas : elle suit le doigt, le fond s'éclaircit d'autant. Vers le haut, elle résiste. */
  const pull = (dy: number) => {
    const frame = frameAt(index);
    if (!frame) return;
    const y = dy > 0 ? dy : dy * 0.2;
    const scale = 1 - Math.max(0, y / innerHeight) * 0.25;
    frame.style.transform = dy ? `translate(${(frame.offsetWidth * (1 - scale)) / 2}px, ${y}px) scale(${scale})` : "";
    const opacity = dy ? String(1 - Math.min(1, Math.max(0, y / (innerHeight * 0.7)))) : "";
    ground.current!.style.opacity = ui.current!.style.opacity = opacity;
  };

  const release = (mayClose: boolean) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    const [t0, y0] = d.trail[0] ?? [0, 0];
    const [t1, y1] = d.trail.at(-1) ?? [0, 0];
    const speed = t1 > t0 ? (y1 - y0) / (t1 - t0) : 0;
    if (mayClose && d.dy > 24 && (d.dy > innerHeight * 0.18 || speed > 0.5) && speed > -0.2) return close();
    const frame = frameAt(index)!;
    const from = [frame.style.transform || "none", ground.current!.style.opacity || "1"];
    pull(0);
    if (still()) return;
    frame.animate([{ transform: from[0] }, { transform: "none" }], { duration: 320, easing: EASE });
    for (const el of [ground.current!, ui.current!]) el.animate([{ opacity: from[1] }, { opacity: 1 }], { duration: 200 });
  };

  const onDown = (e: PointerEvent) => {
    if (!e.isPrimary || e.button || leaving.current || (visualViewport?.scale ?? 1) > 1.02) {
      if (drag.current?.active) release(false);
      drag.current = press.current = null;
      return;
    }
    press.current = { x: e.clientX, y: e.clientY, moved: false, outside: !(e.target as Element).closest(".viewer-frame") };
    if (near) return void (press.current.from = spots.current[index]);
    frameAt(index)?.getAnimations().forEach((a) => a.finish());
    if (e.pointerType === "mouse") grip.current = { x: e.clientX, left: track.current!.scrollLeft, trail: [] };
    else drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dy: 0, active: false, trail: [] };
  };

  const onMove = (e: PointerEvent) => {
    const p = press.current;
    if (p && !p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6) {
      p.moved = true;
      if (near || grip.current) {
        track.current!.setPointerCapture(e.pointerId);
        dialog.current!.toggleAttribute("data-held", true);
      }
      if (grip.current) track.current!.style.scrollSnapType = "none";
    }
    if (near) {
      if (p?.moved && p.from) place(index, p.from.x + e.clientX - p.x, p.from.y + e.clientY - p.y);
      return;
    }
    const g = grip.current;
    if (g) {
      if (!p?.moved) return;
      track.current!.scrollLeft = g.left + g.x - e.clientX;
      g.trail = [...g.trail.filter(([t]) => e.timeStamp - t < 80), [e.timeStamp, e.clientX]];
      return;
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dy = e.clientY - d.y;
    if (!d.active) {
      const dx = Math.abs(e.clientX - d.x);
      if (Math.max(dx, Math.abs(dy)) < 8) return;
      if (dx > Math.abs(dy)) return void (drag.current = null);
      // On repart de l'endroit où le geste est reconnu : pas de saut de quelques pixels.
      Object.assign(d, { active: true, y: e.clientY });
      track.current!.setPointerCapture(e.pointerId);
      return;
    }
    d.dy = dy;
    d.trail = [...d.trail.filter(([t]) => e.timeStamp - t < 80), [e.timeStamp, dy]];
    pull(dy);
  };

  const onUp = (e: PointerEvent) => {
    dialog.current?.removeAttribute("data-held");
    const g = grip.current;
    grip.current = null;
    if (!g || !press.current?.moved) return release(e.type === "pointerup");
    // Tirée assez loin ou lancée : photo voisine ; sinon elle revient.
    const dx = e.clientX - g.x;
    const [t0, x0] = g.trail[0] ?? [0, 0];
    const speed = e.timeStamp > t0 ? (e.clientX - x0) / (e.timeStamp - t0) : 0;
    const from = Math.round(g.left / track.current!.clientWidth);
    const to = Math.abs(dx) > 90 || (Math.abs(speed) > 0.4 && speed * dx > 0) ? from - Math.sign(dx) : from;
    settle(from);
    go(Math.min((shown?.items.length ?? 1) - 1, Math.max(0, to)));
  };

  const onClick = (e: Click) => {
    const p = press.current;
    press.current = null;
    if (!p || p.moved) return;
    if (p.outside && !near) close();
    else look(e.clientX, e.clientY);
  };

  const onWheel = (e: WheelEvent) => {
    if (near && !e.ctrlKey) nudge(-e.deltaX, -e.deltaY);
  };

  const items = shown?.items ?? [];
  const current = items[index];

  return (
    <dialog
      ref={dialog}
      aria-label={shown ? `Photos\u00A0: ${shown.label}` : "Photos"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={onClosed}
      onKeyDown={onKey}
      data-near={near || undefined}
      className="viewer"
    >
      {shown && current && (
        <>
          <div ref={ground} className="viewer-ground" />
          <div
            ref={track}
            role="group"
            aria-label="Photo agrandie, Entrée pour la voir de plus près"
            tabIndex={0}
            className="viewer-track"
            onScroll={onScroll}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onClick={onClick}
            onWheel={onWheel}
          >
            {items.map((item, i) => {
              const { src, width, height } = photo(item.name);
              return (
                <div key={item.name} className="viewer-slide">
                  <div
                    className="viewer-frame"
                    style={{ "--ratio": width / height, backgroundImage: item.low ? `url("${item.low}")` : undefined } as CSSProperties}
                  >
                    {Math.abs(i - index) <= 1 && (
                      <Image
                        src={src} alt="" fill draggable={false} loading="eager" quality={82}
                        sizes={near ? "180vw" : `(min-width: 1024px) ${width > height ? 84 : 47}vw, 100vw`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div ref={ui} className="viewer-ui">
            <p aria-hidden className="viewer-count nums">{index + 1} sur {items.length}</p>
            <button type="button" ref={closer} onClick={close} aria-label="Fermer la photo" className="viewer-button viewer-close">
              <X aria-hidden size={22} strokeWidth={1.5} />
            </button>
            <p aria-live="polite" className="sr-only">Photo {index + 1} sur {items.length}&nbsp;: {photo(current.name).alt}</p>
            <div className="viewer-steps">
              <button type="button" onClick={() => go(goal.current - 1)} aria-disabled={index === 0} aria-label="Photo précédente" className="viewer-button">
                <ChevronLeft aria-hidden size={22} strokeWidth={1.5} />
              </button>
              <button type="button" onClick={() => go(goal.current + 1)} aria-disabled={index === items.length - 1} aria-label="Photo suivante" className="viewer-button">
                <ChevronRight aria-hidden size={22} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
