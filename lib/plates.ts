import { readFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { originalSrc, plates, type PlatedName } from "./media";

/**
 * La photo d'origine, avec la plaque Black Alps posée dessus : une plaque noire, le logo et le nom en acier.
 * Chaque plaque est dessinée pour sa photo (perspective, lumière, netteté) ; le reste de l'image n'est pas touché.
 */
export async function platedPhoto(name: PlatedName) {
  const [res, plate] = await Promise.all([
    fetch(originalSrc(name), { signal: AbortSignal.timeout(20_000) }),
    readFile(join(process.cwd(), "lib/plates", `${name}.png`)),
  ]);
  if (!res.ok) throw new Error(`Photo « ${name} » : HTTP ${res.status}`);
  const [left, top] = plates[name];
  return sharp(Buffer.from(await res.arrayBuffer()))
    .rotate()
    .composite([{ input: plate, left, top }])
    .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
    .toBuffer();
}
