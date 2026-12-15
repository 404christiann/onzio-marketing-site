"use client";

import type { MouseEvent } from "react";
import { normalizeCalLink, buildBookingConfig } from "@/lib/booking/metadata";
import { isConfirmedBookingStatus, scheduleEventId } from "@/lib/booking/event-id";
import { fireClientSchedule, readBookingContext } from "@/lib/booking/client";
import { createBookingOpener } from "@/lib/booking/fallback";
import { contactFallbackAction } from "@/lib/booking/contact-fallback";
import { createEmbedScriptTracker, isEmbedExecuted, resetStaleEmbed, waitForEmbedReady } from "@/lib/booking/embed-loader";

const calLink = normalizeCalLink(process.env.NEXT_PUBLIC_CAL_LINK);

type CalApi = (method: string, arg: unknown) => void;
type BookingSuccessEvent = { detail?: { data?: { uid?: unknown; status?: unknown } } };

let listenersRegistered = false;
let calApi: CalApi | undefined;

type CalWindow = { Cal?: unknown };

const embedTracker = createEmbedScriptTracker({
  findScripts: () =>
    Array.from(document.querySelectorAll("script")).filter((script) => script.src.includes("embed.js")),
});

async function loadEmbed(): Promise<void> {
  resetStaleEmbed(window as unknown as CalWindow, embedTracker);
  const { getCalApi } = await import("@calcom/embed-react");
  const cal = (await getCalApi()) as unknown as CalApi;
  await waitForEmbedReady({
    isExecuted: () => isEmbedExecuted(window as unknown as CalWindow),
    tracker: embedTracker,
  });
  calApi = cal;
}

function openBooking(link: string): void {
  const cal = calApi;
  if (!cal) return;
  if (!listenersRegistered) {
    cal("on", {
      action: "bookingSuccessfulV2",
      callback: (event: BookingSuccessEvent) => {
        const data = event.detail?.data;
        // A booking that needs host approval reports PENDING: not a Schedule yet.
        if (!isConfirmedBookingStatus(data?.status)) return;
        const eventId = scheduleEventId(data?.uid);
        if (eventId) fireClientSchedule(eventId);
      },
    });
    listenersRegistered = true;
  }
  cal("modal", {
    calLink: link,
    config: { layout: "month_view", ...buildBookingConfig(readBookingContext()) },
  });
}

const DEFAULT_FALLBACK_HREF = "#contact";

let fallbackHref = DEFAULT_FALLBACK_HREF;

function jumpToContact() {
  const action = contactFallbackAction({
    hasContactSection: document.getElementById("contact") !== null,
    currentHash: window.location.hash,
    fallbackHref,
  });
  if (action.type === "scroll") {
    document.getElementById("contact")?.scrollIntoView();
  } else if (action.type === "hash") {
    window.location.hash = action.hash;
  } else {
    window.location.assign(action.href);
  }
}

let opener: ReturnType<typeof createBookingOpener> | undefined;
if (calLink) {
  opener = createBookingOpener({
    load: loadEmbed,
    isLoaded: () => calApi !== undefined && isEmbedExecuted(window as unknown as CalWindow),
    openModal: () => openBooking(calLink),
    onFallback: jumpToContact,
    setTimer: (callback, ms) => window.setTimeout(callback, ms),
    clearTimer: (handle) => window.clearTimeout(handle as number),
  });
}

export function bookCall(event: MouseEvent<HTMLElement>, href = DEFAULT_FALLBACK_HREF) {
  if (!opener) return;
  event.preventDefault();
  fallbackHref = href;
  opener.click();
}
