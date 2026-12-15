import type { Icon } from "@phosphor-icons/react";
import {
  CalendarDots,
  CalendarPlus,
  ClipboardText,
  Medal,
  Ranking,
  Signature,
  SoccerBall,
  Trophy,
  UserPlus,
  UsersThree,
} from "@phosphor-icons/react/dist/ssr";
import { getAssistantDictionary, type AssistantAudience } from "@/i18n/assistant";
import type { Locale } from "@/i18n/locales";
import { content, getContent } from "../shared/content";

export type Preview = { audience: AssistantAudience; id: string } | "capture";

export type Job = {
  title: string;
  line: string;
  icon: Icon;
  group: "teams" | "leagues";
  preview: Preview;
  ask?: string;
};

const META: Array<Pick<Job, "icon" | "group" | "preview">> = [
  { icon: CalendarDots, group: "teams", preview: { audience: "team", id: "team_schedule" } },
  { icon: UsersThree, group: "teams", preview: { audience: "team", id: "team_roster" } },
  { icon: SoccerBall, group: "teams", preview: "capture" },
  { icon: UserPlus, group: "teams", preview: { audience: "team", id: "team_registration" } },
  { icon: ClipboardText, group: "teams", preview: { audience: "team", id: "team_tryouts" } },
  { icon: Signature, group: "teams", preview: { audience: "team", id: "team_waivers" } },
  { icon: Ranking, group: "leagues", preview: { audience: "league", id: "league_standings" } },
  { icon: Trophy, group: "leagues", preview: { audience: "league", id: "league_tournament_setup" } },
];

function tilesIn(locale: Locale): Job[] {
  const scripts = getAssistantDictionary(locale).scripts;
  return getContent(locale).handles.tiles.map((tile, index) => {
    const meta = META[index];
    const preview = meta.preview;
    const ask = preview === "capture" ? undefined : scripts[preview.audience].questions.find(q => q.id === preview.id)?.question;
    return { title: tile.title, line: tile.line, ...meta, ask };
  });
}

export const jobs: Job[] = tilesIn("en");

const EXTRA_COPY: Record<Locale, Array<{ title: string; line: string }>> = {
  en: [
    { title: "Move a game", line: "Change the kickoff once, and the league schedule and website follow." },
    { title: "Enter a cup result", line: "Enter the score, and the group table updates." },
  ],
  es: [
    { title: "Mover un partido", line: "Cambia la hora una vez, y el calendario de la liga y el sitio se actualizan." },
    { title: "Resultado de copa", line: "Escribe el marcador, y la tabla del grupo se actualiza." },
  ],
};

function leagueExtras(locale: Locale): Job[] {
  const scripts = getAssistantDictionary(locale).scripts;
  const [move, cup] = EXTRA_COPY[locale];
  return [
    { ...move, icon: CalendarPlus, group: "leagues", preview: { audience: "league", id: "league_schedule" } },
    { ...cup, icon: Medal, group: "leagues", preview: { audience: "league", id: "league_tournament_result" } },
  ].map(job => ({ ...job, ask: scripts.league.questions.find(q => q.id === (job.preview as { id: string }).id)?.question }) as Job);
}

export function jobsFor(group: Job["group"], locale: Locale = "en"): Job[] {
  const all = tilesIn(locale);
  if (group === "teams") return all.filter(job => job.group === "teams");
  const [standings, tournaments] = all.filter(job => job.group === "leagues");
  const [move, cup] = leagueExtras(locale);
  return [move, standings, cup, tournaments];
}

export const headline = content.handles.headline;
export const headlinesFor: Record<Locale, Record<Job["group"], string>> = {
  en: { teams: "Your club's busywork, handled.", leagues: "Scores, tables and fixtures, handled." },
  es: { teams: "El trabajo pesado de tu club, resuelto.", leagues: "Marcadores, tablas y calendarios, resueltos." },
};
export const headlineFor = headlinesFor.en;
