import { getDictionary } from "@/i18n";
import type { Locale } from "@/i18n/locales";
import { pagePath } from "../i18n";

/** Where a nav or footer link goes: a page or another site, or a section of the home page. */
export type SiteLink = { label: string; href: string } | { label: string; section: string };

type MarkerKind = "coming-soon" | "verify";
export type Marker = { kind: MarkerKind; note: string };

export const markerLabels: Record<Locale, Record<MarkerKind, string>> = {
  en: { "coming-soon": "Coming soon", verify: "Verify" },
  es: { "coming-soon": "Próximamente", verify: "Verificar" },
};

const site = getDictionary("en");
const siteEs = getDictionary("es");


const en = {
  brand: "Onzio",

  nav: {
    links: [
      { label: "Product", section: "how-it-works" },
      { label: "For teams", href: pagePath("en", "teams") },
      { label: "For leagues", href: pagePath("en", "leagues") },
      { label: "Pricing", section: "pricing" },
    ] as SiteLink[],
    homeHref: pagePath("en"),
    bookCall: "Book a call",
    languages: { label: "Language", en: "English", es: "Español" },
    openMenu: site.header.openNavLabel,
    closeMenu: site.header.closeNavLabel,
    primaryLabel: site.header.primaryNavLabel,
    mobileLabel: site.header.mobileNavLabel,
    homeLabel: site.header.homeLabel,
  },

  hero: {
    headline: "Run your team by just telling Onzio.",
    subhead:
      "Onzio is the assistant for soccer teams and leagues. Tell it what changed. It shows you a change card, you approve it, and your website, schedule and rosters stay up to date.",
    primaryCta: "Book a call",
    note: "15 minutes. We quote your plan on the call.",
    chatNote: "Example conversation. Names are made up.",
  },

  pain: {
    headline: "Saturday, 7 AM. The field is closed.",
    body: "Now it's 40 texts, two spreadsheets and a website that still says 5:30 PM. Your staff didn't sign up for this part. Onzio takes it on, one change at a time.",
  },

  how: {
    headline: "Three steps. You approve every change.",
    stepLabel: (n: number) => `Step ${n}`,
    steps: [
      {
        title: "Tell Onzio.",
        body: "Type what changed, like \"Move Saturday's game against TFT FC to 7:00 PM.\"",
      },
      {
        title: "Review the change card.",
        body: "Onzio shows every change, old value to new value, and which pages it touches. Tap Cancel or Apply.",
      },
      {
        title: "Updated everywhere.",
        body: "The schedule, the homepage and the roster match, so parents and fans see the right time.",
        marker: { kind: "coming-soon", note: "for the assistant; today staff make these edits in the Onzio admin portal" } as Marker,
      },
    ] as Array<{ title: string; body: string; marker?: Marker }>,
    trust: "A person on your staff approves every change. Onzio never applies one on its own.",
  },

  handles: {
    headline: "The tedious jobs, handled.",
    tiles: [
      { title: "Move a game", line: "Change the kickoff once, and the schedule and homepage follow." },
      { title: "Update the roster", line: "Add a new signing, or move a player to the reserves." },
      { title: "Post a score", line: "Enter the result, and standings move with it." },
      { title: "Open registration", line: "Open the season, set a deadline and show the Register button." },
      { title: "Create a tryout form", line: "A sign-up form with name, age and position, linked from your site." },
      { title: "Send waivers", line: "See who hasn't signed, and send each one a reminder.", marker: { kind: "verify", note: "" } },
      { title: "League standings", line: "Enter a league score, and the table updates across the league." },
      { title: "Tournaments", line: "Set up groups and a schedule, then enter cup results.", marker: { kind: "verify", note: "" } },
    ] as Array<{ title: string; line: string; marker?: Marker }>,
  },

  lands: {
    headline: "It all lands on the site parents and fans see.",
    teams: {
      title: "A team website your staff can update in minutes.",
      body: "Homepage with the next match, news and sponsors. Roster with photos and numbers. Schedule, results and match summaries. Match day with kickoff, venue, directions and tickets.",
      link: { label: "See teams", href: pagePath("en", "teams") },
      stageLabel: "Staff move the TFT FC match's kickoff to 7:00 PM in the Onzio admin on a phone and save, and Rose City FC's website shows the next home match at 7:00pm.",
    },
    leagues: {
      title: "One website for every team in your league.",
      body: "Team pages, the schedule, standings, results, sign-ups and playoff announcements.",
      marker: { kind: "verify", note: "league-wide sites. The platform code is built around team sites plus a league standings table." } as Marker,
      link: { label: "See leagues", href: pagePath("en", "leagues") },
    },
  },

  proof: {
    headline: "Rose City FC runs on Onzio.",
    crestAlt: "Rose City FC crest",
    body: "Rose City FC, from Pasadena, plays in UPSL Premier SoCal North. Its website, roster, schedule and registration run on Onzio.",
    link: { label: "See the site", href: "https://rosecityfutbolclub.com" },
    stageLabel: "The Onzio admin for Rose City FC: the Schedule page for the 2025–26 season, with Add match and an Edit button on each match.",
  },

  pricing: {
    headline: "One monthly plan. No contract.",
    body: "Every plan includes your website, hosting, the admin portal and updates. We quote it on a short call, based on what your team or league needs.",
    cta: "Book a call",
  },

  faq: {
    headline: "Questions",
    items: [
      { q: "Does it change anything without me?", a: "No. Every change shows up as a card with the old and new values, and nothing is applied until someone on your staff taps Apply." },
      { q: "Can our staff update the website without the assistant?", a: "Yes. Approved staff post scores, change the schedule, and update standings, the roster and news from the Onzio portal. No developer needed." },
      { q: "How much does Onzio cost?", a: "One monthly plan, quoted on a short call. It includes your website, hosting, the admin portal and updates." },
      { q: "Is it month-to-month?", a: "Yes. There's no annual commitment. If you cancel before the next renewal, your access continues through the period you already paid for." },
      { q: "Does Onzio handle registration and payments?", a: "Yes. Create registration forms, collect waivers and player details, and take payments through your own Stripe account. Your existing registration links can stay where they are." },
      { q: "Do I need my own domain?", a: "Bring your own, or we'll help you get one." },
      {
        q: "What about our data and privacy?",
        a: "Your staff sign in to the admin portal with an email code, and each team's data is kept separate.",
        marker: { kind: "verify", note: "add a link to a privacy policy. The marketing repo only has a \"Privacy choices\" page about Meta and PostHog tracking on this site, and I found no policy for customer data." },
      },
    ] as Array<{ q: string; a: string; marker?: Marker }>,
  },

  closing: {
    headline: "Tell us about your team or league.",
    body: "Share a few details and we'll set up a short 15-minute call. We'll show you how Onzio keeps your site up to date.",
    primaryCta: "Book a call",
    form: {
      ariaLabel: site.contact.form.ariaLabel,
      name: { label: site.contact.form.nameLabel, placeholder: site.contact.form.namePlaceholder },
      email: { label: site.contact.form.emailLabel, placeholder: site.contact.form.emailPlaceholder },
      phone: { label: site.contact.form.phoneLabel, placeholder: site.contact.form.phonePlaceholder },
      interestLegend: site.contact.form.interestLegend,
      interests: Object.values(site.contact.form.interests) as string[],
      submit: site.contact.form.submit,
      consent: site.contact.form.consent,
      errorValidation: site.contact.form.errorValidation,
      errorGeneric: site.contact.form.errorGeneric,
    },
  },

  footer: {
    tagline: "Less admin. More soccer.",
    links: [
      { label: site.footer.faq, section: "faq" },
      { label: site.footer.contact, section: "contact" },
      { label: site.footer.roseCityFc, href: "https://rosecityfutbolclub.com" },
      { label: site.footer.privacyChoices, href: "/privacy-choices" },
    ] as SiteLink[],
    copyright: site.footer.copyright.replace("{year}", "2026"),
    opensInNewTab: site.footer.opensInNewTab,
  },
};

