import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sitemap from "@/app/sitemap";
import { businessData } from "@/components/site/json-ld";
import { pageData } from "@/components/site/page-json-ld";
import { services, site } from "@/lib/site";

const paths = sitemap().map(({ url }) => url.slice(site.url.length));
/** Le bloc `metadata` est lu dans le texte : importer les pages chargerait tout le site. */
const meta = (path: string) => {
  const source = readFileSync(join(process.cwd(), "app", path.endsWith(".tsx") ? path : join(path, "page.tsx")), "utf8");
  const read = (key: RegExp) => JSON.parse(`"${key.exec(source)?.[1] ?? ""}"`) as string;
  return { title: read(/title: (?:\{ absolute: )?"([^"]+)"/), description: read(/description:\s+"([^"]+)"/), canonical: read(/canonical: `\$\{site\.url\}([^`]+)`/) };
};

test("le plan du site contient chaque page publique, et rien d'autre", () => {
  const routes = readdirSync(join(process.cwd(), "app"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && readdirSync(join(d.parentPath, d.name)).includes("page.tsx") && d.name !== "demande")
    .map((d) => `/${d.name}`);
  assert.deepEqual([...paths].sort(), ["", ...routes].sort());
});

test("chaque page a son titre, sa description et son adresse officielle", () => {
  const all = paths.map(meta);
  for (const [i, m] of all.entries()) {
    assert.equal(m.canonical, paths[i] || "/");
    assert.ok(m.title.length >= 10 && m.title.length <= 48, `titre de ${paths[i]} : ${m.title.length} signes`);
    assert.ok(m.description.length >= 100 && m.description.length <= 150, `description de ${paths[i]} : ${m.description.length} signes`);
  }
  assert.equal(new Set(all.map((m) => m.title)).size, all.length);
  assert.equal(new Set(all.map((m) => m.description)).size, all.length);
});

test("la description par défaut est celle de l'accueil", () => {
  assert.equal(meta("layout.tsx").description, meta("").description);
});

test("données structurées : un fil d'Ariane par page, et des renvois qui existent", () => {
  const known = new Set<string>();
  const collect = (value: unknown) => {
    if (typeof value !== "object" || value === null) return;
    const { "@id": id, "@type": type } = value as Record<string, unknown>;
    if (type && typeof id === "string") known.add(id);
    Object.values(value).forEach(collect);
  };
  collect(businessData);
  for (const path of paths.filter(Boolean)) {
    const data = pageData(path);
    assert.ok(data, path);
    assert.equal(data.breadcrumb.itemListElement[1].item, site.url + path);
    assert.ok(known.has(data.about["@id"]) && known.has(data.isPartOf["@id"]), path);
  }
  for (const s of services) assert.equal(pageData(s.href)?.about["@id"], `${site.url}${s.href}#service`);
  assert.equal(pageData("/demande"), null);
  assert.equal(pageData("/nimporte"), null);
});
