import "server-only";
import { site } from "@/lib/site";

const hostOf = (value: string | undefined) => value?.trim().replace(/^https?:\/\//, "").split("/")[0].toLowerCase() || null;

/**
 * Lien privé envoyé à l'entreprise. Il doit mener au site qui a reçu la demande
 * (aperçu Vercel compris), mais l'en-tête Host vient du visiteur : seules les
 * adresses connues sont acceptées.
 */
export function requestLink(request: Request, jeton: string): string {
  const official = hostOf(site.url)!;
  const production = hostOf(process.env.VERCEL_PROJECT_PRODUCTION_URL);
  const known = [official, official.replace(/^www\./, ""), production, hostOf(process.env.VERCEL_BRANCH_URL), hostOf(process.env.VERCEL_URL)];
  const asked = (request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "").toLowerCase();
  const local = process.env.NODE_ENV !== "production" && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(asked);
  const host = local || known.includes(asked) ? asked : (production ?? official);
  return `${local ? "http" : "https"}://${host}/demande#${jeton}`;
}
