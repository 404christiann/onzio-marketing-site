import { test } from "node:test";
import assert from "node:assert/strict";
import { en } from "../src/i18n/en.ts";
import { es } from "../src/i18n/es.ts";
import { getDictionary } from "../src/i18n/index.ts";
import { contactInterestLabels, contactInterests, legacyContactInterests } from "../src/lib/contact.ts";

function leaves(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, `${path}.${index}`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => leaves(item, path ? `${path}.${key}` : key));
  }
  throw new Error(`Unexpected ${typeof value} at ${path}`);
}

function shape(value: unknown): unknown {
  if (typeof value === "string") return "string";
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, shape((value as Record<string, unknown>)[key])]));
  }
  return typeof value;
}

test("en and es have the same keys and array lengths", () => {
  assert.deepEqual(shape(es), shape(en));
});

test("no dictionary has empty strings", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict)) {
      assert.notEqual(text.trim(), "", `${name}.${path} is empty`);
    }
  }
});

test("every {placeholder} in en also appears in es", () => {
  const esText = new Map(leaves(es));
  for (const [path, text] of leaves(en)) {
    for (const token of text.match(/\{[^{}]+\}/g) ?? []) {
      assert.ok(esText.get(path)?.includes(token), `es.${path} is missing ${token}`);
    }
  }
});

test("es is translated where it matters", () => {
  assert.notEqual(es.hero.title, en.hero.title);
  assert.notEqual(es.hero.copy, en.hero.copy);
  es.faq.items.forEach((item, index) => {
    assert.notEqual(item.question, en.faq.items[index]!.question, `faq.items.${index}.question`);
  });
  for (const key of ["nameLabel", "emailLabel", "phoneLabel", "interestLegend", "submit"] as const) {
    assert.notEqual(es.contact.form[key], en.contact.form[key], `contact.form.${key}`);
  }
});

test("getDictionary returns each locale's dictionary", () => {
  assert.equal(getDictionary("en"), en);
  assert.equal(getDictionary("es"), es);
});

test("the chrome copy exists in both locales: header links, book call, footer links and privacy page", () => {
  for (const dict of [en, es]) {
    assert.deepEqual(Object.keys(dict.header.links), ["teams", "leagues", "pricing"]);
    for (const text of [
      dict.header.bookCall,
      dict.footer.faq,
      dict.footer.contact,
      dict.footer.roseCityFc,
      dict.footer.reel,
      dict.footer.opensInNewTab,
      dict.footer.privacyChoices,
      dict.privacyChoices.metaTitle,
      dict.privacyChoices.title,
    ]) {
      assert.ok(text.trim().length > 0);
    }
  }
  assert.equal(en.header.bookCall, "Book a call");
});

test("the footer copyright and the privacy status line keep their placeholders", () => {
  for (const dict of [en, es]) {
    assert.ok(dict.footer.copyright.includes("{year}"));
    assert.ok(dict.privacyChoices.toggle.statusLine.includes("{status}"));
  }
});

test("the chrome and privacy copy is translated", () => {
  for (const [path, pick] of [
    ["header.bookCall", (d: typeof en) => d.header.bookCall],
    ["header.links.teams", (d: typeof en) => d.header.links.teams],
    ["header.links.leagues", (d: typeof en) => d.header.links.leagues],
    ["footer.contact", (d: typeof en) => d.footer.contact],
    ["footer.roseCityFc", (d: typeof en) => d.footer.roseCityFc],
    ["footer.reel", (d: typeof en) => d.footer.reel],
    ["privacyChoices.title", (d: typeof en) => d.privacyChoices.title],
    ["privacyChoices.intro", (d: typeof en) => d.privacyChoices.intro],
    ["privacyChoices.toggle.optOutButton", (d: typeof en) => d.privacyChoices.toggle.optOutButton],
  ] as const) {
    assert.notEqual(pick(es), pick(en), path);
  }
});

// Brand rules for every visible string: no em or en dashes, and "team", never "club". "Futbol Club" is a proper name
// (Rose City Futbol Club) and stays.
function clubWords(text: string): RegExpMatchArray | null {
  return text.replace(/\bFutbol Club\b/gi, "").match(/\bclub(e?s)?\b/i);
}

test("no string in either root dictionary has an em or en dash", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict)) {
      assert.doesNotMatch(text, /[\u2013\u2014]/, `${name}.${path} has an em or en dash`);
    }
  }
});

test("no string in either root dictionary says club, except proper names", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict)) {
      assert.equal(clubWords(text), null, `${name}.${path} says club`);
    }
  }
  assert.ok(clubWords("Rose City club") !== null, "the check itself still catches club");
  assert.equal(clubWords("Rose City Futbol Club"), null);
});

test("the contact interest labels sent in the lead email follow the same rules", () => {
  for (const [value, label] of Object.entries(contactInterestLabels)) {
    assert.doesNotMatch(label, /[\u2013\u2014]/, `${value} has an em or en dash`);
    assert.equal(clubWords(label), null, `${value} says club`);
  }
});

test("no copy calls Onzio a website builder", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict)) {
      assert.doesNotMatch(text, /website builder|site builder|constructor de (sitios|p[aá]ginas)/i, `${name}.${path} calls Onzio a website builder`);
    }
  }
});

test("neither dictionary promises anything is coming soon", () => {
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves(dict)) {
      assert.doesNotMatch(text, /coming soon|pr[oó]ximamente/i, `${name}.${path} says coming soon`);
    }
  }
});

