"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE_SECONDS,
  attributionFromSearch,
  mergeFirstTouch,
  serializeAttributionCookie,
} from "@/lib/tracking/attribution";
import { currentBrowserPlan, currentPageContext, getStoredAttribution, loadMetaPixel, registerPostHog, track } from "@/lib/tracking/browser";
import {
  VIEW_CONTENT_ATTRIBUTE,
  VIEW_CONTENT_THRESHOLDS,
  isEnoughInView,
  isViewContentName,
} from "@/lib/tracking/view-content";
import type { ViewContentName } from "@/lib/tracking/view-content";

const DEFAULT_POSTHOG_HOST = "https://us.i.posthog.com";

// Module-level so React Strict Mode's double effect run never initializes twice or reports a page twice.
let startPromise: Promise<boolean> | undefined;
let lastTrackedPath: string | undefined;
const viewedContent = new Set<ViewContentName>();

function captureAttribution() {
  try {
    const incoming = attributionFromSearch(window.location.search);
    if (incoming.fbclid) incoming.fbclidAt = Date.now();
    const merged = mergeFirstTouch(getStoredAttribution(), incoming);
    if (Object.keys(merged).length === 0) return;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${ATTRIBUTION_COOKIE}=${serializeAttributionCookie(merged)}; path=/; max-age=${ATTRIBUTION_MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
  } catch {
    // Attribution is best effort.
  }
}

async function startTracking(): Promise<boolean> {
  const plan = currentBrowserPlan();
  if (!plan.meta && !plan.posthog) return false;

  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  if (plan.meta && pixelId) loadMetaPixel(pixelId);

  const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (plan.posthog && posthogKey) {
    try {
      const { default: posthog } = await import("posthog-js");
      posthog.init(posthogKey, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || DEFAULT_POSTHOG_HOST,
        autocapture: false,
        capture_pageview: false,
        disable_session_recording: true,
        session_recording: { maskAllInputs: true },
        person_profiles: "identified_only",
      });
      registerPostHog(posthog);
    } catch {
      // Analytics failing to load must never affect the page.
    }
  }

  return true;
}

/** A client-side navigation changes the pathname without a page load, so each new path is its own page view. */
function trackPageView(pathname: string) {
  if (pathname === lastTrackedPath) return;
  lastTrackedPath = pathname;
  viewedContent.clear();
  track("PageView", { ...currentPageContext() });
}

function contentNameOf(element: Element): ViewContentName | undefined {
  const name = element.getAttribute(VIEW_CONTENT_ATTRIBUTE);
  return isViewContentName(name) ? name : undefined;
}

function observeViewContent(): IntersectionObserver | undefined {
  if (typeof IntersectionObserver === "undefined") return undefined;

  let pending = 0;
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const name = contentNameOf(entry.target);
        if (!name || viewedContent.has(name) || !entry.isIntersecting) continue;
        const viewport = entry.rootBounds ?? { width: window.innerWidth, height: window.innerHeight };
        if (!isEnoughInView({ intersection: entry.intersectionRect, target: entry.boundingClientRect, viewport })) continue;
        viewedContent.add(name);
        observer.unobserve(entry.target);
        pending -= 1;
        track("ViewContent", { content_name: name, ...currentPageContext() });
      }
      if (pending <= 0) observer.disconnect();
    },
    { threshold: [...VIEW_CONTENT_THRESHOLDS] },
  );

  for (const element of document.querySelectorAll(`[${VIEW_CONTENT_ATTRIBUTE}]`)) {
    const name = contentNameOf(element);
    if (!name || viewedContent.has(name)) continue;
    observer.observe(element);
    pending += 1;
  }
  if (pending === 0) {
    observer.disconnect();
    return undefined;
  }
  return observer;
}

function ensureStarted(): Promise<boolean> {
  if (!startPromise) {
    captureAttribution();
    startPromise = startTracking().catch(() => false);
  }
  return startPromise;
}

export function TrackingProvider() {
  const pathname = usePathname();

  useEffect(() => {
    let observer: IntersectionObserver | undefined;
    let cancelled = false;

    void ensureStarted().then((active) => {
      if (!active || cancelled) return;
      trackPageView(pathname);
      observer = observeViewContent();
    });

    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}

export default TrackingProvider;
