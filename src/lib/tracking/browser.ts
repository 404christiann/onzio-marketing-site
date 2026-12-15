import type { PostHog } from "posthog-js";
import { ATTRIBUTION_COOKIE, parseAttributionCookie } from "./attribution.ts";
import type { Attribution } from "./attribution.ts";
import { isTrackingBlocked, parseCookieHeader } from "./consent.ts";
import { createDeduper, createEventId } from "./event-id.ts";
import { readPageContext } from "./page-context.ts";
import type { PageContext } from "./page-context.ts";
import { planBrowserFanout, shouldCaptureInPostHogFromBrowser } from "./plan.ts";
import { sendPostHogOnly } from "./posthog-only.ts";
import type { PostHogOnlyEvent } from "./posthog-only.ts";

type TrackEventName = "PageView" | "ViewContent" | "Lead";

type FbqFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue?: unknown[][];
  push?: unknown;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: FbqFunction;
    _fbq?: FbqFunction;
  }
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
}

const deduper = createDeduper();
let posthogInstance: PostHog | undefined;

export function registerPostHog(instance: PostHog): void {
  posthogInstance = instance;
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof document !== "undefined";
}

function isBrowserTrackingBlocked(): boolean {
  if (!isBrowser()) return true;
  return isTrackingBlocked({
    gpcSignal: navigator.globalPrivacyControl === true,
    sentGpcHeader: null,
    cookieHeader: document.cookie,
  });
}

export function currentBrowserPlan(): { meta: boolean; posthog: boolean } {
  return planBrowserFanout({
    blocked: isBrowserTrackingBlocked(),
    pixelId: process.env.NEXT_PUBLIC_META_PIXEL_ID,
    posthogKey: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  });
}

/** Meta Pixel's standard fbevents.js loader, written without the inline snippet. */
export function loadMetaPixel(pixelId: string): void {
  if (!isBrowser() || window.fbq) return;

  const fbq: FbqFunction = (...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue?.push(args);
  };
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.queue = [];
  // Our own track("PageView") is the only PageView; stop the pixel's history listener.
  fbq.disablePushState = true;
  window.fbq = fbq;
  if (!window._fbq) window._fbq = fbq;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);

  fbq("init", pixelId);
}

export function track(name: TrackEventName, props?: Record<string, unknown>, opts?: { eventId?: string }): void {
  try {
    if (!isBrowser()) return;
    const plan = currentBrowserPlan();
    if (!plan.meta && !plan.posthog) return;

    const eventId = opts?.eventId ?? createEventId();
    if (!deduper.shouldFire(name, eventId)) return;

    const properties = props ?? {};

    if (plan.meta && typeof window.fbq === "function") {
      window.fbq("track", name, properties, { eventID: eventId });
    }

    if (plan.posthog && posthogInstance && shouldCaptureInPostHogFromBrowser(name)) {
      posthogInstance.capture(name, { ...properties, event_id: eventId });
    }
  } catch {
    // Tracking must never break the page.
  }
}

export function trackPostHogOnly(event: PostHogOnlyEvent): void {
  try {
    if (!isBrowser()) return;
    sendPostHogOnly(event, { enabled: currentBrowserPlan().posthog, posthog: posthogInstance, context: currentPageContext() });
  } catch {
    // Tracking must never break the page.
  }
}

export function currentPageContext(): PageContext {
  return isBrowser() ? readPageContext(document) : {};
}

export function getPostHogDistinctId(): string | undefined {
  try {
    const id = posthogInstance?.get_distinct_id();
    return typeof id === "string" && id.length > 0 ? id : undefined;
  } catch {
    return undefined;
  }
}

export function getStoredAttribution(): Attribution {
  if (!isBrowser()) return {};
  return parseAttributionCookie(parseCookieHeader(document.cookie)[ATTRIBUTION_COOKIE]);
}
