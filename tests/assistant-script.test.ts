import { test } from "node:test";
import assert from "node:assert/strict";
import { getAssistantDictionary } from "../src/i18n/assistant/index.ts";
import { assistantQuestion, postHogOnlyProperties } from "../src/lib/tracking/posthog-only.ts";

const locales = ["en", "es"] as const;
const audiences = ["team", "league"] as const;

function leaves(value: unknown, path = ""): Array<[string, string]> {
  if (typeof value === "string") return [[path, value]];
  if (typeof value === "number") return [];
  if (Array.isArray(value)) return value.flatMap((item, index) => leaves(item, `${path}.${index}`));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([key, item]) => leaves(item, path ? `${path}.${key}` : key));
  throw new Error(`Unexpected ${typeof value} at ${path}`);
}

test("the Teams script has five requests and the Leagues script four, with the same ids in the same order in EN and ES", () => {
  const counts = { team: 5, league: 4 } as const;
  for (const audience of audiences) {
    const en = getAssistantDictionary("en").scripts[audience].questions;
    const es = getAssistantDictionary("es").scripts[audience].questions;
    assert.equal(en.length, counts[audience]);
    assert.deepEqual(es.map((q) => q.id), en.map((q) => q.id));
    assert.deepEqual(es.map((q) => q.card.rows.length), en.map((q) => q.card.rows.length));
    assert.equal(new Set(en.map((q) => q.id)).size, en.length);
  }
});

test("each audience's script asks the expected questions, in order", () => {
  const en = getAssistantDictionary("en");
  assert.deepEqual(en.scripts.team.questions.map((q) => q.id), ["team_roster", "team_schedule", "team_registration", "team_tryouts", "team_waivers"]);
  assert.deepEqual(en.scripts.league.questions.map((q) => q.id), ["league_tournament_setup", "league_tournament_result", "league_schedule", "league_standings"]);
  assert.equal(en.heading, "Ask Onzio anything about your season.");
  assert.equal(getAssistantDictionary("es").heading, "Pregúntale a Onzio lo que sea sobre tu temporada.");
  assert.deepEqual(getAssistantDictionary("es").audiences, { team: "Equipos", league: "Ligas" });
});

test("Spanish is its own copy, not the English", () => {
  const en = getAssistantDictionary("en");
  const es = getAssistantDictionary("es");
  for (const audience of audiences) {
    en.scripts[audience].questions.forEach((q, index) => {
      assert.notEqual(es.scripts[audience].questions[index].chip, q.chip);
      assert.notEqual(es.scripts[audience].questions[index].question, q.question);
      assert.notEqual(es.scripts[audience].questions[index].answer, q.answer);
    });
  }
});

test("the assistant copy says team, never club, and has no dashes, labels or prices", () => {
  for (const locale of locales) {
    for (const [path, text] of leaves(getAssistantDictionary(locale))) {
      const where = `${locale}.${path}`;
      assert.doesNotMatch(text, /\bclub(es)?\b/i, `${where} says club`);
      assert.doesNotMatch(text, /[\u2013\u2014]/, `${where} has an em or en dash`);
      assert.doesNotMatch(text, /coming soon|pr[oó]ximamente|\bbeta\b|\bdemo\b/i, `${where} has a label`);
      assert.doesNotMatch(text, /[$€]|\bUSD\b|\bMXN\b/, `${where} shows a price`);
      assert.doesNotMatch(text, /\bAI\b|\bIA\b|artificial|inteligen/i, `${where} uses an AI buzzword`);
    }
  }
});

test("assistantQuestion: audience, question_id and the page's page_type, as a PostHog-only event", () => {
  const event = assistantQuestion("league", "league_standings");
  assert.deepEqual(event, { name: "assistant_question", props: { audience: "league", question_id: "league_standings" } });
  assert.deepEqual(postHogOnlyProperties(event, { page_type: "home", lang: "es" }), { page_type: "home", lang: "es", audience: "league", question_id: "league_standings" });
});
