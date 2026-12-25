# Black Alps Transport

Site de Black Alps Transport Sàrl, transport avec chauffeur à Granges (Valais). Next.js, React, TypeScript, Tailwind, publié sur Vercel.

## Démarrer

```bash
npm install
npm run dev
```

`npm test`, `npm run lint` et `npm run typecheck` vérifient le code.

## Relier l’agenda Google

La réservation et le formulaire de contact passent par une petite application Google Apps Script installée dans le compte Gmail de l’entreprise. Marche à suivre : [docs/CONFIGURATION-AGENDA.md](docs/CONFIGURATION-AGENDA.md).

Tant que `GOOGLE_SCRIPT_URL` et `GOOGLE_SCRIPT_SECRET` ne sont pas renseignés, le site propose WhatsApp et le téléphone à la place.

## Où changer quoi

| Contenu | Fichier |
| --- | --- |
| Téléphone, adresse, réseaux, menu | `lib/site.ts` |
| Véhicules et capacités | `lib/fleet.ts` |
| Photos | `lib/media.ts` |
| Destinations, durées, altitudes | `lib/routes.ts` |
| Délai minimal, horizon, pas horaire | `lib/booking/types.ts` |

Les photos sont encore servies depuis l’hébergement de l’ancien site. Avant de le résilier, il faut les copier dans `public/` et adapter `lib/media.ts`.