test("the new dictionary sections exist and es differs from en", () => {
  for (const key of ["teams", "leagues"] as const) {
    assert.ok(en[key].meta.title.trim().length > 0, `en.${key}.meta.title`);
    assert.notEqual(es[key].meta.title, en[key].meta.title, `${key}.meta.title`);
    assert.notEqual(es[key].meta.description, en[key].meta.description, `${key}.meta.description`);
  }
  assert.equal(getDictionary("en").teams, en.teams);
  assert.equal(getDictionary("es").leagues, es.leagues);
  assert.equal(en.reelSlot.placeholder, "Reel clip placeholder");
  assert.notEqual(es.reelSlot.placeholder, en.reelSlot.placeholder);
});

test("the form shows the three current interests and each has a label in both locales", () => {
  assert.deepEqual(
    contactInterests.map((interest) => interest.value),
    ["team-portal", "league-portal", "something-else"],
  );
  for (const dict of [en, es]) {
    assert.deepEqual(Object.keys(dict.contact.form.interests).sort(), contactInterests.map((interest) => interest.value).sort());
  }
  assert.equal(en.contact.form.interests["team-portal"], "Team website and portal");
  assert.equal(es.contact.form.interests["league-portal"], "Página web y portal de la liga");
  assert.notEqual(es.contact.form.interests["something-else"], en.contact.form.interests["something-else"]);
});

test("every interest, shown or legacy, resolves to an email label", () => {
  for (const { value } of [...contactInterests, ...legacyContactInterests]) {
    assert.ok(Object.hasOwn(contactInterestLabels, value), `${value} has no label`);
    assert.ok(contactInterestLabels[value].trim().length > 0, `${value} has an empty label`);
  }
  assert.deepEqual(legacyContactInterests.map((interest) => interest.value), ["new-club-website", "replace-club-website", "learn-about-onzio", "registration-forms"]);
  const shown: readonly string[] = contactInterests.map((interest) => interest.value);
  for (const legacy of legacyContactInterests) {
    assert.ok(!shown.includes(legacy.value), `${legacy.value} is both shown and legacy`);
  }
});

test("the homepage headlines match the plan", () => {
  assert.equal(en.hero.title, "Run your team or league online.");
  assert.equal(es.hero.title, "Maneja tu equipo o tu liga en línea.");
  assert.equal(en.header.bookCall, "Book a call");
  assert.equal(es.header.bookCall, "Agenda una llamada");
  assert.equal(en.hero.proof.text, "Rose City FC runs on Onzio.");
  assert.equal(es.hero.proof.text, "Rose City FC funciona con Onzio.");
  assert.deepEqual([en.hero.paths.team.title, en.hero.paths.league.title], ["For teams", "For leagues"]);
  assert.deepEqual([es.hero.paths.team.title, es.hero.paths.league.title], ["Para equipos", "Para ligas"]);

  assert.equal(en.pricing.title, "Pricing");
  assert.equal(es.pricing.title, "Precios");
  assert.equal(en.faq.title, "Questions");
  assert.equal(es.faq.title, "Preguntas");
  assert.equal(en.contact.title, "Tell us about your team or league.");
  assert.equal(es.contact.title, "Cuéntanos de tu equipo o tu liga.");
});

test("the homepage's new copy is translated", () => {
  for (const [path, pick] of [
    ["hero.note", (d: typeof en) => d.hero.note],
    ["hero.proof.link", (d: typeof en) => d.hero.proof.link],
    ["hero.paths.team.copy", (d: typeof en) => d.hero.paths.team.copy],
    ["hero.paths.team.link", (d: typeof en) => d.hero.paths.team.link],
    ["hero.paths.league.copy", (d: typeof en) => d.hero.paths.league.copy],
    ["pricing.copy", (d: typeof en) => d.pricing.copy],
    ["faq.title", (d: typeof en) => d.faq.title],
    ["contact.title", (d: typeof en) => d.contact.title],
    ["contact.intro", (d: typeof en) => d.contact.intro],
    ["meta.title", (d: typeof en) => d.meta.title],
    ["meta.description", (d: typeof en) => d.meta.description],
  ] as const) {
    assert.notEqual(pick(es), pick(en), path);
  }
});

test("the FAQ has five questions in both locales and still covers leagues", () => {
  assert.equal(en.faq.items.length, 5);
  assert.equal(es.faq.items.length, 5);
  assert.match(en.faq.items[2]!.answer, /team or league staff/);
  assert.match(en.faq.items[4]!.answer, /Leagues can also issue player ID cards/);
  assert.match(es.faq.items[4]!.answer, /Las ligas también pueden emitir credenciales de jugador/);
});

test("pricing stays quoted on a call and shows no prices", () => {
  assert.match(en.pricing.copy, /quote it on a short call/);
  assert.match(es.pricing.copy, /cotizamos en una llamada/);
  for (const [name, dict] of [["en", en], ["es", es]] as const) {
    for (const [path, text] of leaves({ pricing: dict.pricing, faq: dict.faq })) {
      assert.doesNotMatch(text, /[$€]\s?\d|\d\s?(usd|dollars)/i, `${name}.${path} shows a price`);
    }
  }
});

test("the meta title and description fit a search result", () => {
  for (const dict of [en, es]) {
    assert.ok(dict.meta.title.length <= 70, "meta.title is a sensible length");
    assert.ok(dict.meta.description.length <= 200, "meta.description is a sensible length");
  }
});