export type SiteContent = typeof en;

// The Spanish copy hasn't been reviewed by a native speaker yet.
const es: SiteContent = {
  brand: "Onzio",

  nav: {
    links: [
      { label: "Producto", section: "how-it-works" },
      { label: "Para equipos", href: pagePath("es", "teams") },
      { label: "Para ligas", href: pagePath("es", "leagues") },
      { label: "Precios", section: "pricing" },
    ],
    homeHref: pagePath("es"),
    bookCall: siteEs.header.bookCall,
    languages: { label: "Idioma", en: "English", es: "Español" },
    openMenu: siteEs.header.openNavLabel,
    closeMenu: siteEs.header.closeNavLabel,
    primaryLabel: siteEs.header.primaryNavLabel,
    mobileLabel: siteEs.header.mobileNavLabel,
    homeLabel: siteEs.header.homeLabel,
  },

  hero: {
    headline: "Maneja tu equipo con solo decírselo a Onzio.",
    subhead:
      "Onzio es el asistente para equipos y ligas de fútbol. Dile qué cambió. Te muestra una tarjeta de cambios, tú la apruebas, y tu página web, tu calendario y tus plantillas se mantienen al día.",
    primaryCta: siteEs.header.bookCall,
    note: siteEs.hero.note,
    chatNote: "Conversación de ejemplo. Los nombres son inventados.",
  },

  pain: {
    headline: "Sábado, 7 a. m. La cancha está cerrada.",
    body: "Ahora son 40 mensajes, dos hojas de cálculo y una página web que todavía dice 5:30 p. m. Tu staff no se apuntó para esta parte. Onzio se encarga, un cambio a la vez.",
  },

  how: {
    headline: "Tres pasos. Tú apruebas cada cambio.",
    stepLabel: (n: number) => `Paso ${n}`,
    steps: [
      {
        title: "Dile a Onzio.",
        body: "Escribe qué cambió, como \"Pasa el partido del sábado contra TFT FC a las 7:00 p. m.\"",
      },
      {
        title: "Revisa la tarjeta de cambios.",
        body: "Onzio te muestra cada cambio, del valor anterior al nuevo, y qué páginas toca. Toca Cancelar o Aplicar.",
      },
      {
        title: "Actualizado en todas partes.",
        body: "El calendario, la página de inicio y la plantilla coinciden, así que padres y aficionados ven la hora correcta.",
        marker: { kind: "coming-soon", note: "para el asistente; hoy el staff hace estos cambios en el portal de administración de Onzio" },
      },
    ],
    trust: "Una persona de tu staff aprueba cada cambio. Onzio nunca aplica uno por su cuenta.",
  },

  handles: {
    headline: "Las tareas tediosas, resueltas.",
    tiles: [
      { title: "Mover un partido", line: "Cambia la hora una vez, y el calendario y la página de inicio se actualizan." },
      { title: "Actualizar la plantilla", line: "Agrega un fichaje nuevo o pasa a un jugador a las reservas." },
      { title: "Publicar un marcador", line: "Escribe el resultado, y la tabla se actualiza con él." },
      { title: "Abrir inscripciones", line: "Abre la temporada, pon una fecha límite y muestra el botón de Inscribirse." },
      { title: "Crear formulario de visorías", line: "Un formulario de registro con nombre, edad y posición, enlazado desde tu sitio." },
      { title: "Enviar responsivas", line: "Ve quién no ha firmado y mándale un recordatorio a cada uno.", marker: { kind: "verify", note: "" } },
      { title: "Tablas de la liga", line: "Escribe un marcador de la liga, y la tabla se actualiza en toda la liga." },
      { title: "Torneos", line: "Arma los grupos y el calendario, y luego escribe los resultados de la copa.", marker: { kind: "verify", note: "" } },
    ],
  },

  lands: {
    headline: "Todo llega al sitio que ven padres y aficionados.",
    teams: {
      title: "Una página de equipo que tu staff actualiza en minutos.",
      body: "Inicio con el próximo partido, las noticias y los patrocinadores. Plantilla con fotos y números. Calendario, resultados y resúmenes de partido. Día de partido con la hora, la sede, cómo llegar y los boletos.",
      link: { label: "Ver equipos", href: pagePath("es", "teams") },
      stageLabel: "El staff cambia la hora del partido contra TFT FC a las 7:00 p. m. en el panel de Onzio desde un celular y guarda, y la página de Rose City FC muestra el próximo partido en casa a las 7:00 p. m.",
    },
    leagues: {
      title: "Un solo sitio para todos los equipos de tu liga.",
      body: "Las páginas de los equipos, el calendario, las tablas, los resultados, las inscripciones y los anuncios de la liguilla.",
      marker: { kind: "verify", note: "sitios de toda la liga. El código de la plataforma está hecho alrededor de sitios de equipo más una tabla de la liga." },
      link: { label: "Ver ligas", href: pagePath("es", "leagues") },
    },
  },

  proof: {
    headline: siteEs.hero.proof.text,
    crestAlt: "Escudo de Rose City FC",
    body: "Rose City FC, de Pasadena, juega en la UPSL Premier SoCal North. Su página web, su plantilla, su calendario y sus inscripciones funcionan con Onzio.",
    link: { label: siteEs.hero.proof.link, href: "https://rosecityfutbolclub.com" },
    stageLabel: "El panel de Onzio de Rose City FC: la página del Calendario de la temporada 2025–26, con Agregar partido y un botón Editar en cada partido.",
  },

  pricing: {
    headline: "Un solo plan mensual. Sin contrato.",
    body: "Todos los planes incluyen tu página web, el hosting, el portal de administración y las actualizaciones. Lo cotizamos en una llamada corta, según lo que necesite tu equipo o tu liga.",
    cta: siteEs.header.bookCall,
  },

  faq: {
    headline: siteEs.faq.title,
    items: [
      { q: "¿Cambia algo sin que yo lo apruebe?", a: "No. Cada cambio aparece como una tarjeta con el valor anterior y el nuevo, y no se aplica nada hasta que alguien de tu staff toca Aplicar." },
      { q: "¿Puede nuestro staff actualizar la página sin el asistente?", a: "Sí. El staff autorizado publica marcadores, cambia el calendario y actualiza las tablas, la plantilla y las noticias desde el portal de Onzio. No necesitas un desarrollador." },
      { q: "¿Cuánto cuesta Onzio?", a: "Un solo plan mensual, que cotizamos en una llamada corta. Incluye tu página web, el hosting, el portal de administración y las actualizaciones." },
      { q: "¿Es mes a mes?", a: "Sí. No hay compromiso anual. Si cancelas antes de la próxima renovación, tu acceso sigue hasta el final del periodo que ya pagaste." },
      { q: "¿Onzio maneja inscripciones y pagos?", a: "Sí. Crea formularios de inscripción, recoge responsivas y datos de los jugadores, y cobra con tu propia cuenta de Stripe. Tus enlaces de inscripción actuales pueden seguir donde están." },
      { q: "¿Necesito mi propio dominio?", a: "Trae el tuyo, o te ayudamos a conseguir uno." },
      {
        q: "¿Y nuestros datos y la privacidad?",
        a: "Tu staff entra al portal de administración con un código que le llega por correo electrónico, y los datos de cada equipo se guardan por separado.",
        marker: { kind: "verify", note: "agregar un enlace a una política de privacidad. El repo de marketing solo tiene una página de \"Opciones de privacidad\" sobre el rastreo de Meta y PostHog en este sitio, y no encontré una política para los datos de los clientes." },
      },
    ],
  },

  closing: {
    headline: siteEs.contact.title,
    body: "Compártenos algunos datos y agendamos una llamada corta de 15 minutos. Te mostramos cómo Onzio mantiene tu sitio al día.",
    primaryCta: siteEs.header.bookCall,
    form: {
      ariaLabel: siteEs.contact.form.ariaLabel,
      name: { label: siteEs.contact.form.nameLabel, placeholder: siteEs.contact.form.namePlaceholder },
      email: { label: siteEs.contact.form.emailLabel, placeholder: siteEs.contact.form.emailPlaceholder },
      phone: { label: siteEs.contact.form.phoneLabel, placeholder: siteEs.contact.form.phonePlaceholder },
      interestLegend: siteEs.contact.form.interestLegend,
      interests: Object.values(siteEs.contact.form.interests),
      submit: siteEs.contact.form.submit,
      consent: siteEs.contact.form.consent,
      errorValidation: siteEs.contact.form.errorValidation,
      errorGeneric: siteEs.contact.form.errorGeneric,
    },
  },

  footer: {
    tagline: "Menos administración. Más fútbol.",
    links: [
      { label: siteEs.footer.faq, section: "faq" },
      { label: siteEs.footer.contact, section: "contact" },
      { label: siteEs.footer.roseCityFc, href: "https://rosecityfutbolclub.com" },
      { label: siteEs.footer.privacyChoices, href: "/es/privacy-choices" },
    ],
    copyright: siteEs.footer.copyright.replace("{year}", "2026"),
    opensInNewTab: siteEs.footer.opensInNewTab,
  },
};

const contents: Record<Locale, SiteContent> = { en, es };

export const getContent = (locale: Locale): SiteContent => contents[locale];

export const content = en;

export const visuals = {
  roseCityCrest: { src: "/images/rose-city/crest.webp", width: 192, height: 192, alt: "Rose City FC crest" },
  logo: { src: "/onzio-logo.png", width: 500, height: 500 },
} as const;
