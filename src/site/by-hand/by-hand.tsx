import { Check } from "@phosphor-icons/react/dist/ssr";
import type { Marker } from "../shared/content";
import type { Locale } from "../i18n";
import { MarkerView } from "../marker";
import { FormBuilderStage } from "./form-builder";
import s from "../site.module.css";
import h from "./by-hand.module.css";

type Group = "teams" | "leagues";

type Copy = { h2: string; lede: string; points: string[]; also: string; marker?: Marker };

const en: Record<Group, Copy> = {
  teams: {
    h2: "Rather do it yourself? Every form is yours to edit.",
    lede: "Ask Onzio is one way to get it done, not the only one. In the Onzio admin, your staff build player registration forms by hand, field by field.",
    points: [
      "Add the fields you need",
      "Collect waivers and player details",
      "Take payments through your own Stripe account",
      "Open registration and set a deadline",
    ],
    also: "The same goes for the schedule, scores, standings, the roster and news.",
  },
  leagues: {
    h2: "Rather do it yourself? Team registration, by hand.",
    lede: "Ask Onzio can set it up, but it never has to. In the Onzio admin, your league staff build team registration forms themselves, field by field.",
    points: [
      "Add the fields you need",
      "Collect waivers from every team",
      "Take payments through your own Stripe account",
      "Open registration and set a deadline",
    ],
    also: "The same goes for the schedule, scores and standings.",
    marker: { kind: "verify", note: "team registration run by a league. The platform's registration forms are built around team sites." },
  },
};

// The Spanish copy hasn't been reviewed by a native speaker yet.
const es: Record<Group, Copy> = {
  teams: {
    h2: "¿Prefieres hacerlo tú? Cada formulario es tuyo para editar.",
    lede: "El Asistente Onzio es una forma de hacerlo, no la única. En el panel de Onzio, tu staff arma a mano los formularios de inscripción de jugadores, campo por campo.",
    points: [
      "Agrega los campos que necesitas",
      "Recoge responsivas y datos de los jugadores",
      "Cobra con tu propia cuenta de Stripe",
      "Abre las inscripciones y pon una fecha límite",
    ],
    also: "Lo mismo para el calendario, los marcadores, las tablas, la plantilla y las noticias.",
  },
  leagues: {
    h2: "¿Prefieres hacerlo tú? Inscripción de equipos, a mano.",
    lede: "El Asistente Onzio puede armarlo, pero nunca es obligatorio. En el panel de Onzio, el staff de tu liga arma los formularios de inscripción de equipos, campo por campo.",
    points: [
      "Agrega los campos que necesitas",
      "Recoge las responsivas de cada equipo",
      "Cobra con tu propia cuenta de Stripe",
      "Abre las inscripciones y pon una fecha límite",
    ],
    also: "Lo mismo para el calendario, los marcadores y las tablas.",
    marker: { kind: "verify", note: "inscripción de equipos manejada por una liga. Los formularios de inscripción de la plataforma están hechos para sitios de equipo." },
  },
};

export function ByHand({ group, locale }: { group: Group; locale: Locale }) {
  const c = (locale === "es" ? es : en)[group];
  return (
    <section className={`${s.wrap} ${s.section} ${h.byHand}`} id="by-hand" aria-labelledby="by-hand-title">
      <div className={h.text} data-reveal>
        <h2 className={s.h2} id="by-hand-title">{c.h2}</h2>
        <p className={s.lede}>{c.lede}</p>
        <ul className={h.points}>
          {c.points.map(point => (
            <li key={point}><Check size={16} weight="bold" aria-hidden="true" />{point}</li>
          ))}
        </ul>
        <p className={h.also}>{c.also}</p>
        {c.marker ? <MarkerView marker={c.marker} locale={locale} /> : null}
      </div>
      <div className={h.shot} data-reveal style={{ "--i": 1 } as React.CSSProperties}>
        <FormBuilderStage group={group} tone="green" />
      </div>
    </section>
  );
}
