"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { AssistantCard, AssistantTeam } from "@/i18n/assistant";
import { AssistantIcon } from "./icons";
import { useLocale } from "../locale-context";
import { cardNoun, ASSISTANT_COPIES } from "./script";
import s from "./assistant.module.css";

export function Crest({ team, size = 24 }: { team: AssistantTeam; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (team.logo && !failed) return <Image className={s.crestLogo} src={team.logo} alt="" width={size} height={size} unoptimized onError={() => setFailed(true)} />;
  return <span className={s.crest} style={{ background: team.color }} aria-hidden="true">{team.mark}</span>;
}

// Diff table pattern adapted from Beautiful UI (beautifului.dev, MIT, (c) 2026 Shane Levine).
export function DiffCard({ card, cancel }: { card: AssistantCard; cancel: string }) {
  const [included, setIncluded] = useState(() => card.rows.map(() => true));
  const [applied, setApplied] = useState(false);
  const locale = useLocale();
  const copy = ASSISTANT_COPIES[locale];
  const noun = cardNoun(card, locale);
  const total = card.rows.length;
  const count = included.filter(Boolean).length;
  const tally = applied
    ? copy.applied(count, noun(count), card.applied)
    : count === total ? `${count} ${noun(count)}` : copy.some(count, total, noun(total));

  return (
    <div className={s.card} data-applied={applied || undefined}>
      <div className={s.cardHead}>
        <p className={s.cardTitle}>{card.title}</p>
        <p className={s.cardSub}>{card.sub}</p>
      </div>
      <ul className={s.changes}>
        {card.rows.map((row, index) => (
          <li className={s.change} key={`${row.title}${row.detail}`} data-off={!included[index] || undefined} style={{ "--i": index } as CSSProperties}>
            <label className={s.changeRow}>
              <span className={s.box}>
                <input
                  type="checkbox" checked={included[index]} disabled={applied} aria-label={copy.include(row.title)}
                  onChange={event => { const on = event.currentTarget.checked; setIncluded(previous => previous.map((value, i) => (i === index ? on : value))); }}
                />
                <AssistantIcon name="check" size={12} />
              </span>
              <span className={s.tile}>{row.team ? <Crest team={row.team} /> : <AssistantIcon name={row.icon ?? "website"} size={18} />}</span>
              <span className={s.changeText}><b>{row.title}</b><span>{row.detail}</span></span>
              <span className={s.changeValue}>
                {row.before ? <del>{row.before}</del> : null}
                <ins>{row.after}</ins>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className={s.cardFoot}>
        <p className={s.tally} aria-live="polite">{tally}</p>
        <div className={s.cardButtons}>
          <button type="button" className={s.cancel} onClick={() => setApplied(false)}>{cancel}</button>
          <button type="button" className={s.apply} data-done={applied || undefined} disabled={!applied && count === 0} onClick={() => setApplied(true)}>
            <span className={s.face} aria-hidden={applied || undefined}>{card.apply} {count} {noun(count)}</span>
            <span className={s.face} data-face="done" aria-hidden={!applied || undefined}><AssistantIcon name="check" size={16} />{card.applied}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
