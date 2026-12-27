import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import sitemap from "@/app/sitemap";
import { businessData } from "@/components/site/json-ld";
import { pageData } from "@/components/site/page-json-ld";
import { langs, localize, routeOf, routes, type Lang } from "@/lib/i18n";
import { alternates, homeDescription } from "@/lib/page-meta";
import { services, site } from "@/lib/site";

const paths = sitemap().map(({ url }) => url.slice(site.url.length));
const read = (...file: string[]) => readFileSync(join(process.cwd(), ...file), "utf8");
/** Les pages d'une langue, par leur dossier : app/(fr) ou app/(en)/en. */
const pagesOf = (lang: Lang) => {
  const root = join(process.cwd(), "app", lang === "fr" ? "(fr)" : "(en)/en");
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !["demande", "[...rest]"].includes(d.name) && readdirSync(join(root, d.name)).includes("page.tsx"))
    .map((d) => d.name);
};

/** Les métadonnées sont lues dans le texte : importer les pages chargerait tout le site. */
function meta(lang: Lang, route: string) {
  const at = lang === "fr" ? 0 : 1;
  const folder = localize(lang, route).slice(1);
  const page = read("app", lang === "fr" ? "(fr)" : "(en)", folder, "page.tsx");
  const shared = /from "@\/components\/pages\/([a-z-]+)"/.exec(page)?.[1];
  if (shared) assert.ok(page.includes(`Meta("${lang}")`), `${folder} : métadonnées dans l'autre langue`);
  const source = shared ? read("components/pages", `${shared}.tsx`) : page;
  const own = (key: string) => {
    const [, plain, fr, en] = new RegExp(`${key}:\\s+(?:\\{ absolute: )?(?:"([^"]+)"|pick\\(lang\\)\\(\\s*"([^"]+)",\\s*"([^"]+)")`).exec(source) ?? [];
    return JSON.parse(`"${plain ?? [fr, en][at] ?? ""}"`) as string;
  };
  const [, named, address] = /alternates\((lang|"fr"|"en"), "([^"]+)"\)/.exec(source) ?? [];
  return { title: own("title"), description: route === "/" ? homeDescription(lang) : own("description"), named: named === "lang" ? lang : named?.slice(1, 3), address };
}

test("le plan du site contient chaque page publique, dans les deux langues, et rien d'autre", () => {
  const wanted = [...["", ...pagesOf("fr")].map((p) => `/${p}`), ...["/en", ...pagesOf("en").map((p) => `/en/${p}`)]];
  assert.deepEqual([...paths].sort(), wanted.sort());
  assert.equal(pagesOf("fr").length, pagesOf("en").length);
});

test("chaque page a son titre, sa description et son adresse officielle", () => {
  const all = langs.flatMap((lang) => routes.map((route) => ({ lang, route, ...meta(lang, route) })));
  for (const { lang, route, title, description, named, address } of all) {
    assert.deepEqual([named, address], [lang, route]);
    assert.ok(title.length >= 10 && title.length <= (route === "/" ? 65 : 48), `titre de ${lang} ${route} : ${title.length} signes`);
    assert.ok(description.length >= 100 && description.length <= 150, `description de ${lang} ${route} : ${description.length} signes`);
  }
  assert.equal(new Set(all.map((m) => m.description)).size, all.length);
  for (const lang of langs) assert.equal(new Set(all.filter((m) => m.lang === lang).map((m) => m.title)).size, routes.length);
});

test("chaque page renvoie à sa traduction, dans les deux sens", () => {
  for (const route of routes) {
    const [fr, en] = [alternates("fr", route), alternates("en", route)];
    assert.deepEqual(fr.languages, en.languages);
    assert.equal(fr.canonical, fr.languages["fr-CH"]);
    assert.equal(en.canonical, fr.languages.en);
    assert.equal(routeOf(en.canonical.slice(site.url.length)), route);
  }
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
  for (const lang of langs)
    for (const route of routes.filter((r) => r !== "/")) {
      const data = pageData(route, lang);
      assert.ok(data, route);
      assert.equal(data.breadcrumb.itemListElement[1].item, site.url + localize(lang, route));
      assert.ok(known.has(data.about["@id"]) && known.has(data.isPartOf["@id"]), route);
    }
  for (const s of services) assert.equal(pageData(s.href)?.about["@id"], `${site.url}${s.href}#service`);
  assert.equal(pageData("/demande"), null);
  assert.equal(pageData("/nimporte"), null);
});
