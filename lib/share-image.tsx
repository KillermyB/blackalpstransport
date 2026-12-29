import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { logoPaths } from "@/components/ui/logo";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { photo, plates, type PhotoName, type PlatedName } from "@/lib/media";
import { platedPhoto } from "@/lib/plates";

export const shareSize = { width: 1200, height: 630 };
export const shareType = "image/jpeg";

const W = shareSize.width;
const H = shareSize.height;
/** Largeur de la photo, à droite : assez pour voir le véhicule entier dans une photo en hauteur. */
const PHOTO = 700;
/** Largeur du fondu qui sort la photo du noir, sans bord. Courbe douce : un dégradé droit laisserait voir où il commence. */
const FADE = 250;
const fade = [[0, 1], [0.2, 0.9], [0.4, 0.68], [0.6, 0.38], [0.8, 0.12], [1, 0]].map(([at, a]) => `rgba(10,10,10,${a}) ${at * 100}%`).join(", ");
/** La crête, plus basse que dans les pages : elle laisse voir les roues. */
const RIDGE = "translate(0 8) scale(1 0.5)";

/** Photo recadrée autour du point `x`, `y` (de 0 à 1). Absente si elle ne se charge pas : l'image reste lisible sans elle. */
async function crop(name: PhotoName, x: number, y: number) {
  try {
    const { src } = photo(name);
    let file: Buffer;
    if (src.startsWith("/photos/") && name in plates) {
      file = await platedPhoto(name as PlatedName);
    } else if (src.startsWith("/")) {
      file = await readFile(join(process.cwd(), "public", src));
    } else {
      const res = await fetch(src, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      file = Buffer.from(await res.arrayBuffer());
    }
    const { data, info } = await sharp(file)
      .rotate()
      .resize({ width: PHOTO, height: H, fit: "outside" })
      .jpeg({ quality: 90 })
      .toBuffer({ resolveWithObject: true });
    const at = (size: number, frame: number, focus: number) => Math.round(Math.max(0, Math.min(size - frame, size * focus - frame / 2)));
    const out = await sharp(data)
      .extract({ left: at(info.width, PHOTO, x), top: at(info.height, H, y), width: PHOTO, height: H })
      .jpeg({ quality: 90 })
      .toBuffer();
    return `data:image/jpeg;base64,${out.toString("base64")}`;
  } catch (error) {
    console.warn(`Image de partage : photo « ${name} » indisponible.`, error);
    return null;
  }
}

/** Corps du titre : environ 21 px dans une vignette de 300 px. Neuf ou dix lettres par ligne, trois lignes au plus. */
const TITLE = 84;

/** Image de partage : le titre et le logo à gauche, une photo de la maison à droite, la crête qui traverse les deux. */
export async function shareImage({ title, photo: name, x = 0.5, y = 0.55 }: { title: string[]; photo: PhotoName; x?: number; y?: number }) {
  // Archivo étirée (licence OFL), figée en TTF : next/og ne lit pas le woff2.
  const [archivo, picture] = await Promise.all([
    readFile(join(process.cwd(), "app/fonts/archivo-og.ttf")),
    crop(name, x, y),
  ]);
  const logo = logoPaths.wide;
  const [, , lw, lh] = logo.viewBox.split(" ").map(Number);
  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: "#0a0a0a", color: "#ffffff", fontFamily: "Archivo" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {picture && <img src={picture} alt="" width={PHOTO} height={H} style={{ position: "absolute", right: 0, top: 0 }} />}
        <div style={{ position: "absolute", left: W - PHOTO, top: 0, width: FADE, height: H, backgroundImage: `linear-gradient(90deg, ${fade})` }} />
        <svg width={W} height={130} viewBox="0 0 1200 130" fill="none" style={{ position: "absolute", left: 0, bottom: 0 }}>
          <path d={`${RIDGE_LINE} L1200,320 L0,320 Z`} transform={RIDGE} fill="#0a0a0a" />
          <path d={RIDGE_LINE} transform={RIDGE} stroke="#ffffff" strokeWidth="4.5" strokeLinejoin="round" />
        </svg>
        <svg width={300} height={(300 * lh) / lw} viewBox={logo.viewBox} fill="none" style={{ position: "absolute", left: 52, top: 48 }}>
          <path d={logo.left} fill="#ffffff" />
          <path d={logo.right} fill="#ffffff" />
          <path d={logo.name} fill="#ffffff" />
          <path d={logo.transport} fill="#ffffff" />
        </svg>
        <div style={{ position: "absolute", left: 52, bottom: title.length > 2 ? 112 : 132, display: "flex", flexDirection: "column", fontSize: TITLE, lineHeight: 1.02, letterSpacing: "-0.035em" }}>
          {title.map((line) => <div key={line}>{line}</div>)}
        </div>
      </div>
    ),
    { ...shareSize, fonts: [{ name: "Archivo", data: archivo, style: "normal", weight: 400 }] },
  );
  // JPEG : WhatsApp n'affiche pas les aperçus trop lourds.
  const jpeg = await sharp(Buffer.from(await image.arrayBuffer())).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": shareType } });
}
