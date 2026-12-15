import type { Locale } from "@/i18n/locales";

export const CHAT_COPIES = {
  en: {
    pending: "Waiting for you",
    undo: "Undo",
    payment: "Payment",
    previewForm: "Preview form",
    hideForm: "Hide form preview",
    payAndRegister: (fee: string) => `Pay ${fee} and register`,
    secureVia: "Secure checkout via",
    previewOnly: "Preview only",
    pause: "Pause the demo",
    play: "Play the demo",
    yes: "Yes",
    semifinal: "Semifinal",
    final: "Final",
    anotherTeam: "Another team",
    from: (place: string) => `from ${place}`,
  },
  // The Spanish copy hasn't been reviewed by a native speaker yet.
  es: {
    pending: "Esperándote",
    undo: "Deshacer",
    payment: "Pago",
    previewForm: "Ver el formulario",
    hideForm: "Ocultar el formulario",
    payAndRegister: (fee: string) => `Paga ${fee} e inscríbete`,
    secureVia: "Pago seguro con",
    previewOnly: "Solo vista previa",
    pause: "Pausar la demo",
    play: "Reproducir la demo",
    yes: "Sí",
    semifinal: "Semifinal",
    final: "Final",
    anotherTeam: "Otro equipo",
    from: (place: string) => `del ${place}`,
  },
} satisfies Record<Locale, unknown>;

export const CHAT_COPY = CHAT_COPIES.en;
