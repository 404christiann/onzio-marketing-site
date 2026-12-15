import { test } from "node:test";
import assert from "node:assert/strict";
import { alternateLanguages, sitemapEntries } from "../src/i18n/locales.ts";
import { buildHomeMetadata, buildLayoutMetadata, buildPageMetadata } from "../src/i18n/metadata.ts";
import { getDictionary } from "../src/i18n/index.ts";
import { siteUrl } from "../src/lib/site-url.ts";

const inherited = {
  openGraph: { images: [{ url: new URL("https://onziofutbol.com/opengraph-image.png?abc"), width: 1200, height: 630 }] },
  twitter: { images: [{ url: new URL("https://onziofutbol.com/twitter-image.png?abc") }] },
} as unknown as Parameters<typeof buildHomeMetadata>[1];

test("homepage canonical is absolute and each locale points at itself", () => {
  assert.equal(buildHomeMetadata("en").alternates?.canonical, `${siteUrl}/`);
  assert.equal(buildHomeMetadata("es").alternates?.canonical, `${siteUrl}/es`);
});

test("homepage hreflang is reciprocal and shared with the sitemap", () => {
  for (const locale of ["en", "es"] as const) {
    const languages = buildHomeMetadata(locale).alternates?.languages;
    assert.deepEqual(languages, alternateLanguages(siteUrl));
    assert.equal(languages?.["x-default"], languages?.en);
    const homeEntries = sitemapEntries(siteUrl).filter((entry) => entry.url === `${siteUrl}/` || entry.url === `${siteUrl}/es`);
    assert.equal(homeEntries.length, 2);
    for (const entry of homeEntries) assert.deepEqual(entry.alternates.languages, languages);
  }
});

test("homepage openGraph has url and locales", () => {
  const en = buildHomeMetadata("en").openGraph;
  const es = buildHomeMetadata("es").openGraph;
  assert.equal(en?.url, `${siteUrl}/`);
  assert.equal(en?.locale, "en_US");
  assert.deepEqual(en?.alternateLocale, ["es_US"]);
  assert.equal(es?.url, `${siteUrl}/es`);
  assert.equal(es?.locale, "es_US");
  assert.deepEqual(es?.alternateLocale, ["en_US"]);
});

test("homepage openGraph keeps the layout's fields, including inherited images", () => {
  for (const locale of ["en", "es"] as const) {
    const home = buildHomeMetadata(locale, inherited).openGraph;
    const layout = buildLayoutMetadata(locale, inherited).openGraph;
    const images = Array.isArray(home?.images) ? home.images : home?.images ? [home.images] : [];
    assert.equal(images.length, 1);
    const homeFields = (home ?? {}) as Record<string, unknown>;
    const layoutFields = (layout ?? {}) as Record<string, unknown>;
    for (const key of ["title", "description", "type", "siteName", "images"]) {
      assert.deepEqual(homeFields[key], layoutFields[key], key);
    }
  }
});

test("layout metadata has no canonical, hreflang or og:url, so other pages do not inherit them", () => {
  for (const locale of ["en", "es"] as const) {
    const layout = buildLayoutMetadata(locale, inherited);
    assert.equal("alternates" in layout, false);
    assert.equal(layout.openGraph !== null && layout.openGraph !== undefined && "url" in layout.openGraph, false);
    assert.equal(layout.openGraph !== null && layout.openGraph !== undefined && "locale" in layout.openGraph, false);
  }
});

test("layout metadata keeps metadataBase, title, description and twitter", () => {
  const layout = buildLayoutMetadata("es", inherited);
  assert.equal(String(layout.metadataBase), String(new URL(siteUrl)));
  assert.ok(layout.title);
  assert.ok(layout.description);
  assert.equal((layout.twitter as { card?: string } | null | undefined)?.card, "summary_large_image");
});

const privacyCopy = (locale: "en" | "es") => {
  const { metaTitle, metaDescription } = getDictionary(locale).privacyChoices;
  return { title: metaTitle, description: metaDescription };
};

