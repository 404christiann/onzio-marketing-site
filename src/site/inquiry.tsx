"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleNotch } from "@phosphor-icons/react/dist/ssr";
import type { Dictionary } from "@/i18n";
import { contactFields } from "@/lib/contact-fields";
import { inquiryErrorMessage, sendInquiry } from "@/lib/tracking/send-inquiry";
import { Pill } from "./pill";
import s from "./site.module.css";

const copy = {
  en: { sending: "Sending", sent: "Sent", sentNote: "Inquiry sent" },
  es: { sending: "Enviando", sent: "Enviada", sentNote: "Consulta enviada" },
};

/** The first input whose value the server would refuse, or null when the form can be sent. */
export function firstInvalid(form: HTMLFormElement) {
  for (const [name, { isValid }] of Object.entries(contactFields)) {
    const input = form.querySelector<HTMLInputElement>(`input[name=${name}]`);
    if (input && !isValid(input.value)) return input;
  }
  return null;
}

// The send plays for at least this long, so a fast reply still reads as label, spinner, check.
const MIN_SENDING_MS = 900;
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

type Phase = "idle" | "sending" | "sent";

export function InquirySubmit({ label, locale, errors }: {
  label: string;
  locale: keyof typeof copy;
  errors: Pick<Dictionary["contact"]["form"], "errorValidation" | "errorGeneric">;
}) {
  const t = copy[locale];
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const holder = useRef<HTMLSpanElement>(null);
  const timers = useRef<number[]>([]);

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)); };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };

  const shake = (button: HTMLButtonElement) => {
    if (reducedMotion()) return;
    button.animate(
      { transform: ["translateX(0)", "translateX(-6px)", "translateX(5px)", "translateX(-3px)", "translateX(2px)", "translateX(0)"] },
      { duration: 360, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
    );
  };

  async function submit() {
    const button = holder.current?.closest("button");
    const form = button?.form;
    if (!button || !form || phase !== "idle") return;
    const invalid = firstInvalid(form);
    if (invalid) {
      shake(button);
      invalid.focus();
      return;
    }
    clear();
    setError("");
    setPhase("sending");
    const [result] = await Promise.all([sendInquiry(form, locale), new Promise(done => later(MIN_SENDING_MS, () => done(null)))]);
    if (result.ok) { setPhase("sent"); return; }
    setPhase("idle");
    setError(inquiryErrorMessage(result, locale, errors));
    shake(button);
  }

  useEffect(() => {
    const form = holder.current?.closest("form");
    if (!form) return;
    const reset = () => { setError(""); setPhase(p => (p === "sent" ? "idle" : p)); };
    form.addEventListener("input", reset);
    return () => { form.removeEventListener("input", reset); clear(); };
  }, []);

  useEffect(() => {
    const card = holder.current?.closest<HTMLElement>(`.${s.formCard}`);
    if (!card) return;
    let raf = 0, done: (() => void) | null = null;
    const glow = () => {
      card.removeAttribute("data-arrived");
      void card.offsetWidth; // Forces a reflow so the glow restarts if it was still playing.
      card.setAttribute("data-arrived", "");
    };
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href="#contact"]');
      if (!link || event.defaultPrevented) return;
      done?.();
      // Wait until the page has held still for a few frames (scrollend isn't everywhere yet), at most 2.5s.
      let last = -1, still = 0;
      const start = performance.now();
      const watch = () => {
        const y = scrollY;
        still = y === last ? still + 1 : 0;
        last = y;
        if (still >= 4 || performance.now() - start > 2500) { done = null; glow(); return; }
        raf = requestAnimationFrame(watch);
      };
      raf = requestAnimationFrame(watch);
      done = () => cancelAnimationFrame(raf);
    };
    const onEnd = (event: AnimationEvent) => { if (event.target === card) card.removeAttribute("data-arrived"); };
    document.addEventListener("click", onClick);
    card.addEventListener("animationend", onEnd);
    return () => { document.removeEventListener("click", onClick); card.removeEventListener("animationend", onEnd); cancelAnimationFrame(raf); };
  }, []);

  return (
    <>
      <Pill block onClick={submit}>
        <span ref={holder} className={s.send} data-phase={phase}>
          {/* The label stays the button's name in every phase; the status line below announces the send. */}
          <span className={s.sendLayer} data-layer="idle">{label}</span>
          <span className={s.sendLayer} data-layer="sending" aria-hidden="true">
            <CircleNotch className={s.sendSpin} size={20} weight="bold" />
          </span>
          <span className={s.sendLayer} data-layer="sent" aria-hidden="true">
            <Check className={s.sendCheck} size={20} weight="bold" />
            {t.sent}
          </span>
        </span>
      </Pill>
      <span className={s.srOnly} role="status" aria-live="polite">
        {phase === "sending" ? t.sending : phase === "sent" ? t.sentNote : ""}
      </span>
      {error && <p className={s.formError} role="alert">{error}</p>}
    </>
  );
}
