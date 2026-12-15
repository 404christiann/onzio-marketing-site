import { getAssistantDictionary } from "@/i18n/assistant";
import type { Locale } from "@/i18n/locales";
import { DiffCard } from "./cards";
import a from "./assistant.module.css";
import slot from "./slot.module.css";

export function DiffDemo({ id, className, locale = "en" }: { id: string; className?: string; locale?: Locale }) {
  const dict = getAssistantDictionary(locale);
  const question = dict.scripts.team.questions.find(q => q.id === id);
  if (!question) return null;
  return (
    <div className={`${slot.slot} ${a.stage} ${className ?? ""}`}>
      <DiffCard card={question.card} cancel={dict.cancel} />
    </div>
  );
}
