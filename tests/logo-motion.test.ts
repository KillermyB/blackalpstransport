import assert from "node:assert/strict";
import { test } from "node:test";
import { litPath, pointsOf, raise, toPath, yAt } from "@/components/ui/logo-motion";
import { logoPaths } from "@/components/ui/logo";

const points = pointsOf(logoPaths.small.ridge);

test("la crête au repos est exactement celle du logo", () => {
  for (const { ridge } of Object.values(logoPaths)) assert.equal(toPath(raise(pointsOf(ridge), 300, 0)), ridge);
});

test("le sommet survolé se lève, les bouts et les creux restent en place", () => {
  const top = points.findIndex((p) => p.y === 0);
  const raised = raise(points, points[top].x, 1);
  assert.ok(points[top].y - raised[top].y > 25);
  assert.deepEqual(raised[0], points[0]);
  assert.deepEqual(raised.at(-1), points.at(-1));
  const valley = points.findIndex((p) => p.y === 128);
  assert.ok(points[valley].y - raise(points, points[valley].x, 1)[valley].y < 5);
});

test("la partie éclairée s'arrête sous le point", () => {
  assert.equal(litPath(points, 0), "M0.0 115.2");
  assert.ok(litPath(points, 300).endsWith(`L300.0 ${yAt(points, 300).toFixed(1)}`));
  assert.equal(litPath(points, points.at(-1)!.x), logoPaths.small.ridge);
});
