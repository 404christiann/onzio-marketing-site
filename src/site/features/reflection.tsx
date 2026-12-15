"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { ArrowDown, ArrowUp, List, Lock } from "@phosphor-icons/react";
import type { Locale } from "@/i18n/locales";
import { useLocale } from "../locale-context";
import { NextMatch, SiteHeader, useRcCopy } from "../stage/rose-city";
import { PAYMENTS } from "../chat/script";
import "../stage/stage.css";
import r from "./reflection.module.css";

type Site = "rc" | "league";

export const REFLECTION: Record<string, { site: Site; page: string }> = {
  team_schedule: { site: "rc", page: "" },
  team_roster: { site: "rc", page: "/roster" },
  team_registration: { site: "rc", page: "" },
  team_tryouts: { site: "rc", page: "/tryouts" },
  league_schedule: { site: "league", page: "/schedule" },
  league_standings: { site: "league", page: "/standings" },
  league_tournament_result: { site: "league", page: "/summer-cup" },
  league_tournament_setup: { site: "league", page: "/summer-cup" },
};

/** The Spanish hasn't been reviewed by a native speaker yet. */
const COPIES = {
  en: {
    labels: {
      team_schedule: "Rose City FC's homepage: the next home match against TFT FC moves from 5:30pm to 7:00pm.",
      team_roster: "Rose City FC's roster page: Mateo Ríos joins the first team as number 14, and Leo Vargas moves to the reserves.",
      team_registration: "Rose City FC's homepage: spring registration is open until March 1, with a Register button.",
      team_tryouts: "Rose City FC's new tryouts page: the open tryout on April 4, a sign-up form with name, age and position, and a $25.00 fee.",
      league_schedule: "The league's schedule page: Sunday's Lakeview SC vs Northgate City game moves from 2:00 PM to 4:00 PM.",
      league_standings: "The league's standings: Eastside Rangers beat Valley United 3-1 and move up to 2nd; Valley United drop to 3rd.",
      league_tournament_result: "The Summer Cup page: Halcones FC beat Unión Pinos 2-1 and go top of Group A.",
      league_tournament_setup: "The new Summer Cup page: 8 teams in 2 groups of 4, 15 games from July 12 to August 2.",
    } as Record<string, string>,
    paths: {} as Record<string, string>,
    league: "Valley Soccer League", menu: "Menu", updated: "Updated", new: "New", final: "Final",
    roster: "Roster", firstTeam: "First team", midfielder: "Midfielder", reserves: "Reserves", forward: "Forward",
    spring: "Spring registration", closed: "Closed", open: "Open", noDeadline: "No deadline", closes: "Closes March 1", register: "Register",
    tryouts: "Tryouts", openTryout: "Open tryout", april4: "April 4", fields: ["Name", "Age", "Position"], signUp: "Sign up",
    team: "Team", p: "P", gd: "GD", pts: "Pts", from: (place: string) => `from ${place}`,
    ordinal: (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`,
    schedule: "Schedule", sunday: "Sunday", sun: "Sun", standings: "Standings", season: "Season 2027",
    cup: "Summer Cup", groupA: "Group A", groupB: "Group B", cupDates: "July 12 to August 2", cupFacts: "8 teams · 2 groups · 15 games",
  },
  es: {
    labels: {
      team_schedule: "La página de inicio de Rose City FC: el próximo partido en casa contra TFT FC pasa de 5:30 p. m. a 7:00 p. m.",
      team_roster: "La página de la plantilla de Rose City FC: Mateo Ríos entra al primer equipo con el número 14, y Leo Vargas pasa a las reservas.",
      team_registration: "La página de inicio de Rose City FC: las inscripciones de primavera están abiertas hasta el 1 de marzo, con un botón de Inscribirse.",
      team_tryouts: "La nueva página de visorías de Rose City FC: la visoría abierta del 4 de abril, un formulario de registro con nombre, edad y posición, y una cuota de $25.00.",
      league_schedule: "La página del calendario de la liga: el partido del domingo entre Lakeview SC y Northgate City pasa de 2:00 PM a 4:00 PM.",
      league_standings: "La tabla de la liga: Eastside Rangers le gana 3-1 a Valley United y sube al 2.º lugar; Valley United baja al 3.º.",
      league_tournament_result: "La página de la Copa de Verano: Halcones FC le gana 2-1 a Unión Pinos y queda primero del Grupo A.",
      league_tournament_setup: "La nueva página de la Copa de Verano: 8 equipos en 2 grupos de 4, 15 partidos del 12 de julio al 2 de agosto.",
    } as Record<string, string>,
    paths: { "/roster": "/plantilla", "/tryouts": "/visorias", "/schedule": "/calendario", "/standings": "/tabla", "/summer-cup": "/copa-de-verano" } as Record<string, string>,
    league: "Liga de Fútbol del Valle", menu: "Menú", updated: "Actualizado", new: "Nuevo", final: "Final",
    roster: "Plantilla", firstTeam: "Primer equipo", midfielder: "Mediocampista", reserves: "Reservas", forward: "Delantero",
    spring: "Inscripciones de primavera", closed: "Cerradas", open: "Abiertas", noDeadline: "Sin fecha límite", closes: "Cierran el 1 de marzo", register: "Inscribirse",
    tryouts: "Visorías", openTryout: "Visoría abierta", april4: "4 de abril", fields: ["Nombre", "Edad", "Posición"], signUp: "Registrarse",
    team: "Equipo", p: "PJ", gd: "DG", pts: "Pts", from: (place: string) => `del ${place}`,
    ordinal: (n: number) => `${n}.º`,
    schedule: "Calendario", sunday: "Domingo", sun: "Dom", standings: "Tabla", season: "Temporada 2027",
    cup: "Copa de Verano", groupA: "Grupo A", groupB: "Grupo B", cupDates: "12 de julio al 2 de agosto", cupFacts: "8 equipos · 2 grupos · 15 partidos",
  },
} satisfies Record<Locale, unknown>;

const useCopy = () => COPIES[useLocale()];

const DOMAIN: Record<Site, string> = { rc: "rosecityfutbolclub.com", league: "valleysoccerleague.com" };

const crest = (slug: string) => `/images/assistant/crests/${slug}.svg`;
const TEAM = {
  rangers: { name: "Eastside Rangers", short: "Rangers", logo: crest("eastside-rangers") },
  united: { name: "Valley United", short: "United", logo: crest("valley-united") },
  halcones: { name: "Halcones FC", short: "Halcones", logo: crest("halcones-fc") },
  norte: { name: "Deportivo Norte", short: "Norte", logo: crest("deportivo-norte") },
  pinos: { name: "Unión Pinos", short: "Pinos", logo: crest("union-pinos") },
  lakeview: { name: "Lakeview SC", short: "Lakeview", logo: crest("lakeview-sc") },
  northgate: { name: "Northgate City", short: "Northgate", logo: crest("northgate-city") },
};
type TeamKey = keyof typeof TEAM;

function TeamCrest({ team, size }: { team: TeamKey; size: number }) {
  return <Image className={r.crest} src={TEAM[team].logo} alt="" width={size} height={size} unoptimized />;
}

function Swap({ from, to, live }: { from?: ReactNode; to: ReactNode; live: boolean }) {
  return (
    <span className={r.swap} data-live={live || undefined}>
      <span className={r.swapFrom} aria-hidden="true">{from ?? to}</span>
      <span className={r.swapTo}>{to}</span>
    </span>
  );
}

function Tag({ live, children }: { live: boolean; children?: ReactNode }) {
  const t = useCopy();
  return <span className={r.tag} data-live={live || undefined}>{children ?? t.updated}</span>;
}

function RcRoster({ live }: { live: boolean }) {
  const t = useCopy();
  return (
    <div className={r.rcPage}>
      <h4 className={r.rcTitle}>{t.roster}</h4>
      <p className={r.rcLabel}>{t.firstTeam}</p>
      <div className={r.rcPlayer} data-arrive data-live={live || undefined}>
        <span className={r.rcNumber}>14</span>
        <span className={r.rcName}><b>Mateo Ríos</b><span>{t.midfielder}</span></span>
        <Tag live={live}>{t.new}</Tag>
      </div>
      <p className={r.rcLabel}>{t.reserves}</p>
      <div className={r.rcPlayer} data-arrive data-live={live || undefined}>
        <span className={r.rcNumber} data-blank />
        <span className={r.rcName}><b>Leo Vargas</b><span>{t.forward}</span></span>
        <Tag live={live} />
      </div>
    </div>
  );
}

function RcRegistration({ live }: { live: boolean }) {
  const t = useCopy(), rc = useRcCopy();
  return (
    <div className={r.rcPage}>
      <div className={r.rcBanner}>
        <p className={r.rcTitle}>{t.spring}</p>
        <p className={r.rcLine}><Swap from={t.closed} to={t.open} live={live} /> · <Swap from={t.noDeadline} to={t.closes} live={live} /></p>
        <span className={r.rcButton} data-arrive data-live={live || undefined}>{t.register}</span>
      </div>
      <div className={r.rcBelow}><NextMatch time={rc.before} /></div>
    </div>
  );
}

function RcTryouts({ live }: { live: boolean }) {
  const locale = useLocale(), t = COPIES[locale];
  const pay = PAYMENTS[locale].team_tryouts;
  return (
    <div className={r.rcPage} data-arrive data-live={live || undefined}>
      <h4 className={r.rcTitle}>{t.tryouts} <Tag live={live}>{t.new}</Tag></h4>
      <p className={r.rcLine}><b>{t.openTryout}</b> · {t.april4}</p>
      <div className={r.rcFields}>{t.fields.map(field => <p key={field} className={r.rcField}>{field} *<span /></p>)}</div>
      <p className={r.rcFee}><span>{pay.feeLabel}</span><b>{pay.fee}</b></p>
      <span className={r.rcButton} data-live>{t.signUp}</span>
    </div>
  );
}

function RoseCity({ id, live }: { id: string; live: boolean }) {
  const rc = useRcCopy();
  return (
    <div className={`d8s ${r.rc}`}>
      <div className="rc-site">
        <SiteHeader />
        {id === "team_schedule" ? (
          <NextMatch time={<span className={r.rcClock}><Swap from={rc.before} to={rc.after} live={live} /><Tag live={live} /></span>} />
        ) : id === "team_roster" ? <RcRoster live={live} /> : id === "team_registration" ? <RcRegistration live={live} /> : <RcTryouts live={live} />}
      </div>
    </div>
  );
}

function LeagueHeader() {
  const t = useCopy();
  return (
    <header className={r.lgHeader}>
      <Image src={crest("league")} alt="" width={44} height={44} unoptimized />
      <b>{t.league}</b>
      <span>{t.menu}<List size={24} aria-hidden="true" /></span>
    </header>
  );
}

function SectionTitle({ title, sub }: { title: string; sub: string }) {
  return <div className={r.lgTitle}><h4>{title}</h4><p>{sub}</p></div>;
}

function ResultLine({ home, away, score, live }: { home: TeamKey; away: TeamKey; score: string; live: boolean }) {
  const t = useCopy();
  return (
    <div className={r.lgCard} data-result>
      <span className={r.lgFinal}>{t.final}</span>
      <span className={r.lgSide} data-home><b>{TEAM[home].short}</b><TeamCrest team={home} size={26} /></span>
      <span className={r.lgScore}><Swap from={<span className={r.lgPending}>– –</span>} to={score} live={live} /></span>
      <span className={r.lgSide}><TeamCrest team={away} size={26} /><b>{TEAM[away].short}</b></span>
    </div>
  );
}

type TableRow = { team?: TeamKey; p?: number; gd?: string; pts?: number; was?: number };

function Table({ rows, before, live, stats }: { rows: Array<TableRow & { key: string; then?: Omit<TableRow, "team"> }>; before: string[]; live: boolean; stats: boolean }) {
  const t = useCopy();
  return (
    <div className={r.lgTable} data-stats={stats || undefined} style={{ "--rows": rows.length } as CSSProperties}>
      <div className={r.lgHead}><span>#</span><span>{t.team}</span>{stats ? <><span>{t.p}</span><span>{t.gd}</span><span>{t.pts}</span></> : null}</div>
      <div className={r.lgBody}>
        {rows.map((row, index) => <span key={index} className={r.lgPos} style={{ "--y": index } as CSSProperties}>{index + 1}</span>)}
        {rows.map((row, index) => {
          const y = live ? index : before.indexOf(row.key);
          const moved = before.indexOf(row.key) !== index, up = before.indexOf(row.key) > index;
          const n = (now?: ReactNode, then?: ReactNode) => (then === undefined || then === now ? now : <Swap from={then} to={now} live={live} />);
          return (
            <div key={row.key} className={r.lgRow} style={{ "--y": y } as CSSProperties} data-moved={live && moved ? (up ? "up" : "down") : undefined}>
              {row.team ? <span className={r.lgTeam}><TeamCrest team={row.team} size={24} /><b>{TEAM[row.team].name}</b></span> : <i className={r.bar} style={{ width: "46%" }} />}
              {moved ? (
                <span className={r.lgMove} data-live={live || undefined}>
                  {up ? <ArrowUp size={11} weight="bold" aria-hidden="true" /> : <ArrowDown size={11} weight="bold" aria-hidden="true" />}{t.from(t.ordinal(before.indexOf(row.key) + 1))}
                </span>
              ) : null}
              {stats ? <>
                <span>{n(row.p, row.then?.p)}</span>
                <span>{n(row.gd, row.then?.gd)}</span>
                <span><b>{n(row.pts, row.then?.pts)}</b></span>
              </> : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LeagueBody({ id, live }: { id: string; live: boolean }) {
  const t = useCopy();
  if (id === "league_schedule") {
    return (
      <div className={r.lgPage}>
        <SectionTitle title={t.schedule} sub={t.sunday} />
        <div className={r.lgCard} data-fixture data-live={live || undefined}>
          <span className={r.lgWhen}><span>{t.sun}</span><b><Swap from="2:00 PM" to="4:00 PM" live={live} /></b><Tag live={live} /></span>
          <span className={r.lgVs}>
            <span className={r.lgSide}><TeamCrest team="lakeview" size={36} /><b>{TEAM.lakeview.name}</b></span>
            <span>vs</span>
            <span className={r.lgSide}><TeamCrest team="northgate" size={36} /><b>{TEAM.northgate.name}</b></span>
          </span>
        </div>
        <div className={r.lgCard} data-blank><i className={r.bar} style={{ width: 80 }} /><i className={r.bar} style={{ width: "70%" }} /></div>
      </div>
    );
  }
  if (id === "league_standings") {
    return (
      <div className={r.lgPage}>
        <SectionTitle title={t.standings} sub={t.season} />
        <ResultLine home="rangers" away="united" score="3–1" live={live} />
        <Table
          live={live}
          stats
          before={["halcones", "united", "norte", "rangers"]}
          rows={[
            { key: "halcones", team: "halcones", p: 6, gd: "+7", pts: 13 },
            { key: "rangers", team: "rangers", p: 6, gd: "+5", pts: 12, then: { p: 5, gd: "+3", pts: 9 } },
            { key: "united", team: "united", p: 6, gd: "+4", pts: 12, then: { p: 5, gd: "+6", pts: 12 } },
            { key: "norte", team: "norte", p: 6, gd: "+1", pts: 10 },
          ]}
        />
      </div>
    );
  }
  if (id === "league_tournament_result") {
    return (
      <div className={r.lgPage}>
        <SectionTitle title={t.cup} sub={t.groupA} />
        <ResultLine home="halcones" away="pinos" score="2–1" live={live} />
        <Table live={live} stats={false} before={["b", "halcones", "c", "d"]} rows={[{ key: "halcones", team: "halcones" }, { key: "b" }, { key: "c" }, { key: "d" }]} />
      </div>
    );
  }
  return (
    <div className={r.lgPage} data-arrive data-live={live || undefined}>
      <SectionTitle title={t.cup} sub={t.cupDates} />
      <p className={r.lgFacts}>{t.cupFacts} <Tag live={live}>{t.new}</Tag></p>
      <div className={r.lgGroups}>
        {[t.groupA, t.groupB].map(group => (
          <div key={group} className={r.lgCard} data-group>
            <b>{group}</b>
            {[0, 1, 2, 3].map(i => <i key={i} className={r.bar} />)}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Reflection({ id, live }: { id: string; live: boolean }) {
  const t = useCopy();
  const meta = REFLECTION[id];
  if (!meta) return null;
  return (
    <div className={r.window} data-site={meta.site} role="img" aria-label={t.labels[id]}>
      <div className={r.bar0} aria-hidden="true">
        <span className={r.url}><Lock size={12} weight="bold" />{DOMAIN[meta.site]}{t.paths[meta.page] ?? meta.page}</span>
      </div>
      <div className={r.page} aria-hidden="true">
        {meta.site === "rc" ? <RoseCity id={id} live={live} /> : <div className={r.lg}><LeagueHeader /><LeagueBody id={id} live={live} /></div>}
      </div>
    </div>
  );
}
