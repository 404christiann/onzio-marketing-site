"use client";

import Image from "next/image";
import {
  At, CalendarBlank, CaretCircleDown, Check, ClipboardText, DotsSixVertical, Eye, Globe, Plus, Ranking, Signature,
  SquaresFour, TextT, Trophy, Users, type Icon,
} from "@phosphor-icons/react";
import type { Locale } from "@/i18n/locales";
import { visuals } from "../shared/content";
import { useLocale } from "../locale-context";
import { Bar, Collapse, Popover, Spinner, Stage, States, Window, type Act } from "../stage/kit";
import "../stage/stage.css";
import "./form-builder.css";

type Group = "teams" | "leagues";
type Save = "idle" | "saving" | "saved";
type S = { menu: boolean; added: boolean; label: string; focus: boolean; save: Save; picked: boolean };

type Field = { label: string; type: keyof typeof TYPES; required?: boolean };

const TYPES = {
  text: { icon: TextT },
  choice: { icon: CaretCircleDown },
  date: { icon: CalendarBlank },
  email: { icon: At },
  signature: { icon: Signature },
} satisfies Record<string, { icon: Icon }>;

/**
 * The Spanish hasn't been reviewed by a native speaker yet. It stays as short as the English where a column is tight
 * (Oblig., Ver, the field names).
 */
const UI = {
  en: {
    types: { text: "Short text", choice: "Choice", date: "Date", email: "Email", signature: "Signature" },
    required: "Required", optional: "Optional", save: "Save", saving: "Saving…", saved: "Saved", open: "Open", preview: "Preview",
    addField: "Add field", settings: "Settings", registration: "Registration",
    label: (org: string, title: string, field: string) => `Illustration: the Onzio admin for ${org}, on its ${title} form. Staff click Add field, add "${field}", and save. Names and numbers are made up.`,
  },
  es: {
    types: { text: "Texto corto", choice: "Opción", date: "Fecha", email: "Correo", signature: "Firma" },
    required: "Oblig.", optional: "Opcional", save: "Guardar", saving: "Guardando…", saved: "Guardado", open: "Abierta", preview: "Ver",
    addField: "Agregar campo", settings: "Ajustes", registration: "Inscripciones",
    label: (org: string, title: string, field: string) => `Ilustración: el panel de Onzio de ${org}, en su formulario de ${title.toLowerCase()}. El staff hace clic en Agregar campo, agrega "${field}" y guarda. Los nombres y las cifras son inventados.`,
  },
} satisfies Record<Locale, unknown>;

type Form = {
  org: string; role: string; crest: string; url: string; title: string; season: string; fields: Field[];
  add: { label: string; type: keyof typeof TYPES }; settings: Array<{ k: string; v: string | null }>;
  nav: Array<{ label: string; icon: Icon; active?: boolean }>;
};

const FORMS_EN: Record<Group, Form> = {
  teams: {
    org: "Rose City Futbol Club",
    role: "Club administration",
    crest: visuals.roseCityCrest.src,
    url: "rosecityfutbolclub.com/admin",
    title: "Player registration",
    season: "Spring season",
    fields: [
      { label: "Player name", type: "text", required: true },
      { label: "Date of birth", type: "date", required: true },
      { label: "Position", type: "choice" },
      { label: "Parent email", type: "email", required: true },
      { label: "Waiver", type: "signature", required: true },
    ],
    add: { label: "Jersey size", type: "choice" },
    settings: [{ k: "Closes", v: "Mar 1" }, { k: "Fee", v: "$25.00 per player" }, { k: "Payments", v: "Stripe" }],
    nav: [
      { label: "Dashboard", icon: SquaresFour },
      { label: "Website", icon: Globe },
      { label: "Competition", icon: Trophy },
      { label: "Roster", icon: Users },
      { label: "Schedule", icon: CalendarBlank },
      { label: "Registration", icon: ClipboardText, active: true },
    ],
  },
  leagues: {
    org: "Valley Sunday League",
    role: "League administration",
    crest: "/images/assistant/crests/league.svg",
    url: "valleysundayleague.com/admin",
    title: "Team registration",
    season: "Summer Cup",
    fields: [
      { label: "Team name", type: "text", required: true },
      { label: "Head coach", type: "text", required: true },
      { label: "Coach email", type: "email", required: true },
      { label: "Age group", type: "choice", required: true },
      { label: "League waiver", type: "signature", required: true },
    ],
    add: { label: "Home field", type: "text" },
    settings: [{ k: "Closes", v: null }, { k: "Fee", v: null }, { k: "Payments", v: "Stripe" }],
    nav: [
      { label: "Dashboard", icon: SquaresFour },
      { label: "Website", icon: Globe },
      { label: "Teams", icon: Users },
      { label: "Schedule", icon: CalendarBlank },
      { label: "Standings", icon: Ranking },
      { label: "Registration", icon: ClipboardText, active: true },
    ],
  },
};

