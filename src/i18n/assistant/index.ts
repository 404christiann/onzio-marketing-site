import type { Locale } from "../locales.ts";
import { assistantEn } from "./en.ts";
import { assistantEs } from "./es.ts";
import type { AssistantDictionary } from "./types.ts";

export type { AssistantAudience, AssistantCard, AssistantDictionary, AssistantQuestion, AssistantStep, AssistantTeam } from "./types.ts";

const dictionaries: Record<Locale, AssistantDictionary> = { en: assistantEn, es: assistantEs };

export function getAssistantDictionary(locale: Locale): AssistantDictionary {
  return dictionaries[locale];
}
