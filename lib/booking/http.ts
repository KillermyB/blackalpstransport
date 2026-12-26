/** Garde-fous communs aux routes d'API : origine, taille, cadence. */

const MAX_BODY_BYTES = 16 * 1024;
export const DAY_MS = 86_400_000;

export function json(body: unknown, status = 200, cacheControl = "private, no-store"): Response {
  return Response.json(body, { status, headers: { "Cache-Control": cacheControl } });
}

/**
 * Seules les pages du site peuvent envoyer un formulaire. On compare Origin à
 * l'hôte appelé, sans liste d'adresses : les URL d'aperçu Vercel fonctionnent aussi.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false; // « null » ou en-tête mal formé
  }
  return [request.headers.get("x-forwarded-host"), request.headers.get("host")].some((h) => h?.toLowerCase() === host);
}

export type BodyResult = { ok: true; data: unknown } | { ok: false; status: 400 | 413 | 415 };

/** Lit le JSON en s'arrêtant dès que la limite est dépassée, sans se fier à Content-Length. */
export async function readJson(request: Request): Promise<BodyResult> {
  const type = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return { ok: false, status: 415 };
  if (!request.body) return { ok: false, status: 400 };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
    return { ok: true, data: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    return { ok: false, status: 400 };
  }
}

/** Champ piège rempli : un robot, ou un remplissage automatique trop zélé. À refuser clairement, jamais à avaler. */
export function isTrapped(data: unknown): boolean {
  const value = (data as { ba_controle?: unknown } | null)?.ba_controle;
  return typeof value === "string" && value.trim() !== "";
}

/** Sur Vercel, x-forwarded-for est réécrit par la plateforme et ne peut pas être falsifié. */
function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "inconnue";
}

const hits = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 5000;

/**
 * Limite légère par adresse IP, en mémoire. Chaque instance du serveur a son
 * propre compteur, remis à zéro à son redémarrage : cela freine un envoi répété,
 * pas une attaque distribuée. Pour une limite stricte, ajouter une règle dans le
 * pare-feu Vercel sur /api/*.
 */
export function isRateLimited(request: Request, scope: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const key = `${scope}:${clientIp(request)}`;
  const entry = hits.get(key);
  if (entry && entry.resetAt > now) {
    entry.count += 1;
    return entry.count > max;
  }
  if (hits.size >= MAX_KEYS) {
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
    if (hits.size >= MAX_KEYS) hits.clear();
  }
  hits.set(key, { count: 1, resetAt: now + windowMs });
  return false;
}
