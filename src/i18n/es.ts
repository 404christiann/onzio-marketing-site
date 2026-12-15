// The Spanish copy hasn't been reviewed by a native speaker yet.
import { leaguesEs } from "./leagues/es.ts";
import { teamsEs } from "./teams/es.ts";
import type { Dictionary } from "./types.ts";

export const es: Dictionary = {
  languageName: "Español",
  meta: {
    title: "Maneja tu equipo o tu liga en línea | Onzio",
    description:
      "Onzio maneja la presencia en línea de tu equipo o tu liga: la página web, los marcadores, los calendarios y tablas, y las inscripciones, todo desde un solo portal.",
  },
  header: {
    primaryNavLabel: "Navegación principal",
    mobileNavLabel: "Navegación móvil",
    homeLabel: "Inicio de Onzio",
    openNavLabel: "Abrir navegación",
    closeNavLabel: "Cerrar navegación",
    bookCall: "Agenda una llamada",
    links: {
      teams: "Equipos",
      leagues: "Ligas",
      pricing: "Precios",
    },
  },
  hero: {
    title: "Maneja tu equipo o tu liga en línea.",
    copy: "Onzio te da una página web y un solo portal para publicar marcadores, actualizar calendarios y tablas, y recibir inscripciones. Sin desarrollador.",
    note: "15 minutos. Cotizamos tu plan en la llamada.",
    proof: { text: "Rose City FC funciona con Onzio.", link: "Ver el sitio" },
    paths: {
      team: { title: "Para equipos", copy: "Una página de equipo que tu staff actualiza en minutos.", link: "Ver equipos" },
      league: { title: "Para ligas", copy: "Un solo sitio para todos los equipos, el calendario, las tablas, las inscripciones y la liguilla.", link: "Ver ligas" },
    },
  },
  pricing: {
    title: "Precios",
    copy: "Un solo plan mensual, sin contrato. Todos los planes incluyen tu página web, el hosting, el portal de administración y las actualizaciones. Lo cotizamos en una llamada corta, según lo que necesite tu equipo o tu liga.",
  },
  adminTour: {
    stageLabel: "Ilustración: el panel de administración de Onzio de Rose City FC junto a su sitio web público. Agregar un partido. Los nombres y las cifras son inventados.",
    play: "Reproducir",
    pause: "Pausar",
  },
  notFound: {
    title: "Página no encontrada",
    text: "La página que buscas no existe o cambió de lugar.",
    backHome: "Volver al inicio",
  },
  faq: {
    title: "Preguntas",
    items: [
      {
        question: "¿Cuánto cuesta Onzio?",
        answer: "Un solo plan mensual, que cotizamos en una llamada corta. Incluye tu página web, el hosting, el portal de administración y las actualizaciones.",
      },
      {
        question: "¿Necesito mi propio dominio?",
        answer: "Trae el tuyo, o te ayudamos a conseguir uno.",
      },
      {
        question: "¿Puede mi staff actualizar la página?",
        answer: "Sí. El staff autorizado de tu equipo o tu liga publica marcadores, cambia el calendario, actualiza las tablas y la plantilla, y publica noticias desde el portal de Onzio. No necesitas un desarrollador.",
      },
      {
        question: "¿Es mes a mes?",
        answer: "Sí. No hay compromiso anual. Si cancelas antes de la próxima renovación, tu acceso sigue hasta el final del periodo que ya pagaste.",
      },
      {
        question: "¿Onzio maneja inscripciones y pagos?",
        answer: "Sí. Crea formularios de inscripción, recoge responsivas y datos de los jugadores, y cobra con tu propia cuenta de Stripe. Las ligas también pueden emitir credenciales de jugador. Tus enlaces de inscripción actuales pueden seguir donde están.",
      },
    ],
  },
  contact: {
    title: "Cuéntanos de tu equipo o tu liga.",
    intro: "Compártenos algunos datos y agendamos una llamada corta.",
    form: {
      ariaLabel: "Consulta de equipo o liga",
      nameLabel: "Nombre",
      namePlaceholder: "Tu nombre",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "tu@tuequipo.com",
      phoneLabel: "Número de teléfono",
      phonePlaceholder: "(555) 123-4567",
      interestLegend: "¿Qué te interesa?",
      interests: {
        "team-portal": "Página web y portal del equipo",
        "league-portal": "Página web y portal de la liga",
        "something-else": "Otra cosa",
      },
      submit: "Enviar consulta",
      sending: "Enviando consulta…",
      consent: "Al enviar, aceptas que Onzio se comunique contigo sobre tu consulta.",
      successTitle: "Gracias por escribirnos.",
      successText: "Tu consulta fue enviada. Nos pondremos en contacto pronto.",
      errorValidation: "Completa todos los campos con información válida.",
      errorGeneric: "No pudimos enviar tu consulta. Inténtalo de nuevo.",
    },
  },
  footer: {
    homeLabel: "Inicio de Onzio",
    faq: "Preguntas",
    contact: "Contacto",
    roseCityFc: "Sitio de Rose City FC",
    reel: "Mira el reel",
    opensInNewTab: "(se abre en una pestaña nueva)",
    privacyChoices: "No vender ni compartir mi información personal",
    copyright: "© {year} Onzio",
  },
  privacyChoices: {
    metaTitle: "Opciones de privacidad · Onzio",
    metaDescription: "Elige si Onzio comparte con Meta información sobre tus visitas y el formulario de contacto, y cómo contamos las visitas al sitio con PostHog.",
    title: "Opciones de privacidad",
    intro:
      "Cuando estas herramientas están activas, Onzio puede compartir con Meta información sobre cómo navegas este sitio y cuándo envías el formulario de contacto, para medir nuestros anuncios, y con PostHog, para entender cómo se usa el sitio.",
    optOut:
      "Aquí puedes optar por no compartir esta información. Si lo haces, dejamos de compartir información con Meta desde este navegador. Seguimos contando las visitas básicas al sitio con PostHog, sin grabaciones de sesión y sin tu nombre, correo electrónico ni teléfono.",
    gpc: "Si tu navegador envía una señal de Global Privacy Control, la tratamos automáticamente como una opción de no compartir.",
    backHome: "Volver a Onzio",
    toggle: {
      checking: "Revisando tu elección actual…",
      statusLine: "Estado actual: {status}",
      optedOut: "Optaste por no compartir",
      notOptedOut: "No has optado por no compartir",
      gpcNotice:
        "Tu navegador está enviando una señal de Global Privacy Control. La respetamos automáticamente, así que no compartimos tus datos con Meta mientras esté activa.",
      optBackIn: "Volver a compartir",
      optOutButton: "Dejar de compartir",
    },
  },
  reelSlot: {
    placeholder: "Espacio para clip del reel",
  },
  teams: teamsEs,
  leagues: leaguesEs,
};
