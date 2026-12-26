import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeDraft, readDraft } from "@/components/booking/draft";
import { bookingHref } from "@/components/site/booking-href";
import { mainNav, services } from "@/lib/site";

const draftFrom = (pathname: string, stored = {}) =>
  mergeDraft(stored, readDraft(Object.fromEntries(new URL(bookingHref(pathname), "https://a.ch").searchParams), "2030-01-01"));

test("depuis la page handicap, « Réserver » compte un fauteuil et prend le véhicule adapté", () => {
  const d = draftFrom("/transport-handicap-et-seniors");
  assert.equal(d.vehicule, "pmr");
  assert.equal(d.fauteuils, 1);
  assert.equal(draftFrom("/transport-handicap-et-seniors", { vehicule: "classe-v", choisi: true, passagers: 3 }).vehicule, "pmr");
});

test("depuis le transport sur mesure, « Réserver » ouvre une mise à disposition", () => {
  assert.equal(draftFrom("/transport-sur-mesure").type, "mise-a-disposition");
});

test("ailleurs, le lien reste nu et ne touche pas au brouillon", () => {
  for (const pathname of ["/", ...mainNav.map((n) => n.href), "/voyage-et-loisirs", "/business-et-vip"]) assert.equal(bookingHref(pathname), "/reservation");
});

test("les pages qui donnent un contexte existent toujours dans le menu", () => {
  assert.equal(services.filter((s) => bookingHref(s.href) !== "/reservation").length, 2);
});
