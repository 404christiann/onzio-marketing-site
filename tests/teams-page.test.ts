import { test } from "node:test";
import assert from "node:assert/strict";
import { alternateLanguages, sitemapEntries } from "../src/i18n/locales.ts";
import { buildPageMetadata } from "../src/i18n/metadata.ts";
import { getDictionary } from "../src/i18n/index.ts";
import { siteUrl } from "../src/lib/site-url.ts";

const locales = ["en", "es"] as const;

function leaves(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, `${path}.${index}`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => leaves(item, path ? `${path}.${key}` : key));
  }
  throw new Error(`Unexpected ${typeof value} at ${path}`);
}

test("the sitemap lists /teams and /es/teams, each with en, es and x-default alternates", () => {
  const entries = sitemapEntries(siteUrl);
  const expected = alternateLanguages(siteUrl, "/teams");
  assert.deepEqual(expected, {
    en: `${siteUrl}/teams`,
    es: `${siteUrl}/es/teams`,
    "x-default": `${siteUrl}/teams`,
  });
  for (const url of [`${siteUrl}/teams`, `${siteUrl}/es/teams`]) {
    const entry = entries.find((candidate) => candidate.url === url);
    assert.ok(entry, `${url} is in the sitemap`);
    assert.deepEqual(entry.alternates.languages, expected);
  }
});

test("/teams metadata: each locale's canonical is itself and the hreflang set is reciprocal", () => {
  const canonicals = { en: `${siteUrl}/teams`, es: `${siteUrl}/es/teams` };
  for (const locale of locales) {
    const { title, description } = getDictionary(locale).teams.meta;
    const metadata = buildPageMetadata(locale, "/teams", undefined, { title, description });
    assert.equal(metadata.alternates?.canonical, canonicals[locale]);
    assert.deepEqual(metadata.alternates?.languages, alternateLanguages(siteUrl, "/teams"));
    assert.equal(metadata.alternates?.languages?.["x-default"], canonicals.en);
    assert.equal(metadata.openGraph?.url, canonicals[locale]);
    assert.equal(metadata.title, title);
    assert.equal(metadata.description, description);
  }
});

test("the Teams page has its own title and description in both locales", () => {
  const en = getDictionary("en").teams.meta;
  const es = getDictionary("es").teams.meta;
  assert.notEqual(en.title, getDictionary("en").meta.title);
  assert.notEqual(es.title, en.title);
  assert.notEqual(es.description, en.description);
});

test("the Teams dictionary has no em or en dashes in either locale", () => {
  for (const locale of locales) {
    for (const [path, text] of leaves(getDictionary(locale).teams, "teams")) {
      assert.doesNotMatch(text, /[\u2013\u2014]/, `${locale}.${path} has an em or en dash`);
    }
  }
});

test("the Teams dictionary says team, never club (proper names like Rose City Futbol Club excepted)", () => {
  for (const locale of locales) {
    for (const [path, text] of leaves(getDictionary(locale).teams, "teams")) {
      const withoutNames = text.replace(/Rose City Futbol Club/gi, "");
      assert.doesNotMatch(withoutNames, /\bclub(es)?\b/i, `${locale}.${path} says club`);
    }
  }
});

test("the Teams dictionary never says coming soon", () => {
  for (const locale of locales) {
    for (const [path, text] of leaves(getDictionary(locale).teams, "teams")) {
      assert.doesNotMatch(text, /coming soon|pr[oó]ximamente/i, `${locale}.${path} says coming soon`);
    }
  }
});

test("the Teams page does not call Onzio a website builder", () => {
  for (const locale of locales) {
    for (const [path, text] of leaves(getDictionary(locale).teams, "teams")) {
      assert.doesNotMatch(text, /website builder|site builder|constructor de (sitios|p[aá]ginas)/i, `${locale}.${path}`);
    }
  }
});

test("the Teams page keeps the plan's section headlines", () => {
  const en = getDictionary("en").teams;
  assert.equal(en.hero.title, "A team website your staff can update in minutes.");
  assert.equal(en.hero.caption, "Rose City FC · UPSL Premier SoCal North · Pasadena.");
  assert.equal(en.features.title, "Everything fans look for.");
  assert.equal(en.scorePosting.title, "Final whistle. Score posted.");
  assert.equal(en.close.title, "Tell us about your team.");
  assert.equal(`${en.close.leaguesPrompt} ${en.close.leaguesLink}`, "Run a league? See leagues");

  const es = getDictionary("es").teams;
  assert.equal(es.hero.title, "La página de tu equipo, actualizada por tu staff en minutos.");
  assert.equal(es.features.title, "Todo lo que buscan los aficionados.");
  assert.equal(es.scorePosting.title, "Silbatazo final. Marcador publicado.");
  assert.equal(es.close.title, "Cuéntanos de tu equipo.");
  assert.equal(`${es.close.leaguesPrompt} ${es.close.leaguesLink}`, "¿Diriges una liga? Ver ligas");
});

test("the Teams page lists the same six website rows in both locales", () => {
  const en = getDictionary("en").teams.features.items;
  const es = getDictionary("es").teams.features.items;
  assert.deepEqual(en.map((item) => item.title), ["Homepage", "Roster", "Schedule and results", "Match day", "News", "Shop and sponsors"]);
  assert.equal(es.length, en.length);
});
