import assert from "node:assert/strict";
import { test } from "node:test";
import { front, nearest, seasonAt, wrap } from "../components/home/seasons-year";

test("la saison suit le mois, à l'heure suisse", () => {
  const at = (iso: string) => seasonAt(new Date(iso));
  assert.equal(at("2026-12-25T12:00:00Z"), "hiver");
  assert.equal(at("2027-02-28T12:00:00Z"), "hiver");
  assert.equal(at("2027-02-28T23:30:00Z"), "printemps");
  assert.equal(at("2027-06-01T00:00:00Z"), "ete");
  assert.equal(at("2027-09-15T00:00:00Z"), "automne");
  assert.equal(at("2027-11-30T23:30:00Z"), "hiver");
});

test("on rejoint une saison par le plus court, et l'année tourne", () => {
  assert.equal(nearest(3, 0), 4);
  assert.equal(nearest(0, 3), -1);
  assert.equal(nearest(3, 1), 5);
  assert.equal(nearest(-0.6, 3), -1);
  assert.equal(wrap(-1), 3);
});

test("la crête sort entièrement du cadre aux deux bouts", () => {
  const ys = (clip: string) => clip.slice(8, -1).split(",").slice(0, -2).map((p) => parseFloat(p.split(" ")[1]));
  for (const id of ["printemps", "ete"] as const) {
    assert.ok(ys(front(id, 0).clip).every((y) => y >= 100));
    assert.ok(ys(front(id, 1).clip).every((y) => y <= 0));
  }
  for (const id of ["automne", "hiver"] as const) {
    assert.ok(ys(front(id, 0).clip).every((y) => y <= 0));
    assert.ok(ys(front(id, 1).clip).every((y) => y >= 100));
  }
});
