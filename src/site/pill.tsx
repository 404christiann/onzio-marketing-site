"use client";

import Link from "next/link";
import { bookCall as openBooking } from "@/components/booking/book-call";
import { trackPostHogOnly } from "@/lib/tracking/browser";
import type { PostHogOnlyEvent } from "@/lib/tracking/posthog-only";
import type { MouseEvent, PointerEvent, ReactNode } from "react";
import s from "./site.module.css";

export function Pill({
  children,
  href,
  variant = "green",
  size = "md",
  external,
  block,
  newTabNote,
  className,
  bookCall,
  track,
  onClick,
}: {
  children: ReactNode;
  href?: string;
  variant?: "green" | "white" | "pop";
  size?: "md" | "sm";
  external?: boolean;
  block?: boolean;
  /** Screen-reader text for an external link, e.g. "(opens in a new tab)". */
  newTabNote?: string;
  className?: string;
  bookCall?: boolean;
  /** Reported to PostHog when the pill is clicked. The click is never held back. */
  track?: PostHogOnlyEvent;
  onClick?: () => void;
}) {
  const setFill = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    el.style.setProperty("--fill-x", `${event.clientX - box.left}px`);
    el.style.setProperty("--fill-y", `${event.clientY - box.top}px`);
    // A circle with the diagonal as its radius covers the whole pill from any point inside it.
    el.style.setProperty("--fill-r", `${Math.ceil(Math.hypot(box.width, box.height))}px`);
  };
  const common = {
    className: `${s.pill} ${className ?? ""}`,
    "data-variant": variant,
    "data-size": size,
    "data-block": block || undefined,
    onPointerEnter: setFill,
    onPointerLeave: setFill,
    onClick: (event: MouseEvent<HTMLElement>) => {
      onClick?.();
      if (track) trackPostHogOnly(track);
      if (bookCall) openBooking(event, href);
    },
  };
  const body = (
    <>
      <span>{children}</span>
      {external && newTabNote ? <span className={s.srOnly}>{newTabNote}</span> : null}
    </>
  );

  if (!href) return <button type="button" {...common}>{body}</button>;
  if (external) return <a href={href} target="_blank" rel="noopener noreferrer" {...common}>{body}</a>;
  if (href.startsWith("/")) return <Link href={href} {...common}>{body}</Link>;
  return <a href={href} {...common}>{body}</a>;
}
