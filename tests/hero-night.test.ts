import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nightScript, sunHeight } from "@/components/home/hero-night";
import { sunAt } from "@/lib/sky";

const short = new Function(`return ${sunHeight}`)() as (ms: number) => number;

describe("nuit sur la couverture", () => {
  it("la formule courte suit lib/sky.ts à moins de 0,1° sur dix ans", () => {
    const start = Date.parse("2026-01-01T00:00Z");
    for (let t = start; t < start + 3653 * 86_400_000; t += 7.3 * 3_600_000) {
      const gap = Math.abs(short(t) - sunAt(t).altitude);
      assert.ok(gap < 0.1, `${new Date(t).toISOString()} : ${gap.toFixed(3)}°`);
    }
  });

  it("le script pose data-nuit la nuit et l'enlève le jour", () => {
    const at = (iso: string) => {
      let night: boolean | undefined;
      const parentNode = { toggleAttribute: (name: string, on: boolean) => { assert.equal(name, "data-nuit"); night = on; } };
      new Function("document", "Date", nightScript)({ currentScript: { parentNode } }, { now: () => Date.parse(iso) });
      return night;
    };
    assert.equal(at("2026-12-25T18:00+01:00"), true);
    assert.equal(at("2026-12-25T12:00+01:00"), false);
    assert.equal(at("2026-06-21T21:30+02:00"), false);
    assert.equal(at("2026-06-21T23:30+02:00"), true);
  });
});
