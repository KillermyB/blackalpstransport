/**
 * Le nom à écrire sur le panneau d'accueil. Il voyage en première ligne du message
 * (components/booking/draft.ts) : la demande et l'agenda n'ont pas de champ pour lui.
 * Même lecture dans integrations/google-apps-script/Code.gs.
 */
export function readBoard(message: string): { panneau: string; message: string } {
  const found = /^Panneau[\u00A0 ]?: ([^\n]{1,200})(?:\n+|$)/.exec(message);
  return found ? { panneau: found[1].trim(), message: message.slice(found[0].length).trim() } : { panneau: "", message };
}
