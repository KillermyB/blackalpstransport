/** Il fait nuit quand le soleil est à plus de quatre degrés sous l'horizon : une demi-heure après le coucher environ. */
export const NIGHT = -4;

/**
 * Hauteur du soleil à Granges, en version courte (Astronomical Almanac, à 0,1° près) : elle doit
 * tenir dans le HTML pour décider avant la première image. Dès que le site est chargé, lib/sky.ts
 * prend le relais ; tests/hero-night.test.ts vérifie que les deux disent la même chose.
 */
export const sunHeight = `function(t){var M=Math,r=M.PI/180,d=t/864e5-10957.5,g=(357.528+.9856003*d)*r,l=(280.46+.9856474*d+1.915*M.sin(g)+.02*M.sin(2*g))*r,e=M.asin(.3978*M.sin(l)),h=(287.93+360.9856474*d)*r-M.atan2(.9175*M.sin(l),M.cos(l));return M.asin(.72248*M.sin(e)+.69139*M.cos(e)*M.cos(h))/r}`;

/** Posé juste avant la photo : la section qui le contient reçoit `data-nuit`. */
export const nightScript = `document.currentScript.parentNode.toggleAttribute("data-nuit",(${sunHeight})(Date.now())<${NIGHT})`;
