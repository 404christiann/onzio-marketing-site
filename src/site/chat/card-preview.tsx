"use client";

import { ArrowDown, ArrowUp } from "@phosphor-icons/react";
import { Crest } from "../assistant/cards";
import { useLocale } from "../locale-context";
import { CHAT_COPIES } from "./copy";
import type { Preview } from "./script";
import s from "./chat.module.css";

export function CardPreview({ preview }: { preview: Preview }) {
  return (
    <div className={s.preview}>
      <p className={s.previewHead}>{preview.title}{preview.kind === "bracket" ? <span>{preview.note}</span> : null}</p>
      {preview.kind === "bracket" ? <Bracket preview={preview} /> : <Table preview={preview} />}
    </div>
  );
}

const Slots = ({ n }: { n: number }) => <>{Array.from({ length: n }, (_, i) => <i key={i} className={s.bar} />)}</>;

function Bracket({ preview }: { preview: Extract<Preview, { kind: "bracket" }> }) {
  const copy = CHAT_COPIES[useLocale()];
  return (
    <>
      <div className={s.bracket} aria-hidden="true">
        {preview.groups.map(group => <div key={group} className={s.box}><span>{group}</span><Slots n={preview.perGroup} /></div>)}
        <div className={s.semis}>{[copy.semifinal, copy.semifinal].map((label, i) => <div key={i} className={s.box} data-link><span>{label}</span><Slots n={2} /></div>)}</div>
        <div className={s.box} data-link><span>{copy.final}</span><Slots n={2} /></div>
      </div>
    </>
  );
}

function Table({ preview }: { preview: Extract<Preview, { kind: "table" }> }) {
  const copy = CHAT_COPIES[useLocale()];
  return (
    <ol className={s.table}>
      {preview.rows.map(row => {
        const moved = row.was && row.was !== row.pos, up = moved && parseInt(row.was!) > parseInt(row.pos);
        return (
          <li key={row.pos} className={s.tableRow} data-moved={moved ? (up ? "up" : "down") : undefined}>
            <span className={s.place}>{row.pos}</span>
            {row.team ? <span className={s.club}><Crest team={row.team} size={18} />{row.team.name}</span> : <i className={`${s.bar} ${s.barWide}`} aria-label={copy.anotherTeam} />}
            {moved ? <span className={s.moveTag}>{up ? <ArrowUp size={12} weight="bold" aria-hidden="true" /> : <ArrowDown size={12} weight="bold" aria-hidden="true" />}{copy.from(row.was!)}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
