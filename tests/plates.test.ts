import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { photo, plates, type PlatedName } from "@/lib/media";

const folder = join(process.cwd(), "lib/plates");

test("chaque photo à plaque a sa plaque, entièrement dans la photo", async () => {
  const names = Object.keys(plates) as PlatedName[];
  assert.deepEqual(readdirSync(folder).sort(), names.map((n) => `${n}.png`).sort());
  for (const name of names) {
    const { src, width, height } = photo(name);
    const [x, y] = plates[name];
    const plate = await sharp(join(folder, `${name}.png`)).metadata();
    assert.equal(src, `/photos/${name}.jpg`);
    assert.ok(x + plate.width <= width && y + plate.height <= height, name);
  }
});

test("les photos reprises en haute définition ont la taille annoncée", async () => {
  for (const name of ["v-automne", "v-automne-face"] as const) {
    const { src, width, height } = photo(name);
    const file = await sharp(join(process.cwd(), "public", src)).metadata();
    assert.deepEqual([file.width, file.height], [width, height]);
  }
});
