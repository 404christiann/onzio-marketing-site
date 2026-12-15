import type { Locale } from "../i18n";
import { Pill } from "../pill";
import { LeagueSitePhone } from "../stage/league-phone";
import { RoseCitySitePhone } from "../stage/rose-city-phone";
import s from "../site.module.css";
import w from "./we-build.module.css";

type PageKey = "home" | "teams" | "leagues";

type Copy = { h2: string; lede: string; beats: Array<{ title: string; line: string }>; cta: string; phoneLabel: string };

const en: Record<PageKey, Omit<Copy, "cta" | "phoneLabel">> = {
  home: {
    h2: "We build your website. You run it.",
    lede: "No web designer, no developer. We build your team or league website on Onzio and host it. Your staff keep it current from the admin, by hand or with Ask Onzio.",
    beats: [
      { title: "Tell us about your team or league.", line: "On a short call: your crest, your colors and what the site needs to show." },
      { title: "We build your site.", line: "Your homepage, schedule, results and registration, on Onzio." },
      { title: "Your staff run it.", line: "Update it from the admin by hand, or ask Onzio." },
    ],
  },
  teams: {
    h2: "We build your team website. You run it.",
    lede: "No web designer, no developer. We build your club's website on Onzio and host it. Your staff keep it current from the admin, by hand or with Ask Onzio.",
    beats: [
      { title: "Tell us about your club.", line: "On a short call: your crest, your colors and what the site needs to show." },
      { title: "We build your site.", line: "Homepage, roster, schedule, results and match day, on Onzio." },
      { title: "Your staff run it.", line: "Update it from the admin by hand, or ask Onzio." },
    ],
  },
  leagues: {
    h2: "We build your league website. You run it.",
    lede: "No web designer, no developer. We build your league's website on Onzio and host it. Your staff keep it current from the admin, by hand or with Ask Onzio.",
    beats: [
      { title: "Tell us about your league.", line: "On a short call: your crest, your colors, your teams and what the site needs to show." },
      { title: "We build your site.", line: "Team pages, the schedule, standings, results and sign-ups, on Onzio." },
      { title: "Your staff run it.", line: "Update it from the admin by hand, or ask Onzio." },
    ],
  },
};


// The Spanish copy hasn't been reviewed by a native speaker yet.
const es: Record<PageKey, Omit<Copy, "cta" | "phoneLabel">> = {
  home: {
    h2: "Nosotros hacemos tu página web. Tú la manejas.",
    lede: "Sin diseñador web, sin desarrollador. Hacemos la página web de tu equipo o tu liga en Onzio y la alojamos. Tu staff la mantiene al día desde el panel, a mano o con el Asistente Onzio.",
    beats: [
      { title: "Cuéntanos de tu equipo o tu liga.", line: "En una llamada corta: tu escudo, tus colores y lo que el sitio tiene que mostrar." },
      { title: "Hacemos tu sitio.", line: "Tu página de inicio, el calendario, los resultados y las inscripciones, en Onzio." },
      { title: "Tu staff lo maneja.", line: "Lo actualiza desde el panel a mano, o se lo pide a Onzio." },
    ],
  },
  teams: {
    h2: "Nosotros hacemos la página de tu equipo. Tú la manejas.",
    lede: "Sin diseñador web, sin desarrollador. Hacemos la página web de tu club en Onzio y la alojamos. Tu staff la mantiene al día desde el panel, a mano o con el Asistente Onzio.",
    beats: [
      { title: "Cuéntanos de tu club.", line: "En una llamada corta: tu escudo, tus colores y lo que el sitio tiene que mostrar." },
      { title: "Hacemos tu sitio.", line: "Inicio, plantilla, calendario, resultados y día de partido, en Onzio." },
      { title: "Tu staff lo maneja.", line: "Lo actualiza desde el panel a mano, o se lo pide a Onzio." },
    ],
  },
  leagues: {
    h2: "Nosotros hacemos la página de tu liga. Tú la manejas.",
    lede: "Sin diseñador web, sin desarrollador. Hacemos la página web de tu liga en Onzio y la alojamos. Tu staff la mantiene al día desde el panel, a mano o con el Asistente Onzio.",
    beats: [
      { title: "Cuéntanos de tu liga.", line: "En una llamada corta: tu escudo, tus colores, tus equipos y lo que el sitio tiene que mostrar." },
      { title: "Hacemos tu sitio.", line: "Las páginas de los equipos, el calendario, las tablas, los resultados y las inscripciones, en Onzio." },
      { title: "Tu staff lo maneja.", line: "Lo actualiza desde el panel a mano, o se lo pide a Onzio." },
    ],
  },
};

const shared: Record<Locale, Pick<Copy, "cta" | "phoneLabel">> = {
  en: { cta: "Book a call", phoneLabel: "Rose City FC's website on a phone, on Onzio: the next home match card." },
  es: { cta: "Agenda una llamada", phoneLabel: "La página de Rose City FC en un celular, en Onzio: la tarjeta del próximo partido en casa." },
};

const copyFor = (locale: Locale, page: PageKey): Copy => ({ ...(locale === "es" ? es : en)[page], ...shared[locale] });

const TALL = 490;

export function WeBuild({ page, locale }: { page: PageKey; locale: Locale }) {
  const c = copyFor(locale, page);
  return (
    <section className={`${s.wrapCards} ${s.section}`} id="we-build" aria-labelledby="we-build-title">
      <div className={w.card} data-reveal>
        <div className={w.text}>
          <h2 className={w.h2} id="we-build-title">{c.h2}</h2>
          <p className={w.lede}>{c.lede}</p>
          <ul className={w.beats}>
            {c.beats.map(beat => (
              <li key={beat.title}><b>{beat.title}</b> {beat.line}</li>
            ))}
          </ul>
          <Pill href="#contact" variant="pop" bookCall>{c.cta}</Pill>
        </div>
        <div className={w.visual}>
          {page === "leagues" ? (
            <LeagueSitePhone className={w.phone} height={TALL} />
          ) : (
            <RoseCitySitePhone className={w.phone} label={c.phoneLabel} height={TALL} />
          )}
        </div>
      </div>
    </section>
  );
}
