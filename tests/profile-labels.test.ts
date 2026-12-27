import assert from "node:assert/strict";
import { test } from "node:test";
import { ALT_MAX, labelSizes, placeLabels } from "../components/routes/geometry";
import { destinations } from "../lib/routes";

const LABEL_H = 38;

for (const [name, size] of Object.entries(labelSizes)) {
  test(`étiquettes du profil, mise en page « ${name} » : rien ne se chevauche, rien ne sort du dessin`, () => {
    for (const d of destinations) {
      const placed = placeLabels(d, size);
      const boxes = placed.map((l) => {
        const w = Math.max(l.text.length * 8, 54);
        const x = (l.x / 100) * size.width;
        const left = l.align === "start" ? x : l.align === "end" ? x - w : x - w / 2;
        const bottom = (l.alt / ALT_MAX) * size.height + l.lift;
        return { text: l.text, l: left, r: left + w, b: bottom, t: bottom + LABEL_H };
      });
      for (const [i, a] of boxes.entries()) {
        assert.ok(a.l >= 0 && a.r <= size.width + 1 && a.b >= 0 && a.t <= size.height + size.top, `${d.name} : ${a.text} sort du dessin`);
        for (const o of boxes.slice(i + 1)) {
          assert.ok(a.l >= o.r || a.r <= o.l || a.b >= o.t || a.t <= o.b, `${d.name} : ${a.text} touche ${o.text}`);
        }
      }
      // Le point que l'on déplace, son liseré et son anneau de focus passent sous le nom de l'arrivée.
      const end = placed.find((l) => l.role === "end");
      assert.ok(end && end.lift >= 20, `${d.name} : l'arrivée est nommée, au-dessus du point`);
    }
  });
}
