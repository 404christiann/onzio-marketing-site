"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Every element under the returned ref with `data-reveal` gets `data-in` once a fraction of it is on screen, and keeps
 * it. With reduced motion, or without IntersectionObserver, everything is marked in at once.
 */
function useReveal<T extends HTMLElement = HTMLDivElement>(threshold = 0.15) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      items.forEach(item => item.setAttribute("data-in", ""));
      return;
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-in", "");
        observer.unobserve(entry.target);
      }
    }, { threshold, rootMargin: "0px 0px -8% 0px" });
    items.forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, [threshold]);

  return ref;
}

export function RevealScope({ className, children, threshold }: { className?: string; children: ReactNode; threshold?: number }) {
  const ref = useReveal<HTMLDivElement>(threshold);
  return <div ref={ref} className={className}>{children}</div>;
}
