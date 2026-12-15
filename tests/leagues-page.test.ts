import { test } from "node:test";
import assert from "node:assert/strict";
import { en } from "../src/i18n/en.ts";
import { es } from "../src/i18n/es.ts";
import { getDictionary } from "../src/i18n/index.ts";
import { alternateLanguages, sitemapEntries } from "../src/i18n/locales.ts";
import { buildPageMetadata } from "../src/i18n/metadata.ts";
import { siteUrl } from "../src/lib/site-url.ts";

function leaves(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, `${path}.${index}`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => leaves(item, path ? `${path}.${key}` : key));
  }
  throw new Error(`Unexpected ${typeof value} at ${path}`);
}

const sections = ["hook", "hub", "setup", "announcements", "assistant", "close"] as const;

const headlines = {
  en: {
    hook: "Your whole league's website, run from your phone or your computer.",
    hub: "Every team, the schedule, standings and results, all in one place.",
    setup: "Set up waivers, registration forms and player ID cards in a few taps.",
    announcements: "Announce playoffs in seconds.",
    assistant: "Just tell Onzio.",
    close: "Your league. Your site. Updated in seconds.",
  },
  es: {
    hook: "Todo el sitio de tu liga, desde tu celular o tu computadora.",
    hub: "Todos los equipos, el calendario, las tablas y los resultados, en un solo lugar.",
    setup: "Configura responsivas, inscripciones y credenciales de jugador en pocos toques.",
    announcements: "Anuncia la liguilla en segundos.",
    assistant: "Solo díselo a Onzio.",
    close: "Tu liga. Tu sitio. Actualizado en segundos.",
  },
} as const;

test("the sitemap lists /leagues and /es/leagues with en, es and x-default alternates", () => {
  const entries = sitemapEntries(siteUrl);
  const expected = alternateLanguages(siteUrl, "/leagues");
  assert.deepEqual(expected, {
    en: `${siteUrl}/leagues`,
    es: `${siteUrl}/es/leagues`,
    "x-default": `${siteUrl}/leagues`,
  });
  for (const url of [`${siteUrl}/leagues`, `${siteUrl}/es/leagues`]) {
    const entry = entries.find((candidate) => candidate.url === url);
    assert.ok(entry, `${url} is not in the sitemap`);
    assert.deepEqual(entry.alternates.languages, expected);
  }
});

test("/leagues comes after /privacy-choices in the sitemap, each locale pair in en then es", () => {
  const urls = sitemapEntries(siteUrl).map((entry) => entry.url);
  const leagues = urls.indexOf(`${siteUrl}/leagues`);
  assert.ok(leagues > urls.indexOf(`${siteUrl}/es/privacy-choices`));
  assert.equal(urls[leagues + 1], `${siteUrl}/es/leagues`);
});

test("the page metadata has the right canonical and reciprocal hreflang in both locales", () => {
  const canonicals = { en: `${siteUrl}/leagues`, es: `${siteUrl}/es/leagues` } as const;
  for (const locale of ["en", "es"] as const) {
    const { title, description } = getDictionary(locale).leagues.meta;
    const metadata = buildPageMetadata(locale, "/leagues", undefined, { title, description });
    assert.equal(metadata.alternates?.canonical, canonicals[locale]);
    assert.deepEqual(metadata.alternates?.languages, alternateLanguages(siteUrl, "/leagues"));
    assert.equal(metadata.alternates?.languages?.["x-default"], canonicals.en);
    assert.equal(metadata.title, title);
    assert.equal(metadata.description, description);
    assert.equal(metadata.openGraph?.url, canonicals[locale]);
  }
});

test("the six section headlines are the reel's, in order, in both languages", () => {
  for (const [locale, dict] of [["en", en], ["es", es]] as const) {
    for (const section of sections) {
      assert.equal(dict.leagues[section].headline, headlines[locale][section], `${locale}.leagues.${section}.headline`);
    }
  }
  assert.deepEqual(sections.map((section) => en.leagues[section].headline), Object.values(headlines.en));
});

test("every section has copy, and the calls to action are a call", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const section of sections) {
      assert.ok(dict.leagues[section].name.trim().length > 0, `${name}.${section}.name`);
      assert.ok(dict.leagues[section].body.trim().length > 0, `${name}.${section}.body`);
    }
    assert.ok(dict.leagues.contact.title.trim().length > 0);
    assert.ok(dict.leagues.contact.intro.trim().length > 0);
  }
  assert.equal(en.leagues.hook.cta, "Book a call");
  assert.equal(en.leagues.close.cta, "Book a call");
  assert.equal(es.leagues.hook.cta, "Agenda una llamada");
  assert.equal(es.leagues.close.cta, "Agenda una llamada");
});

test("the assistant example is the reel's message", () => {
  assert.equal(en.leagues.assistant.example, "Rangers beat United 3-1. Move Sunday's 2pm game to 4pm.");
  assert.equal(es.leagues.assistant.example, "Rangers le ganó 3-1 a United. Pasa el partido del domingo de 2pm a 4pm.");
});

test("the Spanish page copy differs from the English", () => {
  for (const section of sections) {
    assert.notEqual(es.leagues[section].headline, en.leagues[section].headline, section);
    assert.notEqual(es.leagues[section].body, en.leagues[section].body, section);
  }
  assert.notEqual(es.leagues.meta.title, en.leagues.meta.title);
  assert.notEqual(es.leagues.meta.description, en.leagues.meta.description);
});

test("the leagues copy has no em or en dashes and never says club", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict.leagues)) {
      assert.doesNotMatch(text, /[–—]/, `${name}.leagues.${path} has an em or en dash`);
      assert.doesNotMatch(text, /\bclub(e?s)?\b/i, `${name}.leagues.${path} says club`);
    }
  }
});

test("the leagues copy never says a feature is coming soon, in beta or the like", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict.leagues)) {
      assert.doesNotMatch(text, /\bsoon\b|pr[oó]ximamente|\bbeta\b|\bcoming\b|\bpronto\b/i, `${name}.leagues.${path} promises something is coming`);
    }
  }
});

test("the leagues copy never calls Onzio a website builder and shows no price", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict.leagues)) {
      assert.doesNotMatch(text, /website builder|constructor de (sitios|p[aá]ginas)/i, `${name}.leagues.${path} calls Onzio a builder`);
      assert.doesNotMatch(text, /[$€£]|\d\s?(usd|mxn)\b/i, `${name}.leagues.${path} shows a price`);
    }
  }
});

test("the Spanish copy uses the glossary words", () => {
  const spanish = leaves(es.leagues).map(([, text]) => text).join(" ");
  for (const word of ["inscripciones", "responsivas", "liguilla", "credenciales de jugador"]) {
    assert.ok(spanish.includes(word), `es.leagues never says ${word}`);
  }
});
