import { boxOf, flight, frame, hold, pointAt, readLine, scaled, type Box, type Line, type Room, type View } from "./map-camera";
import { legs, suisse, train, trips, valais, valaisFrame, world } from "./map-data";

const LAQUE = "#0a0a0a";
const NEIGE = "#ffffff";

export const roads = new Map<string, Line>(Object.entries(trips).map(([id, t]) => [id, readLine(t.via.map((leg) => legs[leg]))]));
const rail = readLine([train]);
export const home = roads.values().next().value!.points[0];
/** Là où se pose le nom : la fin de la route, ou la gare de Zermatt au bout du train. */
export const goal = (id: string): [number, number] => {
  const line = id === "zermatt" ? rail : roads.get(id)!;
  return line.points[line.points.length - 1];
};
const extent = (id: string): Box => boxOf([...roads.get(id)!.points, goal(id)]);
const everything = boxOf([...roads.values()].flatMap((r) => boxOf(r.points)).flatMap((b) => [[b.x0, b.y0], [b.x1, b.y1]] as [number, number][]));
const longest = Math.max(...[...roads.values()].map((r) => r.total));

const beside = (p: { x: number; y: number }, id: string) => roads.get(id)!.points.some(([x, y]) => Math.hypot(x - p.x, y - p.y) < 1800);

/** Les noms posés sur la carte, tenus à leur place à chaque image. `at` : visible une fois cette part de la route faite. */
export type Pin = { el: HTMLElement; x: number; y: number; trip?: string; at?: number; width?: number; lean?: number; rise?: number; state?: string };
type Layer = "base" | "valais" | "fine";
type Images = { base: [large: string, small: string]; valais: [large: string, small: string] };
/** Ce que la page réserve autour de la carte, et ce qui y est posé : aucun nom ne passe dessous. */
export type Around = Pick<Room, "left" | "top" | "right" | "bottom"> & { blocks: Box[] };

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const inOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t: number) => 1 - (1 - t) ** 3;
const cross = (a: Box, b: Box) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;

/** Dessine la carte dans un canevas, et n'y touche que lorsque quelque chose bouge. */
export class MapStage {
  private ctx: CanvasRenderingContext2D;
  private view: View = { x: world.width / 2, y: world.height / 2, k: 0.03 };
  private size = { width: 0, height: 0, ratio: 1 };
  /** Là où la caméra se rend : des clics rapprochés sur « + » s'ajoutent au lieu de se perdre. */
  private aim: View = this.view;
  private images: Partial<Record<Layer, ImageBitmap | HTMLImageElement>> = {};
  private since = { base: 1, valais: 0, fine: 0 };
  /** Relief fin du Valais, demandé au premier choix seulement. */
  private fine?: string;
  private paths = {
    land: new Path2D(suisse), canton: new Path2D(valais), rail: this.path(rail),
    roads: new Map([...roads].map(([id, line]) => [id, this.path(line)])),
    all: new Path2D(),
  };
  private selected: string | null = null;
  private hovered: string | null = null;
  /** Distance révélée du réseau à la première apparition, et part faite du trajet choisi. */
  private opened = 0;
  private driven = 0;
  private lit = 0;
  /** Vrai dès que le visiteur a déplacé ou agrandi la carte : un changement de taille ne la recadre plus. */
  private moved = false;
  private dragged = false;
  private tasks = new Map<string, { start: number; ms: number; step: (t: number) => void; done?: () => void }>();
  private frame = 0;
  private pins: Pin[] = [];
  private blocks: Box[] = [];

