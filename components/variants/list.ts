/** Propositions de hero, à comparer sur /variantes. À supprimer une fois le choix fait. */
export const variants = [
  { id: "0", name: "Actuel", text: "Les quatre saisons coupées par la crête." },
  { id: "1", name: "Couverture", text: "Une seule photo plein écran, comme la une d’un magazine." },
  { id: "2", name: "La montagne en photo", text: "Fond neige. La photo remplit la montagne du logo." },
  { id: "3", name: "La phrase", text: "La réservation d’abord\u00A0: le visiteur complète une phrase, le relief du trajet suit." },
  { id: "4", name: "Planche", text: "Fond neige, grand titre et photos en hauteur qui se répondent." },
  { id: "5", name: "La flotte en scène", text: "Quatre véhicules en grandes lettres, chacun avec sa photo." },
] as const;

/** Hero à fond clair : l'en-tête y passe en noir. */
export const lightVariants = ["/variantes/2", "/variantes/3", "/variantes/4"];
