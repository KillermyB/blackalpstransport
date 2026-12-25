import assert from "node:assert/strict";
import { it } from "node:test";
import { sunAt } from "@/lib/sky";

const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 0.05, `${a} contre ${b}`);

/** Références : éphéméride PyEphem (VSOP87), 46.26 N 7.47 E. */
it("soleil à Granges à midi UTC", () => {
  const winter = sunAt(Date.parse("2026-12-21T12:00Z"));
  close(winter.azimuth, 187.76);
  close(winter.altitude, 19.93);
  const summer = sunAt(Date.parse("2026-06-21T12:00Z"));
  close(summer.azimuth, 196.31);
  close(summer.altitude, 66.49);
});
