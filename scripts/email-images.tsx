/**
 * Images d'en-tête des e-mails : le nom de la destination, coupé par le vrai profil d'altitude de la route.
 * La montagne est transparente : elle prend la couleur du message, en clair comme en sombre.
 *
 * À relancer quand lib/routes.ts ou le logo change : npx tsx scripts/email-images.tsx
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { sample } from "@/components/routes/geometry";
import { logoPaths } from "@/components/ui/logo";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { destinations, type Destination } from "@/lib/routes";

const OUT = join(process.cwd(), "public/email");
const SCALE = 2;
const W = 600;
/** Marge du texte dans le message : la route commence et finit sur la même ligne. */
const X = 32;
const LAQUE = "#0a0a0a";
const NEIGE = "#ffffff";
/** La route suit la limite entre le noir et la couleur du message : un gris moyen se lit des deux côtés, en clair comme en sombre. */
const ROUTE = "#8f8f8f";

/** Un seul mot quand c'est possible : il est écrit en très grand. `aller` et `retour` : hauteur de la ligne d'écriture, pour que la montagne morde sur le mot sans le cacher. */
const words: Record<string, { text: string; size: number; aller: number; retour: number }> = {
  zermatt: { text: "Zermatt", size: 124, aller: 226, retour: 230 },
  verbier: { text: "Verbier", size: 131, aller: 236, retour: 230 },
  "geneve-aeroport": { text: "Genève", size: 126, aller: 246, retour: 246 },
  "crans-montana": { text: "Crans-Montana", size: 66, aller: 186, retour: 178 },
  "sion-aeroport": { text: "Sion", size: 168, aller: 262, retour: 262 },
  "saas-fee": { text: "Saas-Fee", size: 105, aller: 218, retour: 216 },
  "milan-malpensa": { text: "Milan", size: 150, aller: 228, retour: 230 },
  "zurich-aeroport": { text: "Zurich", size: 143, aller: 230, retour: 234 },
  lausanne: { text: "Lausanne", size: 104, aller: 242, retour: 242 },
  berne: { text: "Berne", size: 148, aller: 236, retour: 236 },
};

function Logo({ width, x, y }: { width: number; x: number; y: number }) {
  const logo = width > 200 ? logoPaths.large : logoPaths.small;
  const [, , lw, lh] = logo.viewBox.split(" ").map(Number);
  return (
    <svg width={width * SCALE} height={(width * SCALE * lh) / lw} viewBox={logo.viewBox} fill="none" style={{ position: "absolute", left: x * SCALE, top: y * SCALE }}>
      <path d={logo.ridge} stroke={NEIGE} strokeWidth={logo.stroke} strokeMiterlimit={8} />
      <path d={logo.name} fill={NEIGE} />
      <path d={logo.transport} fill={NEIGE} />
    </svg>
  );
}

/** Le relief, en points de l'image. Mêmes proportions que le résumé de réservation du site. */
function relief(d: Destination, back: boolean, height: number) {
  const alts = sample(d).filter((_, i) => i % 3 === 0);
  if (back) alts.reverse();
  const low = Math.min(...alts);
  const span = Math.max(700, Math.max(...alts) - low);
  return alts.map((a, i) => [X + (i / (alts.length - 1)) * (W - 2 * X), height - 22 - ((a - low) / span) * 118] as const);
}
const path = (points: (readonly [number, number])[]) => `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")}`;

/** Dessine le ciel et le texte, puis y découpe la montagne : le masque enlève tout ce qui est sous la ligne. */
async function draw(name: string, height: number, ground: string, sky: React.ReactNode, over: string) {
  const archivo = await readFile(join(process.cwd(), "app/fonts/archivo-og.ttf"));
  const image = new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: LAQUE, color: NEIGE, fontFamily: "Archivo" }}>
        {sky}
      </div>
    ),
    { width: W * SCALE, height: height * SCALE, fonts: [{ name: "Archivo", data: archivo, style: "normal", weight: 400 }] },
  );
  const svg = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * SCALE}" height="${height * SCALE}" viewBox="0 0 ${W} ${height}">${body}</svg>`);
  const cut = await sharp(Buffer.from(await image.arrayBuffer()))
    .composite([{ input: svg(`<path d="${ground}" fill="#000"/>`), blend: "dest-out" }])
    .png()
    .toBuffer();
  const png = await sharp(cut)
    .composite([{ input: svg(over) }])
    .png({ palette: true, colours: 48, effort: 10, dither: 0 })
    .toBuffer();
  await writeFile(join(OUT, `${name}.png`), png);
  console.log(`${name}.png`.padEnd(30), `${(png.length / 1024).toFixed(1)} Ko`);
}

async function main() {
  await mkdir(OUT, { recursive: true });

  const H = 300;
  for (const d of destinations) {
    const word = words[d.id];
    if (!word) throw new Error(`Aucun mot pour « ${d.id} » : complétez la liste « words ».`);
    for (const back of [false, true]) {
      const points = relief(d, back, H);
      const [first, last] = [points[0], points[points.length - 1]];
      await draw(
        back ? `${d.id}-retour` : d.id,
        H,
        `${path([[0, first[1]], ...points, [W, last[1]]])} L${W},${H} L0,${H} Z`,
        <>
          <Logo width={132} x={X} y={28} />
          <div style={{ position: "absolute", left: (X - word.size * 0.05) * SCALE, top: ((back ? word.retour : word.aller) - word.size * 0.9) * SCALE, display: "flex", fontSize: word.size * SCALE, lineHeight: 1, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>{word.text}</div>
        </>,
        `<path d="${path(points)}" fill="none" stroke="${ROUTE}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${last[0]}" cy="${last[1]}" r="7" fill="${ROUTE}"/>`,
      );
    }
  }

  // Route inconnue : le logo en grand, et la crête du site. Le tracé est converti point par point pour garder un trait régulier.
  const crest = (name: string, height: number, top: number, scaleY: number, logo: React.ReactNode) => {
    const line = RIDGE_LINE.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${(Number(x) / 2).toFixed(1)},${(top + Number(y) * scaleY).toFixed(1)}`);
    return draw(name, height, `${line} L${W},${height} L0,${height} Z`, logo, `<path d="${line}" fill="none" stroke="${NEIGE}" stroke-width="2" stroke-linejoin="round"/>`);
  };
  await crest("crete", H, 178, 0.5, <Logo width={300} x={X} y={36} />);
  // En-tête bas des e-mails de l'entreprise, qui doivent tenir sur un écran.
  await crest("bandeau", 104, 58, 0.2, <Logo width={104} x={X} y={18} />);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
