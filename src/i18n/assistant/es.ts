// The Spanish copy hasn't been reviewed by a native speaker yet.
import type { AssistantDictionary, AssistantTeam } from "./types.ts";

// The Teams script uses Rose City FC, its crest and its real fixtures as example data. The people in it are made up.
const roseCity: AssistantTeam = { name: "Rose City FC", mark: "RC", color: "#111111", logo: "/images/rose-city/crest.webp" };

// The Leagues script uses a made-up league. Its crests are credited in public/images/assistant/crests/CREDITS.md.
const crest = (slug: string) => `/images/assistant/crests/${slug}.svg`;
const rangers: AssistantTeam = { name: "Eastside Rangers", mark: "ER", color: "#1B3A8C", logo: crest("eastside-rangers") };
const united: AssistantTeam = { name: "Valley United", mark: "VU", color: "#7A1F2B", logo: crest("valley-united") };
const halcones: AssistantTeam = { name: "Halcones FC", mark: "H", color: "#111827", logo: crest("halcones-fc") };

const SUB = "Revísalos y aplícalos a tu sitio.";
const APPLY = "Aplicar";
const APPLIED = "Aplicado";

export const assistantEs: AssistantDictionary = {
  heading: "Pregúntale a Onzio lo que sea sobre tu temporada.",
  title: "Asistente Onzio",
  switchLabel: "Mostrar ejemplos para",
  audiences: { team: "Equipos", league: "Ligas" },
  chipsLabel: "Cosas para probar",
  startOver: "Empezar de nuevo",
  greeting: "¿Qué cambió esta semana?",
  placeholder: "Dile a Onzio qué cambió…",
  thinking: "Pensando",
  cancel: "Cancelar",
  scripts: {
    team: {
      name: "Rose City FC",
      questions: [
        {
          id: "team_roster",
          chip: "Actualizar la plantilla",
          question: "Agrega a Mateo Ríos, número 14, mediocampista. Pasa a Leo Vargas a las reservas.",
          steps: [{ doing: "Revisando el número 14", done: "El número 14 está libre" }, { doing: "Actualizando la página de la plantilla", done: "Página de la plantilla lista" }],
          answer: "Esta es la actualización: Mateo Ríos entra con el número 14 y Leo Vargas pasa a las reservas.",
          card: {
            title: "2 cambios listos",
            sub: SUB,
            rows: [
              { icon: "users", title: "Mateo Ríos", detail: "Mediocampista", before: "Nuevo", after: "#14" },
              { icon: "users", title: "Leo Vargas", detail: "Delantero", before: "Primer equipo", after: "Reservas" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_schedule",
          chip: "Mover un partido",
          question: "Pasa el partido del sábado contra TFT FC a las 7:00 p. m.",
          steps: [{ doing: "Revisando el Championship Stadium", done: "El estadio está libre a las 7:00 p. m." }, { doing: "Actualizando el calendario", done: "Calendario listo" }],
          answer: "Esta es la actualización: el partido del sábado contra TFT FC pasa a las 7:00 p. m.",
          card: {
            title: "2 cambios listos",
            sub: SUB,
            rows: [
              { team: roseCity, title: "Calendario", detail: "vs TFT FC, sábado", before: "5:30 p. m.", after: "7:00 p. m." },
              { icon: "website", title: "Inicio", detail: "Próximo partido en casa", before: "5:30 p. m.", after: "7:00 p. m." },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_registration",
          chip: "Abrir inscripciones",
          question: "Abre las inscripciones de primavera hasta el 1 de marzo.",
          steps: [{ doing: "Armando el formulario de primavera", done: "Formulario de primavera listo" }, { doing: "Agregando el botón de inscripción", done: "Botón de inscripción listo" }],
          answer: "Esta es la actualización: las inscripciones de primavera abren hoy y cierran el 1 de marzo.",
          card: {
            title: "3 cambios listos",
            sub: SUB,
            rows: [
              { icon: "form", title: "Inscripciones", detail: "Temporada de primavera", before: "Cerradas", after: "Abiertas" },
              { icon: "calendar", title: "Fecha límite", detail: "Temporada de primavera", before: "Sin fecha", after: "1 de marzo" },
              { icon: "website", title: "Inicio", detail: "Botón de inscripción", before: "Oculto", after: "Visible" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_tryouts",
          chip: "Crear formulario de visorías",
          question: "Crea un formulario para la visoría abierta del 4 de abril.",
          steps: [{ doing: "Armando el formulario de visorías", done: "Formulario de visorías armado" }, { doing: "Agregando nombre, edad y posición", done: "3 campos agregados" }],
          answer: "Este es el formulario: los jugadores se apuntan con su nombre, edad y posición.",
          card: {
            title: "2 cambios listos",
            sub: SUB,
            rows: [
              { icon: "form", title: "Formulario de visorías", detail: "Visoría abierta, 4 de abril", before: "Nuevo", after: "Listo" },
              { icon: "website", title: "Sitio web", detail: "Página de visorías", before: "Oculta", after: "Visible" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "team_waivers",
          chip: "Enviar responsivas",
          question: "Envía la responsiva 2027 a todos los que no han firmado.",
          steps: [{ doing: "Revisando 18 responsivas", done: "15 de 18 firmadas" }, { doing: "Buscando a quién le falta", done: "Faltan 3 jugadores" }],
          answer: "Esta es la lista: a tres jugadores les falta firmar. A cada uno le llega un recordatorio.",
          card: {
            title: "3 recordatorios listos",
            sub: "Revísalos y envíalos.",
            rows: [
              { icon: "waiver", title: "J. Castillo", detail: "Sin abrir", after: "Recordar" },
              { icon: "waiver", title: "M. Nguyen", detail: "Abierta, sin firmar", after: "Recordar" },
              { icon: "waiver", title: "T. Brooks", detail: "Enviada ayer", after: "Recordar" },
            ],
            apply: "Enviar",
            applied: "Enviados",
          },
        },
      ],
    },
    league: {
      name: "Liga Dominical del Valle",
      questions: [
        {
          id: "league_tournament_setup",
          chip: "Armar un torneo",
          question: "Arma un torneo de verano: ocho equipos, dos grupos, desde el 12 de julio.",
          steps: [{ doing: "Sorteando dos grupos de cuatro", done: "2 grupos sorteados" }, { doing: "Armando el calendario", done: "15 partidos programados" }],
          answer: "Esta es la Copa de Verano: dos grupos de cuatro y 15 partidos, desde el 12 de julio.",
          card: {
            title: "Copa de Verano lista",
            sub: "Revísala y publícala en tu sitio.",
            rows: [
              { icon: "cup", title: "Copa de Verano", detail: "8 equipos, 2 grupos", before: "Nueva", after: "Lista" },
              { icon: "calendar", title: "Calendario", detail: "12 de julio al 2 de agosto", after: "15 partidos" },
              { icon: "website", title: "Sitio web", detail: "Página del torneo", before: "Oculta", after: "Visible" },
            ],
            apply: "Publicar",
            applied: "Publicada",
          },
        },
        {
          id: "league_tournament_result",
          chip: "Cargar un resultado de copa",
          question: "Copa de Verano: Halcones le ganó 2-1 a Pinos.",
          steps: [{ doing: "Recalculando el Grupo A", done: "Grupo A recalculado" }, { doing: "Actualizando la página del torneo", done: "Página del torneo lista" }],
          answer: "Esta es la actualización: Halcones FC queda primero del Grupo A.",
          card: {
            title: "2 cambios listos",
            sub: SUB,
            rows: [
              { team: halcones, title: "Resultado", detail: "Halcones FC vs Unión Pinos", before: "Pendiente", after: "2-1" },
              { team: halcones, title: "Tabla del Grupo A", detail: "Halcones FC", before: "2.º", after: "1.º" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "league_schedule",
          chip: "Mover un partido",
          question: "Pasa el partido del domingo de 2pm a 4pm.",
          steps: [{ doing: "Buscando horario el domingo a las 4", done: "Domingo 4 PM está libre" }, { doing: "Actualizando la página del calendario", done: "Página del calendario lista" }],
          answer: "Esta es la actualización: el partido del domingo pasa a las 4:00 PM en tu sitio.",
          card: {
            title: "2 cambios listos",
            sub: SUB,
            rows: [
              { icon: "calendar", title: "Calendario", detail: "Lakeview SC vs Northgate City", before: "2:00 PM", after: "4:00 PM" },
              { icon: "website", title: "Sitio web", detail: "Página del calendario", before: "2:00 PM", after: "4:00 PM" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
        {
          id: "league_standings",
          chip: "Cargar un resultado",
          question: "Rangers le ganó 3-1 a United.",
          steps: [{ doing: "Recalculando la tabla", done: "Tabla recalculada" }, { doing: "Actualizando la tabla en tu sitio", done: "Tabla lista" }],
          answer: "Esta es la actualización: Eastside Rangers sube al 2.º lugar.",
          card: {
            title: "3 cambios listos",
            sub: SUB,
            rows: [
              { team: rangers, title: "Resultado", detail: "Rangers vs United", before: "Pendiente", after: "3-1" },
              { team: rangers, title: "Tabla", detail: "Eastside Rangers", before: "4.º", after: "2.º" },
              { team: united, title: "Tabla", detail: "Valley United", before: "2.º", after: "3.º" },
            ],
            apply: APPLY,
            applied: APPLIED,
          },
        },
      ],
    },
  },
};
