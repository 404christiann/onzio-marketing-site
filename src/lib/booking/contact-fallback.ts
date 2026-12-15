type ContactFallbackAction =
  | { type: "scroll" }
  | { type: "hash"; hash: string }
  | { type: "navigate"; href: string };

export function contactFallbackAction(input: {
  hasContactSection: boolean;
  currentHash: string;
  fallbackHref: string;
}): ContactFallbackAction {
  if (!input.hasContactSection) return { type: "navigate", href: input.fallbackHref };
  if (input.currentHash === "#contact") return { type: "scroll" };
  return { type: "hash", hash: "#contact" };
}
