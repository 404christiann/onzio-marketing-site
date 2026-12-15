import Image from "next/image";
import type { ReactNode } from "react";
import { CalendarBlank, CaretDown, ChartBar, ChartLine, ChartPieSlice, Check, Globe, MagnifyingGlass, Plus, SquaresFour, Trophy, Users, X, type Icon } from "@phosphor-icons/react";
import type { Locale } from "@/i18n/locales";
import { visuals } from "../shared/content";
import { useLocale } from "../locale-context";
import { Bar, Roll, Spinner, States } from "./kit";

const crest = visuals.roseCityCrest;

type Result = "W" | "D" | "L";

/** The Spanish hasn't been reviewed by a native speaker yet. Results read G, E, P (ganado, empate, perdido). */
export const ADMIN_COPIES = {
  en: {
    saveChanges: "Save changes", saving: "Saving…", saved: "Saved", editMatch: "Edit match", date: "Date", matchDate: "Sat, Mar 13, 2027",
    kickoff: "Kickoff", before: "5:30 PM", after: "7:00 PM", upcoming: "Upcoming", edit: "Edit", club: "Club administration", schedule: "Schedule",
    season: "2025–26 (Active)", addMatch: "Add match",
    nav: { dashboard: "Dashboard", website: "Website", competition: "Competition", seasons: "Seasons", roster: "Roster", schedule: "Schedule", stats: "Stats", analytics: "Analytics", insights: "Insights" },
    result: { W: "W", D: "D", L: "L" } as Record<Result, string>,
    months: { mar27: "March 2027", jun26: "June 2026", may26: "May 2026" },
    count: (n: number) => `${n} ${n === 1 ? "match" : "matches"}`,
    days: { mar13: "Mar 13", jun6: "Jun 6", may31: "May 31", may16: "May 16", may8: "May 8" },
  },
  es: {
    saveChanges: "Guardar cambios", saving: "Guardando…", saved: "Guardado", editMatch: "Editar partido", date: "Fecha", matchDate: "Sáb 13 mar 2027",
    kickoff: "Hora", before: "5:30 p. m.", after: "7:00 p. m.", upcoming: "Próximo", edit: "Editar", club: "Administración del club", schedule: "Calendario",
    season: "2025–26 (Activa)", addMatch: "Agregar partido",
    nav: { dashboard: "Panel", website: "Sitio web", competition: "Competencia", seasons: "Temporadas", roster: "Plantilla", schedule: "Calendario", stats: "Estadísticas", analytics: "Analíticas", insights: "Tendencias" },
    result: { W: "G", D: "E", L: "P" } as Record<Result, string>,
    months: { mar27: "Marzo 2027", jun26: "Junio 2026", may26: "Mayo 2026" },
    count: (n: number) => `${n} ${n === 1 ? "partido" : "partidos"}`,
    days: { mar13: "13 mar", jun6: "6 jun", may31: "31 may", may16: "16 may", may8: "8 may" },
  },
} satisfies Record<Locale, unknown>;

export const useAdminCopy = () => ADMIN_COPIES[useLocale()];

export type Save = "idle" | "saving" | "saved";

function SaveButton({ save, label, target }: { save: Save; label?: string; target?: string }) {
  const t = useAdminCopy();
  return (
    <span className="oa-save" data-state={save} data-target={target}>
      <States
        value={save}
        states={{
          idle: <span className="oa-save__label">{label ?? t.saveChanges}</span>,
          saving: (
            <span className="oa-save__label">
              <Spinner size={15} className="oa-save__spin" />
              {t.saving}
            </span>
          ),
          saved: (
            <span className="oa-save__label">
              <Check size={16} weight="bold" aria-hidden="true" />
              {t.saved}
            </span>
          ),
        }}
      />
    </span>
  );
}

export function AdminEditSheet({ kickoff, focus, save }: { kickoff: string; focus: boolean; save: Save }) {
  const t = useAdminCopy();
  return (
    <div className="oa-sheet">
      <div className="oa-sheet__head">
        <div className="oa-sheet__titles">
          <div className="oa-eyebrow">{t.editMatch}</div>
          <div className="oa-sheet__title">vs TFT FC</div>
        </div>
        <span className="oa-close">
          <X size={18} weight="bold" aria-hidden="true" />
        </span>
      </div>
      <div className="oa-sheet__body">
        <div className="oa-field">
          <div className="oa-label">{t.date}</div>
          <div className="oa-input">{t.matchDate}</div>
        </div>
        <div className="oa-field">
          <div className="oa-label">{t.kickoff}</div>
          <div className="oa-input" data-focus={focus || undefined} data-target="kickoff">
            <Roll>{kickoff}</Roll>
          </div>
        </div>
        <SaveButton save={save} target="save" />
      </div>
    </div>
  );
}

export function AdminEditCard({ kickoff, focus, save }: { kickoff: string; focus: boolean; save: Save }) {
  const t = useAdminCopy();
  return (
    <div className="oa-card">
      <div className="oa-card__head">
        <Image className="oa-card__crest" src={crest.src} width={20} height={20} alt="" />
        <span className="oa-card__title">{t.editMatch}</span>
      </div>
      <div className="oa-label">{t.kickoff}</div>
      <div className="oa-input" data-focus={focus || undefined} data-target="kickoff">
        <Roll>{kickoff}</Roll>
      </div>
      <SaveButton save={save} target="save" />
    </div>
  );
}

