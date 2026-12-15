import type { Locale, SitePath } from "../../i18n/locales.ts";
import type { Audience } from "./audience.ts";
import type { PageContext } from "./page-context.ts";

type BuyerAudience = Exclude<Audience, "other">;

export type PostHogOnlyEvent =
  | { name: "buyer_card_click"; props: { audience: BuyerAudience; target: SitePath } }
  | { name: "language_switch"; props: { from: Locale; to: Locale } }
  | { name: "assistant_question"; props: { audience: BuyerAudience; question_id: string } };

const BUYER_TARGET = { team: "/teams", league: "/leagues" } as const satisfies Record<BuyerAudience, SitePath>;

export function buyerCardClick(audience: BuyerAudience): PostHogOnlyEvent {
  return { name: "buyer_card_click", props: { audience, target: BUYER_TARGET[audience] } };
}

export function languageSwitch(from: Locale, to: Locale): PostHogOnlyEvent {
  return { name: "language_switch", props: { from, to } };
}

export function assistantQuestion(audience: BuyerAudience, questionId: string): PostHogOnlyEvent {
  return { name: "assistant_question", props: { audience, question_id: questionId } };
}

export function postHogOnlyProperties(event: PostHogOnlyEvent, context: PageContext): Record<string, string> {
  return { ...context, ...event.props };
}

export type PostHogCapturer = {
  capture(name: string, properties?: Record<string, unknown>, options?: { transport?: "sendBeacon"; send_instantly?: boolean }): unknown;
};

/**
 * These events fire on clicks that navigate away, so they go out over sendBeacon, which the browser finishes after the
 * page unloads.
 */
export function sendPostHogOnly(
  event: PostHogOnlyEvent,
  deps: { enabled: boolean; posthog: PostHogCapturer | undefined; context: PageContext },
): boolean {
  try {
    if (!deps.enabled || !deps.posthog) return false;
    deps.posthog.capture(event.name, postHogOnlyProperties(event, deps.context), {
      transport: "sendBeacon",
      send_instantly: true,
    });
    return true;
  } catch {
    return false;
  }
}
