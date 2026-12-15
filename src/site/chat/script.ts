import { getAssistantDictionary, type AssistantAudience, type AssistantDictionary, type AssistantQuestion, type AssistantTeam } from "@/i18n/assistant";
import type { StaticImageData } from "next/image";
import type { Locale } from "@/i18n/locales";
import { d8DictionaryFor } from "../assistant/script";
import stripeLogo from "./stripe-logo.png";

const TEAM_ORDER = ["team_tryouts", "team_roster", "team_registration"];
const LEAGUE_ORDER = ["league_tournament_setup", "league_tournament_result", "league_team_registration"];


const LEAGUE_TEAM_REGISTRATION: Record<Locale, AssistantQuestion> = {
  en: {
    id: "league_team_registration",
    chip: "Team registration form",
    question: "Create a team registration form for the Summer Cup.",
    steps: [{ doing: "Building the form", done: "Form built" }, { doing: "Adding a Register button", done: "Register button ready" }],
    answer: "Here's the form: teams can sign up for the Summer Cup on your website.",
    card: {
      title: "2 changes ready",
      sub: "Review, then apply to your public site.",
      rows: [
        { icon: "form", title: "Team registration", detail: "Summer Cup", before: "New", after: "Ready" },
        { icon: "website", title: "Website", detail: "Tournament page", before: "Hidden", after: "Shown" },
      ],
      apply: "Apply",
      applied: "Applied",
    },
  },
  es: {
    id: "league_team_registration",
    chip: "Inscripción de equipos",
    question: "Crea un formulario de inscripción de equipos para la Copa de Verano.",
    steps: [{ doing: "Armando el formulario", done: "Formulario listo" }, { doing: "Agregando un botón de Inscribirse", done: "Botón de Inscribirse listo" }],
    answer: "Este es el formulario: los equipos se pueden inscribir a la Copa de Verano en tu sitio.",
    card: {
      title: "2 cambios listos",
      sub: "Revísalos y aplícalos a tu sitio.",
      rows: [
        { icon: "form", title: "Inscripción de equipos", detail: "Copa de Verano", before: "Nuevo", after: "Listo" },
        { icon: "website", title: "Sitio web", detail: "Página del torneo", before: "Oculta", after: "Visible" },
      ],
      apply: "Aplicar",
      applied: "Aplicado",
    },
  },
};

const ordered = (all: AssistantQuestion[], order: string[]) => order.map(id => all.find(q => q.id === id)).filter((q): q is AssistantQuestion => Boolean(q));

function pick(locale: Locale): AssistantDictionary {
  const dict = getAssistantDictionary(locale);
  const team = ordered(dict.scripts.team.questions, TEAM_ORDER);
  const league = ordered([...dict.scripts.league.questions, LEAGUE_TEAM_REGISTRATION[locale]], LEAGUE_ORDER);
  return { ...d8DictionaryFor(locale), scripts: { team: { ...dict.scripts.team, questions: team }, league: { ...dict.scripts.league, questions: league } } };
}

const chatDictionaries: Record<Locale, AssistantDictionary> = { en: pick("en"), es: pick("es") };
export const chatDictionaryFor = (locale: Locale) => chatDictionaries[locale];

export const VOICE_ID: Record<AssistantAudience, string> = { team: "team_roster", league: "league_tournament_result" };

/** stripe-logo.png is Stripe's wordmark, trimmed and kept transparent as supplied. */
export type Payment = {
  feeLabel: string; fee: string; rows: Array<{ label: string; value: string | true; logo?: StaticImageData }>;
  form?: { title: string; sub: string; fields: string[]; logo: StaticImageData };
};

export const PAYMENTS: Record<Locale, Record<string, Payment>> = {
  en: {
    league_team_registration: {
      feeLabel: "Entry fee per team",
      fee: "$100",
      form: { title: "Summer Cup", sub: "Team registration · starts July 12", fields: ["Team name", "Contact name", "Contact email", "Contact phone"], logo: stripeLogo },
      rows: [
        { label: "Payment provider", value: "Stripe", logo: stripeLogo },
        { label: "Payment type", value: "One-time payment" },
        { label: "Payment required to register", value: true },
      ],
    },
    team_tryouts: {
      feeLabel: "Registration fee per player",
      fee: "$25.00",
      form: { title: "Open tryout", sub: "Player sign-up · April 4", fields: ["Name", "Age", "Position"], logo: stripeLogo },
      rows: [
        { label: "Payment provider", value: "Stripe", logo: stripeLogo },
        { label: "Payment type", value: "One-time payment" },
        { label: "Payment required to register", value: true },
      ],
    },
  },
  es: {
    league_team_registration: {
      feeLabel: "Cuota de inscripción por equipo",
      fee: "$100",
      form: { title: "Copa de Verano", sub: "Inscripción de equipos · empieza el 12 de julio", fields: ["Nombre del equipo", "Nombre del contacto", "Correo del contacto", "Teléfono del contacto"], logo: stripeLogo },
      rows: [
        { label: "Procesador de pagos", value: "Stripe", logo: stripeLogo },
        { label: "Tipo de pago", value: "Pago único" },
        { label: "Pago obligatorio para inscribirse", value: true },
      ],
    },
    team_tryouts: {
      feeLabel: "Cuota de inscripción por jugador",
      fee: "$25.00",
      form: { title: "Visoría abierta", sub: "Registro de jugadores · 4 de abril", fields: ["Nombre", "Edad", "Posición"], logo: stripeLogo },
      rows: [
        { label: "Procesador de pagos", value: "Stripe", logo: stripeLogo },
        { label: "Tipo de pago", value: "Pago único" },
        { label: "Pago obligatorio para inscribirse", value: true },
      ],
    },
  },
};

export type Preview =
  | { kind: "bracket"; title: string; groups: string[]; perGroup: number; note: string }
  | { kind: "table"; title: string; rows: Array<{ pos: string; team?: AssistantTeam; was?: string }> };

const leagueTeam = (name: string) => getAssistantDictionary("en").scripts.league.questions.flatMap(q => q.card.rows).find(row => row.team?.name === name)?.team;

export const PREVIEWS: Record<Locale, Record<string, Preview>> = {
  en: {
    league_tournament_setup: { kind: "bracket", title: "Tournament preview", groups: ["Group A", "Group B"], perGroup: 4, note: "12 group games, 2 semifinals and a final: 15 games" },
    league_tournament_result: { kind: "table", title: "Group A table", rows: [
      { pos: "1st", team: leagueTeam("Halcones FC"), was: "2nd" },
      { pos: "2nd", was: "1st" }, { pos: "3rd" }, { pos: "4th" },
    ] },
  },
  es: {
    league_tournament_setup: { kind: "bracket", title: "Vista previa del torneo", groups: ["Grupo A", "Grupo B"], perGroup: 4, note: "12 partidos de grupo, 2 semifinales y una final: 15 partidos" },
    league_tournament_result: { kind: "table", title: "Tabla del Grupo A", rows: [
      { pos: "1.º", team: leagueTeam("Halcones FC"), was: "2.º" },
      { pos: "2.º", was: "1.º" }, { pos: "3.º" }, { pos: "4.º" },
    ] },
  },
};
