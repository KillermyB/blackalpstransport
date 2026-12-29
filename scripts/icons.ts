/**
 * Icônes du site, tirées du logo : app/icon.svg, app/favicon.ico, app/apple-icon.png, public/icon-*.png.
 *
 * À relancer quand le logo change : npx tsx scripts/icons.ts
 */
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import { logoPaths } from "@/components/ui/logo";

const { left, right } = logoPaths.wide;
/** Le symbole au milieu du carré. Un triangle paraît trop haut quand il est centré : il descend un peu. `size` : sa largeur, sur 64. */
const icon = (size: number, radius: number) => {
  const k = size / 120;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${radius}" fill="#0a0a0a"/><g fill="#fff" transform="translate(${(32 - size / 2).toFixed(2)} ${(30.6 - 50 * k).toFixed(2)}) scale(${k.toFixed(4)})"><path d="${left}"/><path d="${right}"/></g></svg>`;
};
const png = (svg: string, size: number) => sharp(Buffer.from(svg), { density: 72 * (size / 64) * 2 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** Un fichier .ico : un en-tête, une entrée par taille, puis les PNG. */
function ico(images: { size: number; data: Buffer }[]) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head[at] = head[at + 1] = size;
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((i) => i.data)]);
}

async function main() {
  await writeFile("app/icon.svg", icon(50, 14));
  await writeFile("app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(icon(56, 10), size) })))));
  // iOS et Android arrondissent eux-mêmes, et rognent les bords : fond plein, symbole plus petit.
  await writeFile("app/apple-icon.png", await png(icon(42, 0), 180));
  for (const size of [192, 512]) await writeFile(`public/icon-${size}.png`, await png(icon(40, 0), size));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
