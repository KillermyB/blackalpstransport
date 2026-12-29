import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { blade, HALF, HEIGHT, mesh, SLOPE, STRIDE } from "@/components/versant/geometry";

const close = (a: number, b: number, tolerance = 1e-6) => assert.ok(Math.abs(a - b) <= tolerance, `${a} au lieu de ${b}`);

describe("le volume du logo", () => {
  for (const side of ["left", "right"] as const) {
    const faces = blade(side);

    it(`${side} : chaque pli part du bord dans la direction de sa pente`, () => {
      for (const { foot, ridge, n } of Object.values(faces).flat()) {
        const width = Math.hypot(ridge[0] - foot[0], ridge[1] - foot[1]);
        close(Math.hypot(...n), 1);
        close((ridge[0] - foot[0]) * n[0] + (ridge[1] - foot[1]) * n[1], width, 1e-6);
      }
    });

    it(`${side} : les trois faces se rejoignent sans fente`, () => {
      const ridges = (name: keyof typeof faces) => faces[name].map(({ ridge }) => ridge.map((v) => v.toFixed(6)).join());
      const inner = new Set(ridges("inner"));
      const shared = [...ridges("outer").slice(0, -1), ...ridges("bottom").slice(1)];
      assert.ok(shared.every((point) => inner.has(point)));
    });

    it(`${side} : la lame va du sommet au coin, sur le sol`, () => {
      const { outer, inner } = faces;
      assert.deepEqual(outer[0].foot.map(Math.round), [0, -HEIGHT]);
      close(Math.abs(outer.at(-1)!.foot[0]), HALF);
      close(inner.at(-1)!.foot[1], 0);
    });
  }

  it("donne des triangles complets, avec des normales de longueur 1", () => {
    const data = mesh(12);
    assert.equal(data.length % (STRIDE * 3), 0);
    for (let i = 0; i < data.length; i += STRIDE) {
      const v = data.subarray(i, i + STRIDE);
      assert.ok(v.every(Number.isFinite));
      for (const at of [3, 6, 9]) close(Math.hypot(v[at], v[at + 1], v[at + 2]), 1, 1e-5);
      close(Math.abs(v[2]), SLOPE * v[12], 1e-4);
    }
  });
});
