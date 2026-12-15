"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUp, List } from "@phosphor-icons/react";
import type { Locale } from "@/i18n/locales";
import { useLocale } from "../locale-context";
import { Phone, Stage, type Act } from "./kit";
import "./stage.css";
import l from "./league-phone.module.css";

type S = { score: boolean; table: boolean };

const script = async (a: Act<S>) => {
  // Time to read the page as it was: the score still pending, Rangers 4th
  await a.wait(1600);
  a.mark("score");
  await a.set({ score: true });
  // The score settles before the table answers it
  await a.wait(1200);
  a.mark("table");
  await a.set({ table: true });
  await a.wait(2800);
};

const crest = (slug: string) => `/images/assistant/crests/${slug}.svg`;
const TEAM = {
  halcones: { name: "Halcones FC", logo: crest("halcones-fc") },
  lakeview: { name: "Lakeview SC", logo: crest("lakeview-sc") },
  northgate: { name: "Northgate City", logo: crest("northgate-city") },
  united: { name: "Valley United", logo: crest("valley-united") },
  norte: { name: "Deportivo Norte", logo: crest("deportivo-norte") },
  rangers: { name: "Eastside Rangers", logo: crest("eastside-rangers") },
};
type TeamKey = keyof typeof TEAM;

const NEXT: Array<{ time: string; home: TeamKey; away: TeamKey }> = [
  { time: "10:00 AM", home: "united", away: "lakeview" },
  { time: "12:00 PM", home: "halcones", away: "northgate" },
];

const ROWS: Array<{ team: TeamKey; from: number; to: number; p: [number, number]; gd: [string, string]; pts: [number, number] }> = [
  { team: "halcones", from: 0, to: 0, p: [6, 6], gd: ["+7", "+7"], pts: [13, 13] },
  { team: "united", from: 1, to: 2, p: [5, 6], gd: ["+6", "+4"], pts: [12, 12] },
  { team: "norte", from: 2, to: 3, p: [6, 6], gd: ["+1", "+1"], pts: [10, 10] },
  { team: "rangers", from: 3, to: 1, p: [5, 6], gd: ["+3", "+5"], pts: [9, 12] },
];

function Crest({ team, size }: { team: TeamKey; size: number }) {
  return <Image className={l.crest} src={TEAM[team].logo} alt="" width={size} height={size} unoptimized />;
}

function Flip({ from, to, live }: { from: ReactNode; to: ReactNode; live: boolean }) {
  if (from === to) return <>{to}</>;
  return (
    <span className={l.flip} data-live={live || undefined}>
      <span className={l.flipFrom}>{from}</span>
      <span className={l.flipTo}>{to}</span>
    </span>
  );
}

/** The Spanish hasn't been reviewed by a native speaker yet. The table's columns are the usual PJ, DG, Pts. */
const COPIES = {
  en: {
    league: "Valley Soccer League", menu: "Menu", standings: "Standings", season: "Season 2027", matchday6: "Matchday 6 · Sunday",
    updated: "Updated", pending: "Score pending", team: "Team", p: "P", gd: "GD", pts: "Pts", from4: "from 4th",
    matchday7: "Matchday 7", sunday14: "Sunday, March 14",
    label: "The Valley Soccer League's website on a phone, on Onzio: Eastside Rangers beat Valley United 3–1, and the standings update as Rangers move from 4th to 2nd.",
  },
  es: {
    league: "Liga de Fútbol del Valle", menu: "Menú", standings: "Tabla", season: "Temporada 2027", matchday6: "Jornada 6 · Domingo",
    updated: "Actualizado", pending: "Marcador pendiente", team: "Equipo", p: "PJ", gd: "DG", pts: "Pts", from4: "del 4.º",
    matchday7: "Jornada 7", sunday14: "Domingo 14 de marzo",
    label: "La página de la Liga de Fútbol del Valle en un celular, en Onzio: Eastside Rangers le gana 3–1 a Valley United, y la tabla se actualiza cuando Rangers sube del 4.º al 2.º lugar.",
  },
} satisfies Record<Locale, Record<string, string>>;

function LeagueScreen({ score, table }: S) {
  const t = COPIES[useLocale()];
  return (
    <div className={l.site}>
      <header className={l.header}>
        <Image src={crest("league")} alt="" width={46} height={46} unoptimized />
        <b>{t.league}</b>
        <span className={l.menu}>{t.menu}<List size={24} aria-hidden="true" /></span>
      </header>

      <div className={l.page}>
        <div className={l.title}>
          <h4>{t.standings}</h4>
          <p>{t.season}</p>
        </div>

        <div className={l.result} data-live={score || undefined}>
          <div className={l.resultTop}>
            <span>{t.matchday6}</span>
            <span className={l.tag}>{t.updated}</span>
          </div>
          <div className={l.resultRow}>
            <span className={l.side} data-home><b>Rangers</b><Crest team="rangers" size={34} /></span>
            <span className={l.score}>
              <span className={l.pending}>{t.pending}</span>
              <span className={l.final}>3–1</span>
            </span>
            <span className={l.side}><Crest team="united" size={34} /><b>United</b></span>
          </div>
        </div>

        <div className={l.table} data-live={table || undefined}>
          <div className={l.head}><span>#</span><span>{t.team}</span><span>{t.p}</span><span>{t.gd}</span><span>{t.pts}</span></div>
          <div className={l.body}>
            {[1, 2, 3, 4].map(n => <span key={n} className={l.pos} style={{ "--y": n - 1 } as CSSProperties}>{n}</span>)}
            {ROWS.map(row => {
              const moved = row.from !== row.to;
              return (
                <div
                  key={row.team}
                  className={l.row}
                  style={{ "--from": row.from, "--to": row.to } as CSSProperties}
                  data-move={moved ? (row.to < row.from ? "up" : "down") : undefined}
                >
                  <span className={l.team}>
                    <Crest team={row.team} size={26} />
                    <b>{TEAM[row.team].name}</b>
                    {moved && row.to < row.from ? (
                      <span className={l.climb}><ArrowUp size={11} weight="bold" aria-hidden="true" />{t.from4}</span>
                    ) : null}
                  </span>
                  <span><Flip from={row.p[0]} to={row.p[1]} live={table} /></span>
                  <span><Flip from={row.gd[0]} to={row.gd[1]} live={table} /></span>
                  <span><b><Flip from={row.pts[0]} to={row.pts[1]} live={table} /></b></span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={l.title} data-next>
          <h4>{t.matchday7}</h4>
          <p>{t.sunday14}</p>
        </div>
        <div className={l.fixtures}>
          {NEXT.map(game => (
            <div key={game.time} className={l.fixture}>
              <span className={l.kickoff}>{game.time}</span>
              <span className={l.team}><Crest team={game.home} size={22} /><b>{TEAM[game.home].name}</b></span>
              <span className={l.team}><Crest team={game.away} size={22} /><b>{TEAM[game.away].name}</b></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function LeagueSitePhone({ label, className, height = 410 }: { label?: string; className?: string; height?: number }) {
  const locale = useLocale();
  return (
    <div role="img" aria-label={label ?? COPIES[locale].label} className={className}>
      <div aria-hidden="true">
        <Stage<S>
          width={340}
          height={height}
          initial={{ score: false, table: false }}
          poster={{ score: true, table: true }}
          script={script}
          play="once"
          fill
          fidelity="realistic"
          className="d8s d8s-step"
        >
          {s => (
            <Phone width={292} className="d8s-step__phone">
              <LeagueScreen score={s.score} table={s.table} />
            </Phone>
          )}
        </Stage>
      </div>
    </div>
  );
}
