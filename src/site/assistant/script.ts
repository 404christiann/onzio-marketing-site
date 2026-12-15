import type { Locale } from "@/i18n/locales";
import { getAssistantDictionary, type AssistantAudience, type AssistantCard, type AssistantDictionary, type AssistantQuestion, type AssistantTeam } from "@/i18n/assistant";

const PICK: Record<AssistantAudience, string[]> = {
  team: ["team_roster", "team_tryouts", "team_waivers"],
  league: ["league_tournament_setup", "league_tournament_result", "league_standings"],
};

function pick(dict: AssistantDictionary): AssistantDictionary {
  const scripts = { ...dict.scripts };
  for (const audience of ["team", "league"] as const) {
    const all = dict.scripts[audience].questions;
    scripts[audience] = { ...dict.scripts[audience], questions: PICK[audience].map(id => all.find(q => q.id === id)).filter((q): q is AssistantQuestion => Boolean(q)) };
  }
  return { ...dict, scripts };
}

export const d8DictionaryFor = (locale: Locale) => pick(getAssistantDictionary(locale));

export const ASSISTANT_COPIES = {
  en: {
    followUps: "Follow-ups",
    thoughtFor: (seconds: number) => `Thought for ${seconds}s`,
    include: (title: string) => `Include ${title}`,
    some: (count: number, total: number, noun: string) => `${count} of ${total} ${noun}`,
    applied: (count: number, noun: string, applied: string) => `${count} ${noun} ${applied.toLowerCase()}`,
  },
  es: {
    followUps: "Seguimientos",
    thoughtFor: (seconds: number) => `Pensó ${seconds} s`,
    include: (title: string) => `Incluir ${title}`,
    some: (count: number, total: number, noun: string) => `${count} de ${total} ${noun}`,
    applied: (count: number, noun: string, applied: string) => {
      const word = applied.toLowerCase().replace(/s$/, "").replace(/a$/, "o");
      return `${count} ${noun} ${count === 1 ? word : `${word}s`}`;
    },
  },
} satisfies Record<Locale, unknown>;
export const ASSISTANT_COPY = ASSISTANT_COPIES.en;

type Token = { kind: "word"; text: string; glued?: boolean } | { kind: "team"; team: AssistantTeam };

export function tokenize(q: AssistantQuestion): Token[] {
  const teams = [...new Map(q.card.rows.flatMap(row => (row.team ? [[row.team.name, row.team] as const] : []))).values()];
  const tokens: Token[] = [];
  let rest = q.answer;
  while (rest) {
    const hit = teams
      .map(team => ({ team, at: rest.indexOf(team.name) }))
      .filter(match => match.at >= 0)
      .sort((a, b) => a.at - b.at)[0];
    const plain = hit ? rest.slice(0, hit.at) : rest;
    for (const word of plain.split(" ").filter(Boolean)) tokens.push({ kind: "word", text: word });
    if (!hit) break;
    tokens.push({ kind: "team", team: hit.team });
    rest = rest.slice(hit.at + hit.team.name.length);
    const glued = /^[^\s]+/.exec(rest);
    if (glued) { tokens.push({ kind: "word", text: glued[0], glued: true }); rest = rest.slice(glued[0].length); }
  }
  return tokens;
}

export function cardNoun(card: AssistantCard, locale: Locale = "en") {
  const plural = locale === "es"
    ? /^\d+\s+(.+?)\s+listos?$/i.exec(card.title)?.[1] ?? "cambios"
    : /^\d+\s+(.+?)\s+ready$/i.exec(card.title)?.[1] ?? "changes";
  const singular = plural.replace(/s$/, "");
  return (count: number) => (count === 1 ? singular : plural);
}
