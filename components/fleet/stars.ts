/**
 * Points lumineux relevés un à un sur la photo « v-ciel-etoile » : la position est la vraie.
 * Cinq caractères par point en base 36 : x (2) et y (2) en millièmes de la photo, éclat (1).
 */
const packed =
  "l604y8t05xez07pax08s2m0jth90nkpl0owd80oll611u5w15zhn18f791awa11azms1awca1cm2h1grou1jff61lw781lcrj1sw" +
  "jo1tlal1wx0v1yycz26v5326nf828plo29lp82ap8a2doas2kn6h2mf4v2olgd2oqrm2su2a2tvk62uumb2wme32yphz31i8k33y" +
  "ov36kbm3ceqj3dgmy3db643esgg3kr7w3krjd3mhc73pne53qjhu3tjl93vda53vj5f3vwnv3xgqc41kfb42n4j42x2v45l0n45o" +
  "mi46i7c48mcm48lkr4arhp4au8s4coji4cbpf4fnao4fp644jjnk4jrde4kgf14lsgj4lrj94lt804nk494pt134pnho4rgmp4tb" +
  "3i4uobx4upkm4vs9w4vo1d4yadu50kme50q4l51iib54bfq54e7p55rpn56lh356bjg56n9659q6i59lme5akau5blne5djcj5fh" +
  "3m5fgp95ggen5igqs5jm5h5jhhd5lk8k5nm2k5onl35oeag5oh6x5qn3t5uops5vmcc5yeqs60p6060blk60n9j62sih62pn063l" +
  "oo63fk463jj964h7w64kg568i4q69hqr6ak0b6ajf56cn616cin76ekky6egm76fa3f6gegv6hdjz6ig976iocw6ifp06jj2f6jh" +
  "aq6mhnp6nhc16oikp6oe7d6rnm16rdqp6seph6tgoj6tjjb6tf946ui4q6xees6xmh56xgki6xibk6yh376zk1a6zidb70eiv73b" +
  "8u74b7e75kc575il077h6478emj78df77bd4o7ce327clj07djn67fe997ghaq7gcq27gep67hinw7iekl7kbhv7lhly7mc857mo" +
  "6v7meo37oidu7odbp7pbmz7pccp7pcj87qakq7rbee7rlgy7rchx7te4x7tjo27ufae7velc7vdjj7ybn37ydc980ck981fpy819" +
  "9r81giv82h5w82q7f82ddl83c3w83mi484dgj84bfn84hdt85e8985lq886aiz88hm788cea88fcg8aeb88bcjt8bcai8clh08di" +
  "4p8ejj48fdew8geks8hsou8jddv8jm6s8lccj8mgku8mxjs8ofnt8pcgv8pdpd8pabh8qhet8re9t8rcmp8sdlm8ubk68va7p8wo" +
  "fh8wbgq8wfit8yeln909j591edq92gjz92bgr97fjj98dm799ao29bfix9bci39bgmy9gdi99heh79idjn9kdnw9mlgj9ofi29oc" +
  "k29qelg9qeki9ydksa5f";

export type Star = { x: number; y: number; power: number; delay: number };

/** Durée totale de l’allumage, en millisecondes. */
export const LIGHT_UP = 2600;
/** Temps que met un point pour atteindre son éclat. */
export const STAR_FADE = 320;

export const stars: Star[] = Array.from({ length: packed.length / 5 }, (_, i) => {
  const at = (from: number, to: number) => parseInt(packed.slice(i * 5 + from, i * 5 + to), 36);
  const [x, y] = [at(0, 2) / 1000, at(2, 4) / 1000];
  // Du fond de l’habitacle vers l’avant, avec assez de désordre pour voir chaque point s’allumer.
  const far = 1 - y / 0.37;
  const chance = ((i * 7919) % 101) / 100;
  return { x, y, power: at(4, 5) / 35, delay: (far * 0.55 + chance * 0.45) * (LIGHT_UP - STAR_FADE) };
});
