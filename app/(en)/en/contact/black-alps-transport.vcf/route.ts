import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { companyCard } from "@/components/contact/vcard";

/** Écrite une fois, à la construction du site. */
export const dynamic = "force-static";

export async function GET() {
  const logo = await readFile(join(process.cwd(), "public/icon-192.png"));
  return new Response(companyCard(logo.toString("base64"), "en"), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      // « inline » : l'iPhone ouvre directement la fiche, les autres la téléchargent.
      "Content-Disposition": 'inline; filename="black-alps-transport.vcf"',
      "X-Robots-Tag": "noindex",
    },
  });
}
