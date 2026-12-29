import { originalSrc, plates, type PlatedName } from "@/lib/media";
import { platedPhoto } from "@/lib/plates";

/** Les photos à plaque Black Alps, fabriquées une fois pour toutes à la publication. */
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(plates).map((name) => ({ file: `${name}.jpg` }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const name = (await params).file.replace(/\.jpg$/, "") as PlatedName;
  try {
    return new Response(new Uint8Array(await platedPhoto(name)), { headers: { "Content-Type": "image/jpeg" } });
  } catch (error) {
    // Sur Vercel, la publication s'arrête : le site en ligne garde ses photos. Ailleurs, sans réseau, l'original suffit.
    if (process.env.VERCEL) throw error;
    console.warn(`Photo « ${name} » sans sa plaque.`, error);
    return new Response(null, { status: 307, headers: { Location: originalSrc(name) } });
  }
}