const FORMS_ES: Record<Group, Form> = {
  teams: {
    org: "Rose City Futbol Club",
    role: "Administración del club",
    crest: visuals.roseCityCrest.src,
    url: "rosecityfutbolclub.com/admin",
    title: "Inscripción de jugadores",
    season: "Temporada de primavera",
    fields: [
      { label: "Jugador", type: "text", required: true },
      { label: "Fecha de nacimiento", type: "date", required: true },
      { label: "Posición", type: "choice" },
      { label: "Correo del tutor", type: "email", required: true },
      { label: "Responsiva", type: "signature", required: true },
    ],
    add: { label: "Talla de jersey", type: "choice" },
    settings: [{ k: "Cierra", v: "1 mar" }, { k: "Cuota", v: "$25.00 por jugador" }, { k: "Pagos", v: "Stripe" }],
    nav: [
      { label: "Panel", icon: SquaresFour },
      { label: "Sitio web", icon: Globe },
      { label: "Competencia", icon: Trophy },
      { label: "Plantilla", icon: Users },
      { label: "Calendario", icon: CalendarBlank },
      { label: "Inscripciones", icon: ClipboardText, active: true },
    ],
  },
  leagues: {
    org: "Liga Dominical del Valle",
    role: "Administración de la liga",
    crest: "/images/assistant/crests/league.svg",
    url: "valleysundayleague.com/admin",
    title: "Inscripción de equipos",
    season: "Copa de Verano",
    fields: [
      { label: "Equipo", type: "text", required: true },
      { label: "Entrenador", type: "text", required: true },
      { label: "Correo del DT", type: "email", required: true },
      { label: "Categoría", type: "choice", required: true },
      { label: "Responsiva de la liga", type: "signature", required: true },
    ],
    add: { label: "Cancha local", type: "text" },
    settings: [{ k: "Cierra", v: null }, { k: "Cuota", v: null }, { k: "Pagos", v: "Stripe" }],
    nav: [
      { label: "Panel", icon: SquaresFour },
      { label: "Sitio web", icon: Globe },
      { label: "Equipos", icon: Users },
      { label: "Calendario", icon: CalendarBlank },
      { label: "Tabla", icon: Ranking },
      { label: "Inscripciones", icon: ClipboardText, active: true },
    ],
  },
};

const FORMS: Record<Locale, Record<Group, Form>> = { en: FORMS_EN, es: FORMS_ES };

const START: S = { menu: false, added: false, label: "", focus: false, save: "idle", picked: false };

function scriptFor(form: Form) {
  const { add } = form;
  return async (a: Act<S>) => {
    await a.wait(1300);
    a.mark("add");
    await a.click({ at: "add", x: 0.4, y: 0.55 });
    await a.set({ menu: true });
    await a.wait(650);
    await a.click({ at: `opt-${add.type}`, x: 0.35, y: 0.5 });
    await a.set({ menu: false, added: true, focus: true, picked: true });
    await a.wait(500);
    await a.type("label", add.label, { interval: 70 });
    await a.wait(600);
    a.mark("save");
    await a.click({ at: "save", x: 0.4, y: 0.55 });
    await a.set({ focus: false, save: "saving" });
    await a.wait(750);
    await a.set({ save: "saved" });
    await a.wait(2800);
  };
}

function Row({ field, label, focus, target }: { field: Field; label?: string; focus?: boolean; target?: string }) {
  const ui = UI[useLocale()];
  const type = TYPES[field.type];
  const Glyph = type.icon;
  return (
    <div className="fb-row" data-focus={focus || undefined} data-target={target}>
      <DotsSixVertical size={14} weight="bold" className="fb-row__grip" aria-hidden="true" />
      <span className="fb-row__label">
        {label ?? field.label}
        {focus ? <span className="fb-caret" /> : null}
      </span>
      <span className="fb-row__type">
        <Glyph size={13} weight="bold" aria-hidden="true" />
        {ui.types[field.type]}
      </span>
      <span className="fb-row__req" data-on={field.required || undefined}>{field.required ? ui.required : ui.optional}</span>
    </div>
  );
}

function SaveButton({ save }: { save: Save }) {
  const ui = UI[useLocale()];
  return (
    <span className="oa-save fb-save" data-state={save} data-target="save">
      <States
        value={save}
        states={{
          idle: <span className="oa-save__label">{ui.save}</span>,
          saving: <span className="oa-save__label"><Spinner size={13} className="oa-save__spin" />{ui.saving}</span>,
          saved: <span className="oa-save__label"><Check size={14} weight="bold" aria-hidden="true" />{ui.saved}</span>,
        }}
      />
    </span>
  );
}