test("buildHomeMetadata is buildPageMetadata for the homepage", () => {
  for (const locale of ["en", "es"] as const) {
    assert.deepEqual(buildHomeMetadata(locale, inherited), buildPageMetadata(locale, "/", inherited));
  }
});

test("page canonical is the page's own absolute URL in each locale", () => {
  assert.equal(buildPageMetadata("en", "/privacy-choices").alternates?.canonical, `${siteUrl}/privacy-choices`);
  assert.equal(buildPageMetadata("es", "/privacy-choices").alternates?.canonical, `${siteUrl}/es/privacy-choices`);
  assert.equal(buildPageMetadata("es", "/teams").alternates?.canonical, `${siteUrl}/es/teams`);
});

test("page hreflang is reciprocal, the same for both twins, and matches the sitemap", () => {
  for (const path of ["/", "/privacy-choices", "/teams", "/leagues"]) {
    const en = buildPageMetadata("en", path).alternates?.languages;
    const es = buildPageMetadata("es", path).alternates?.languages;
    assert.deepEqual(en, es);
    assert.deepEqual(en, alternateLanguages(siteUrl, path));
    assert.equal(en?.["x-default"], en?.en);
  }
  const languages = buildPageMetadata("es", "/privacy-choices").alternates?.languages;
  for (const entry of sitemapEntries(siteUrl).filter((e) => e.url.endsWith("/privacy-choices"))) {
    assert.deepEqual(entry.alternates.languages, languages);
  }
});

test("page openGraph has the page's url and locales", () => {
  const en = buildPageMetadata("en", "/privacy-choices").openGraph;
  const es = buildPageMetadata("es", "/privacy-choices").openGraph;
  assert.equal(en?.url, `${siteUrl}/privacy-choices`);
  assert.equal(en?.locale, "en_US");
  assert.deepEqual(en?.alternateLocale, ["es_US"]);
  assert.equal(es?.url, `${siteUrl}/es/privacy-choices`);
  assert.equal(es?.locale, "es_US");
  assert.deepEqual(es?.alternateLocale, ["en_US"]);
});

test("a page with its own copy sets title, description, openGraph and twitter to match", () => {
  for (const locale of ["en", "es"] as const) {
    const copy = privacyCopy(locale);
    const metadata = buildPageMetadata(locale, "/privacy-choices", inherited, copy);
    assert.equal(metadata.title, copy.title);
    assert.equal(metadata.description, copy.description);
    assert.equal(metadata.openGraph?.title, copy.title);
    assert.equal(metadata.openGraph?.description, copy.description);
    const twitter = metadata.twitter as { card?: string; title?: string; description?: string; images?: unknown[] };
    assert.equal(twitter.card, "summary_large_image");
    assert.equal(twitter.title, copy.title);
    assert.equal(twitter.description, copy.description);
    assert.equal(twitter.images?.length, 1);
  }
});

test("a page with its own copy keeps the inherited OG image and the layout's other openGraph fields", () => {
  for (const locale of ["en", "es"] as const) {
    const page = buildPageMetadata(locale, "/privacy-choices", inherited, privacyCopy(locale)).openGraph;
    const layout = buildLayoutMetadata(locale, inherited).openGraph;
    const images = Array.isArray(page?.images) ? page.images : page?.images ? [page.images] : [];
    assert.equal(images.length, 1);
    for (const key of ["type", "siteName", "images"]) {
      assert.deepEqual((page as Record<string, unknown>)[key], (layout as Record<string, unknown>)[key], key);
    }
  }
});

test("a page without its own copy leaves title, description and twitter to the layout", () => {
  const metadata = buildPageMetadata("en", "/", inherited);
  assert.equal("title" in metadata, false);
  assert.equal("description" in metadata, false);
  assert.equal("twitter" in metadata, false);
});

test("a partial override changes only that field", () => {
  const dict = getDictionary("es").meta;
  const metadata = buildPageMetadata("es", "/privacy-choices", inherited, { title: "Solo el título" });
  assert.equal(metadata.title, "Solo el título");
  assert.equal(metadata.description, dict.description);
  assert.equal(metadata.openGraph?.title, "Solo el título");
  assert.equal(metadata.openGraph?.description, dict.description);
});
