import { ChatText, Globe, ListChecks, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { getAssistantDictionary } from "@/i18n/assistant";
import { getContent } from "./shared/content";
import type { Locale } from "./i18n";
import { DiffDemo } from "./assistant/diff-demo";
import { HowMascot } from "./how-mascot";
import { Pill } from "./pill";
import { RoseCitySitePhone } from "./stage/rose-city-phone";
import h from "./how.module.css";


const ICONS = [ChatText, ListChecks, Globe];

export function How({ locale }: { locale: Locale }) {
  const { how, hero } = getContent(locale);
  const assistant = getAssistantDictionary(locale);
  const { placeholder, greeting } = assistant;
  const request = assistant.scripts.team.questions.find(q => q.id === "team_schedule")?.question ?? "";
  return (
    <section className={h.section} id="how-it-works" aria-labelledby="site-how">
      <div className={h.wrap}>
        <h2 className={h.h2} id="site-how" data-reveal>{how.headline}</h2>
        <ol className={h.cards}>
          {how.steps.map((step, index) => {
            const Icon = ICONS[index];
            return (
              <li key={step.title} className={h.card} data-tone={index} data-reveal style={{ "--i": index } as React.CSSProperties}>
                <p className={h.label}><Icon size={20} weight="bold" aria-hidden="true" /><span>{how.stepLabel(index + 1)}</span></p>
                <h3 className={h.title}>{step.title}</h3>
                <p className={h.body}>{step.body}</p>
                <div className={h.visual} data-kind={index === 0 ? "ask" : index === 1 ? "card" : "site"}>
                  {index === 0 ? (
                    <div className={h.chat} aria-hidden="true">
                      <HowMascot className={h.mascot} />
                      <p className={h.greeting}>{greeting}</p>
                      <p className={h.bubble}>{request}</p>
                      <p className={h.composer}><span>{placeholder}</span><i /></p>
                    </div>
                  ) : index === 1 ? (
                    <DiffDemo id="team_schedule" className={h.diff} locale={locale} />
                  ) : (
                    <RoseCitySitePhone className={h.sitePhone} />
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <div className={h.foot} data-reveal>
          <p className={h.trust}><ShieldCheck size={22} weight="duotone" aria-hidden="true" /><span>{how.trust}</span></p>
          <Pill href="#contact" variant="pop" bookCall>{hero.primaryCta}</Pill>
        </div>
      </div>
    </section>
  );
}