  constructor(private canvas: HTMLCanvasElement, private around: () => Around, private onMoved: (moved: boolean) => void) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
    for (const p of this.paths.roads.values()) this.paths.all.addPath(p);
  }

  private path({ points }: Line) {
    const p = new Path2D();
    points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    return p;
  }

  /** Les images ne sont demandées que lorsque la carte approche. */
  load({ base, valais }: Images) {
    const wide = this.canvas.clientWidth * Math.min(devicePixelRatio, 2) >= 1300;
    this.fetch("base", base[wide ? 0 : 1]);
    this.fetch("valais", valais[1]);
    if (wide) this.fine = valais[0];
    if (this.selected) this.refine();
  }

  private refine() {
    if (this.fine) this.fetch("fine", this.fine);
    this.fine = undefined;
  }

  private fetch(key: Layer, src: string) {
    const show = (img: ImageBitmap | HTMLImageElement) => {
      this.images[key] = img;
      if (key !== "base") this.run(key, calm() ? 0 : 400, (t) => { this.since[key] = t; });
      this.ask();
    };
    // Décodée hors du fil principal : dessiner une image encore compressée fige la page.
    void globalThis.fetch(src).then((r) => r.blob()).then((b) => createImageBitmap(b)).then(show).catch(() => {
      const img = new Image();
      img.onload = () => show(img);
      img.src = src;
    });
  }

  setPins(pins: Pin[]) {
    const rank = (p: Pin) => (p.at !== undefined ? 2 : p.trip ? 1 : 0);
    this.pins = [...pins].sort((a, b) => rank(a) - rank(b));
    this.ask();
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas;
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (width === this.size.width && height === this.size.height && ratio === this.size.ratio) return;
    this.size = { width, height, ratio };
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.blocks = this.around().blocks;
    if (!this.moved) {
      this.tasks.delete("camera");
      this.view = this.framed(this.selected);
    }
    // Un canevas redimensionné est vide : il est redessiné dans la même image.
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.draw();
  }

  /** Première apparition : les routes partent de Granges, toutes ensemble. */
  open() {
    if (calm()) this.opened = longest;
    else this.run("open", 2200, (t) => { this.opened = longest * (1 - (1 - t) ** 2.4); });
    this.ask();
  }

  select(id: string | null) {
    this.selected = id;
    this.hovered = null;
    this.tasks.delete("open");
    this.opened = longest;
    this.setMoved(false);
    this.driven = 0;
    for (const pin of this.pins) pin.el.toggleAttribute("data-near", Boolean(id && pin.trip && pin.trip !== id && pin.at === undefined && beside(pin, id)));
    const ms = this.fly(this.framed(id));
    if (!id) return;
    this.refine();
    if (calm()) this.driven = 1;
    // La voiture part pendant que la caméra se pose ; un long trajet prend un peu plus de temps.
    else this.run("drive", 1100 + roads.get(id)!.total / 14, (t) => { this.driven = inOut(t); }, undefined, ms * 0.55);
    this.ask();
  }

  hover(id: string | null) {
    if (this.hovered === id) return;
    this.hovered = id;
    this.lit = calm() ? 1 : 0;
    if (id && !calm()) this.run("light", 650, (t) => { this.lit = 1 - (1 - t) ** 3; });
    this.ask();
  }

  /** `at` : le point visé, à l'écran. Sans lui, Granges garde sa place ; après un glissement, c'est le milieu de la carte. */
  zoom(by: number, at?: { x: number; y: number }) {
    const { width, height } = this.size;
    const from = !at && this.tasks.has("camera") ? this.aim : this.view;
    const k = Math.min(this.most() * 1.6, Math.max(this.framed(null).k * 0.8, from.k * by));
    const free = this.place();
    const p = at ?? { x: (free.left + width - free.right) / 2, y: (free.top + height - free.bottom) / 2 };
    const target = at || this.dragged
      ? { x: from.x + (p.x - width / 2) / from.k, y: from.y + (p.y - height / 2) / from.k }
      : { x: home[0], y: home[1] };
    const next = hold(scaled(from, k, target), everything, free);
    if (at) {
      this.dragged = true;
      this.put(next);
    } else this.fly(next, out);
    this.setMoved(true);
    this.refine();
  }

  pan(dx: number, dy: number) {
    this.dragged = true;
    this.put(hold({ ...this.view, x: this.view.x - dx / this.view.k, y: this.view.y - dy / this.view.k }, everything, this.place()));
    this.setMoved(true);
  }

  /** Remet dans le cadre le trajet choisi, ou tout le réseau. */
  recenter() {
    this.setMoved(false);
    this.fly(this.framed(this.selected));
  }

  /** Relit la place des boutons et des crédits, quand l'un d'eux paraît ou se retire. */
  measure() {
    this.blocks = this.around().blocks;
    this.ask();
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.tasks.clear();
  }

  /** Jamais plus près que 36 km de large environ : au-delà, le relief n'a plus de détail à montrer. */
  private most = () => Math.max(300, this.size.width - this.place().left) / 2750;
  private place = () => ({ ...this.around(), width: this.size.width, height: this.size.height });
  private framed = (id: string | null) => frame(id ? extent(id) : everything, this.place(), this.most());

  private setMoved(moved: boolean) {
    if (!moved) this.dragged = false;
    if (moved === this.moved) return;
    this.moved = moved;
    this.onMoved(moved);
  }

  private put(to: View) {
    this.tasks.delete("camera");
    this.view = this.aim = to;
    this.ask();
  }

  private fly(to: View, ease = inOut) {
    if (calm()) {
      this.put(to);
      return 0;
    }
    const path = flight(this.view, to, Math.max(this.size.width, this.size.height));
    const ms = Math.min(2000, Math.max(450, path.length * 900));
    this.aim = to;
    this.run("camera", ms, (t) => { this.view = path.at(ease(t)); });
    return ms;
  }

  private run(name: string, ms: number, step: (t: number) => void, done?: () => void, wait = 0) {
    this.tasks.set(name, { start: performance.now() + wait, ms, step, done });
    this.ask();
  }

  private ask() {
    this.frame ||= requestAnimationFrame((now) => {
      this.frame = 0;
      for (const [name, task] of this.tasks) {
        const t = task.ms ? Math.min(1, (now - task.start) / task.ms) : 1;
        if (t < 0) continue;
        task.step(t);
        if (t === 1) {
          this.tasks.delete(name);
          task.done?.();
        }
      }
      this.draw();
      if (this.tasks.size) this.ask();
    });
  }

  private draw() {
    const { ctx, view, paths } = this;
    const { width, height, ratio } = this.size;
    if (!width) return;
    const [left, top] = [width / 2 - view.x * view.k, height / 2 - view.y * view.k];
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = LAQUE;
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = "high";
    if (this.images.base) ctx.drawImage(this.images.base, left, top, world.width * view.k, world.height * view.k);
    const [x0, y0, x1, y1] = valaisFrame;
    for (const key of ["valais", "fine"] as const) {
      const img = this.images[key];
      if (!img || (key === "valais" && this.since.fine === 1)) continue;
      ctx.globalAlpha = this.since[key];
      ctx.drawImage(img, left + x0 * view.k, top + y0 * view.k, (x1 - x0) * view.k, (y1 - y0) * view.k);
    }

    const px = 1 / view.k;
    ctx.setTransform(ratio * view.k, 0, 0, ratio * view.k, left * ratio, top * ratio);
    ctx.lineJoin = ctx.lineCap = "round";
    const stroke = (path: Path2D, color: string, line: number, alpha = 1, dash: number[] = []) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = line * px;
      ctx.setLineDash(dash);
      ctx.stroke(path);
    };
    stroke(paths.land, NEIGE, 1, 0.3);
    stroke(paths.canton, NEIGE, 1, 0.42);

    // Le réseau : un liseré noir le détache des arêtes claires.
    const shown = this.opened < longest ? [this.opened, longest * 2] : [];
    const quiet = Boolean(this.selected || this.hovered);
    if (this.opened) {
      stroke(paths.all, LAQUE, 4.5, 0.7, shown);
      stroke(paths.all, quiet ? "#7a7a7a" : NEIGE, quiet ? 1.25 : 1.75, 1, shown);
    }
    const trail = (id: string, part: number, head: boolean, width = 4.5) => {
      const line = roads.get(id)!;
      const path = paths.roads.get(id)!;
      const dash = part < 1 ? [line.total * part, line.total * 2] : [];
      if (part <= 0) return;
      stroke(path, LAQUE, width + 5, 0.8, dash);
      stroke(path, NEIGE, width, 1, dash);
      if (id === "zermatt" && part === 1) stroke(paths.rail, NEIGE, width - 0.5, 1, [0.01, 7 * px]);
      if (!head || part >= 1) return;
      const [x, y] = pointAt(line, line.total * part);
      ctx.beginPath();
      ctx.arc(x, y, 6 * px, 0, 7);
      ctx.fillStyle = NEIGE;
      ctx.fill();
    };
    if (this.selected) trail(this.selected, this.driven, true);
    if (this.hovered && this.hovered !== this.selected) trail(this.hovered, this.lit, false, this.selected ? 2.5 : 4.5);

    // Vue de loin, les noms autour de Granges se toucheraient, et la route barrerait celui de Granges : il passe au-dessus.
    const far = view.k < 0.045;
    this.canvas.parentElement!.toggleAttribute("data-far", far);
    const taken: Box[] = [];
    // Granges et l'arrivée d'abord : un lieu traversé cède sa place, puis se tait s'il n'en trouve pas.
    for (const pin of this.pins) {
      const [x, y] = [left + pin.x * view.k, top + pin.y * view.k];
      pin.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      const stop = pin.at !== undefined;
      if (!pin.trip) for (const [side, on] of [["gmap-n", far], ["gmap-e", !far]] as const) pin.el.classList.toggle(side, on);
      const ready = stop ? pin.trip === this.selected && this.driven >= pin.at! : !pin.trip || this.opened >= roads.get(pin.trip)!.total * 0.98;
      pin.el.toggleAttribute("data-ready", ready);
      pin.el.toggleAttribute("data-out", x < 0 || y < 0 || x > width || y > height);
      if (ready) this.settle(pin, x, y, stop, taken);
    }
  }

  /** Près d'un bord ou d'un autre nom, un nom posé à côté de son point passe de l'autre côté ; un nom centré se décale. */
  private settle(pin: Pin, x: number, y: number, stop: boolean, taken: Box[]) {
    const text = pin.el.firstElementChild as HTMLElement;
    const state = `${pin.el.dataset.on} ${pin.el.className} ${this.size.width}`;
    if (pin.state !== state || !pin.width) {
      const side = /gmap-(ne|nw|se|sw|e|w|n|s)(?= |$)/.exec(pin.el.className)?.[1] ?? "e";
      pin.state = state;
      pin.width = text.offsetWidth;
      pin.lean = side.endsWith("e") ? 1 : side.endsWith("w") ? -1 : 0;
      pin.rise = side.startsWith("n") ? -1 : side.startsWith("s") ? 1 : 0;
    }
    const [w, far, edge] = [pin.width, this.size.width, 6];
    if (!w) return;
    let [lean, shift] = [pin.lean!, 0];
    const inside = (l: number) => (l > 0 ? x + 10 + w <= far - edge : x - 10 - w >= edge);
    const middle = y + pin.rise! * 18;
    const box = (l: number): Box => {
      const x0 = l > 0 ? x + 8 : l < 0 ? x - 8 - w : x + shift - w / 2;
      return { x0, x1: x0 + w, y0: middle - 9, y1: middle + 9 };
    };
    // Une arrivée ne cède qu'aux boutons et aux crédits ; un lieu traversé, aussi aux autres noms.
    const free = (l: number) => !this.blocks.some((b) => cross(box(l), b)) && !(stop && taken.some((b) => cross(box(l), b)));
    if (lean) {
      if (!inside(lean) || (!free(lean) && inside(-lean) && free(-lean))) lean = -lean;
    } else {
      shift = Math.max(0, edge - (x - w / 2)) - Math.max(0, x + w / 2 - (far - edge));
      text.style.setProperty("--dx", `${shift.toFixed(1)}px`);
    }
    pin.el.toggleAttribute("data-flip", lean !== pin.lean);
    const mute = !free(lean);
    pin.el.toggleAttribute("data-mute", mute);
    // Seuls comptent les noms visibles, et l'anneau de Granges : les autres arrivées se taisent quand un trajet est choisi.
    if (!pin.trip) taken.push({ x0: x - 12, x1: x + 12, y0: y - 12, y1: y + 12 });
    if (!mute && (!this.selected || stop || !pin.trip || pin.trip === this.selected)) taken.push(box(lean));
  }
}