function Editor({ group, s, compact }: { group: Group; s: S; compact: boolean }) {
  const locale = useLocale(), ui = UI[locale];
  const form = FORMS[locale][group];
  const fields = compact ? form.fields.slice(0, 4) : form.fields;
  const addField: Field = { label: form.add.label, type: form.add.type };
  return (
    <div className="oa-page fb-page">
      <div className="oa-main fb-main">
        <div className="fb-head">
          <div>
            <div className="fb-eyebrow">{form.season} · <span className="fb-open">{ui.open}</span></div>
            <div className="oa-title fb-title">{form.title}</div>
          </div>
          <div className="fb-actions">
            {compact ? null : <span className="fb-ghost"><Eye size={14} weight="bold" aria-hidden="true" />{ui.preview}</span>}
            <SaveButton save={s.save} />
          </div>
        </div>

        <div className="fb-body">
          <div className="fb-fields">
            {fields.map(field => <Row key={field.label} field={field} />)}
            <Collapse open={s.added} reveal="clip">
              <Row field={addField} label={s.label} focus={s.focus} target="new-row" />
            </Collapse>
            <div className="fb-addwrap">
              <span className="fb-add" data-target="add" data-on={s.menu || undefined}>
                <Plus size={13} weight="bold" aria-hidden="true" />{ui.addField}
              </span>
              <Popover show={s.menu} origin="top left" className="fb-menu">
                {(Object.keys(TYPES) as Array<keyof typeof TYPES>).filter(k => k !== "email").map(k => {
                  const Glyph = TYPES[k].icon;
                  return (
                    <span key={k} className="fb-menu__item" data-target={`opt-${k}`}>
                      <Glyph size={14} weight="bold" aria-hidden="true" />{ui.types[k]}
                    </span>
                  );
                })}
              </Popover>
            </div>
          </div>

          {compact ? null : (
            <div className="fb-settings">
              <div className="fb-settings__title">{ui.settings}</div>
              {form.settings.map(({ k, v }) => (
                <div key={k} className="fb-setting">
                  <span className="fb-setting__k">{k}</span>
                  {v ? <span className="fb-setting__v">{v}</span> : <Bar w={64} h={8} tone={2} />}
                </div>
              ))}
              <div className="fb-setting">
                <span className="fb-setting__k">{ui.registration}</span>
                <span className="fb-toggle" data-on="" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Sidebar({ group }: { group: Group }) {
  const form = FORMS[useLocale()][group];
  return (
    <div className="oa-side fb-side">
      <div className="oa-side__club">
        <Image className="oa-side__crest" src={form.crest} width={32} height={32} alt="" />
        <div>
          <div className="oa-side__name">{form.org}</div>
          <div className="oa-side__role">{form.role}</div>
        </div>
      </div>
      <div className="oa-side__nav">
        {form.nav.map(({ label, icon: Glyph, active }) => (
          <div key={label} className="oa-nav" data-active={active || undefined}>
            <Glyph size={16} weight={active ? "fill" : "regular"} className="oa-nav__icon" aria-hidden="true" />
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formBuilderLabel(group: Group, locale: Locale = "en") {
  const form = FORMS[locale][group];
  return UI[locale].label(form.org, form.title, form.add.label);
}

const SCRIPTS = Object.fromEntries((["en", "es"] as const).map(locale => [locale, { teams: scriptFor(FORMS[locale].teams), leagues: scriptFor(FORMS[locale].leagues) }])) as Record<Locale, Record<Group, ReturnType<typeof scriptFor>>>;

export function FormBuilderStage({ group, tone = "surface" }: { group: Group; tone?: "surface" | "green" | "night" }) {
  const locale = useLocale();
  const end: S = { menu: false, added: true, label: FORMS[locale][group].add.label, focus: false, save: "saved", picked: true };
  return (
    <div role="img" aria-label={formBuilderLabel(group, locale)} className="d8s-frame">
      <div aria-hidden="true">
        <Stage<S>
          width={740}
          height={470}
          compact={{ below: 560, width: 350, height: 420 }}
          initial={START}
          poster={end}
          script={SCRIPTS[locale][group]}
          play="once"
          fill
          fidelity="realistic"
          cursor={{ at: { wide: { x: 600, y: 440 }, compact: { x: 300, y: 400 } } }}
          className={`d8s d8s-fb`}
        >
          {(s, _rect, layout) => (
            <div className="fb-ground" data-tone={tone}>
              <Window url={FORMS[locale][group].url} urlShape="pill" className="fb-window">
                <div className="fb-shell">
                  {layout === "wide" ? <Sidebar group={group} /> : null}
                  <Editor group={group} s={s} compact={layout === "compact"} />
                </div>
              </Window>
            </div>
          )}
        </Stage>
      </div>
    </div>
  );
}
