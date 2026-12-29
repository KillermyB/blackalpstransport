import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { say } from "@/lib/messages";
import { phoneIn, site } from "@/lib/site";

const root = process.cwd();
const api = readdirSync(join(root, "app/api"), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith("route.ts") && !f.startsWith("demande") && !f.startsWith("disponibilites"));
const files = [
  ...["types", "rules", "time"].map((f) => `lib/booking/${f}.ts`),
  ...["schedule.ts", "draft.ts", "booking-form.tsx"].map((f) => `components/booking/${f}`),
  "components/contact/contact-form.tsx",
  "components/reviews/message.ts",
  ...api.map((f) => `app/api/${f}`),
];

/** Les phrases écrites en dur, avec des valeurs à la place des variables. Celles déjà traduites sur place, `t("…", "…")`, sont retirées. */
function sentences(file: string): string[] {
  const code = readFileSync(join(root, file), "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "").replace(/\b(?:t|pick\(lang\))\(\s*(["`])(?:(?!\1)[\s\S])*\1,\s*(["`])(?:(?!\2)[\s\S])*\2,?\s*\)/g, "");
  return [...code.matchAll(/(["`])((?:(?!\1)[^\n\\]|\\.)*)\1/g)]
    .map((m) => m[2].replace(/\\u00A0/g, "\u00A0"))
    .filter((s) => /^[A-ZÀÉ].*[a-zé] .*\.$/.test(s))
    .map((s) => s
      .replace("${site.phone}", site.phone)
      .replace("${site.email}", site.email)
      .replace(/\$\{back \? "du retour" : "du départ"\}/, "du retour")
      .replace(/\$\{[^}]*\}/g, "7"));
}

test("chaque message d'erreur a sa traduction", () => {
  const all = files.flatMap((f) => sentences(f).map((s) => [f, s]));
  assert.ok(all.length > 45, `${all.length} messages relevés`);
  for (const [file, french] of all) {
    const english = say("en", french);
    assert.notEqual(english, french, `${file} : ${french}`);
    assert.doesNotMatch(english, /[{}#«»]|079/);
    assert.equal(say("fr", french), french);
  }
});

test("les nombres et nos coordonnées suivent", () => {
  assert.equal(say("en", "Ce véhicule accepte 7\u00A0passagers au maximum."), "This vehicle takes up to 7 passengers.");
  assert.equal(say("en", `Pour un départ dans moins de 12\u00A0heures, appelez-nous au ${site.phone}.`), `To leave in less than 12 hours, call us on ${phoneIn("en")}.`);
  assert.equal(say("en", "Already in English."), "Already in English.");
  assert.equal(say("en", undefined), undefined);
});