type Match = { date: string; opponent: string; result?: { kind: Result; score: string } };
type Month = { month: string; count: string; matches: Match[] };

function season(t: (typeof ADMIN_COPIES)[Locale]): Month[] {
  return [
    { month: t.months.mar27, count: t.count(1), matches: [{ date: t.days.mar13, opponent: "vs TFT FC" }] },
    { month: t.months.jun26, count: t.count(1), matches: [{ date: t.days.jun6, opponent: "vs Montclair FC", result: { kind: "D", score: "2 – 2" } }] },
    {
      month: t.months.may26,
      count: t.count(4),
      matches: [
        { date: t.days.may31, opponent: "@ AYSD D1", result: { kind: "W", score: "5 – 3" } },
        { date: t.days.may16, opponent: "vs AMSG FC", result: { kind: "W", score: "2 – 1" } },
        { date: t.days.may8, opponent: "@ LA Sol Athletics", result: { kind: "L", score: "2 – 4" } },
      ],
    },
  ];
}

function MatchRow({ date, opponent, result }: Match) {
  const t = useAdminCopy();
  return (
    <div className="oa-row">
      <span className="oa-row__date">{date}</span>
      {/* Opponents' crests are their own artwork, so plain discs stand in. */}
      <span className="oa-row__crest" />
      <span className="oa-row__who">
        <span className="oa-row__name">{opponent}</span>
        {result ? (
          <span className="oa-row__result">
            <span className="oa-chip" data-kind={result.kind}>{t.result[result.kind]}</span>
            {result.score}
          </span>
        ) : (
          <span className="oa-row__result oa-row__upcoming">{t.upcoming}</span>
        )}
      </span>
      <span className="oa-edit">{t.edit}</span>
    </div>
  );
}

function SidebarItem({ label, icon: Glyph, active, sub }: { label: string; icon: Icon; active?: boolean; sub?: boolean }) {
  return (
    <div className="oa-nav" data-active={active || undefined} data-sub={sub || undefined}>
      <Glyph size={16} weight={active ? "fill" : "regular"} className="oa-nav__icon" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function AdminSidebar() {
  const t = useAdminCopy();
  return (
    <div className="oa-side">
      <div className="oa-side__club">
        <Image className="oa-side__crest" src={crest.src} width={32} height={32} alt="" />
        <div>
          <div className="oa-side__name">Rose City Futbol Club</div>
          <div className="oa-side__role">{t.club}</div>
        </div>
      </div>
      <div className="oa-side__nav">
        <SidebarItem label={t.nav.dashboard} icon={SquaresFour} />
        <SidebarItem label={t.nav.website} icon={Globe} />
        <SidebarItem label={t.nav.competition} icon={Trophy} />
        <SidebarItem label={t.nav.seasons} icon={CalendarBlank} sub />
        <SidebarItem label={t.nav.roster} icon={Users} sub />
        <SidebarItem label={t.nav.schedule} icon={CalendarBlank} active sub />
        <SidebarItem label={t.nav.stats} icon={ChartBar} sub />
        <SidebarItem label={t.nav.analytics} icon={ChartPieSlice} />
        <SidebarItem label={t.nav.insights} icon={ChartLine} />
      </div>
    </div>
  );
}

export function AdminSchedule({ compact, extra }: { compact?: boolean; extra?: ReactNode }) {
  const t = useAdminCopy();
  return (
    <div className="oa-page">
      <div className="oa-top">
        <span className="oa-search">
          <MagnifyingGlass size={14} weight="bold" aria-hidden="true" />
          <Bar w={compact ? 70 : 110} h={8} tone={2} />
        </span>
      </div>
      <div className="oa-main">
        <div className="oa-crumb">
          <Bar w={64} h={8} tone={2} />
        </div>
        <div className="oa-title">{t.schedule}</div>
        <div className="oa-desc">
          <Bar w={compact ? 200 : 300} h={8} tone={2} />
        </div>
        <div className="oa-tools">
          <span className="oa-season">
            {t.season}
            <CaretDown size={14} weight="bold" aria-hidden="true" />
          </span>
          {compact ? null : (
            <span className="oa-filters" aria-hidden="true">
              <Bar w={22} h={8} tone={3} />
              <Bar w={30} h={8} tone={2} />
              <Bar w={28} h={8} tone={2} />
            </span>
          )}
          <span className="oa-add">
            <Plus size={14} weight="bold" aria-hidden="true" />
            {t.addMatch}
          </span>
        </div>
        {season(t).map(group => (
          <section key={group.month} className="oa-month">
            <div className="oa-month__head">
              <span className="oa-month__name">{group.month}</span>
              <span className="oa-month__count">{group.count}</span>
            </div>
            <div className="oa-month__rows">
              {group.matches.map(match => (
                <MatchRow key={match.opponent} {...match} />
              ))}
            </div>
          </section>
        ))}
        {extra}
      </div>
    </div>
  );
}
