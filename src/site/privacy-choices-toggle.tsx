"use client";

import { useSyncExternalStore } from "react";
import type { Dictionary } from "@/i18n";
import { OPT_OUT_COOKIE, hasOptOutCookie } from "@/lib/tracking/consent";
import { Pill } from "./pill";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// useSyncExternalStore compares snapshots by identity, so the snapshot is a string.
function getSnapshot(): string {
  const optedOut = hasOptOutCookie(document.cookie) ? "1" : "0";
  const gpc = navigator.globalPrivacyControl === true ? "1" : "0";
  return `${optedOut}|${gpc}`;
}

function getServerSnapshot(): string | null {
  return null;
}

function writeOptOutCookie(optOut: boolean) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = optOut
    ? `${OPT_OUT_COOKIE}=1; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure}`
    : `${OPT_OUT_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}`;
  listeners.forEach((listener) => listener());
}

export function PrivacyChoicesToggle({ dict }: { dict: Dictionary["privacyChoices"]["toggle"] }) {
  const snapshot = useSyncExternalStore<string | null>(subscribe, getSnapshot, getServerSnapshot);

  if (snapshot === null) {
    return <p aria-live="polite">{dict.checking}</p>;
  }

  const optedOut = snapshot.startsWith("1");
  const gpc = snapshot.endsWith("1");

  const toggle = () => {
    const optOut = !optedOut;
    if (optOut && typeof window.fbq === "function") {
      try {
        window.fbq("consent", "revoke");
      } catch {
        // Ignore pixel errors.
      }
    }
    writeOptOutCookie(optOut);
  };

  return (
    <div aria-live="polite">
      <p>
        <strong>{dict.statusLine.replace("{status}", optedOut ? dict.optedOut : dict.notOptedOut)}</strong>
      </p>
      {gpc && <p>{dict.gpcNotice}</p>}
      <p>
        <Pill onClick={toggle}>{optedOut ? dict.optBackIn : dict.optOutButton}</Pill>
      </p>
    </div>
  );
}
