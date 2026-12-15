export const OPT_OUT_COOKIE = "onzio_privacy_optout";

export function parseCookieHeader(header: string | null | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (typeof header !== "string" || header.length === 0) return cookies;

  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (!name || Object.prototype.hasOwnProperty.call(cookies, name)) continue;
    const rawValue = part.slice(index + 1).trim();
    let value = rawValue;
    try {
      value = decodeURIComponent(rawValue);
    } catch {
      value = rawValue;
    }
    cookies[name] = value;
  }

  return cookies;
}

export function hasOptOutCookie(cookieHeader: string | null | undefined): boolean {
  return parseCookieHeader(cookieHeader)[OPT_OUT_COOKIE] === "1";
}

export function isTrackingBlocked(input: {
  gpcSignal: boolean;
  sentGpcHeader: string | null | undefined;
  cookieHeader: string | null | undefined;
}): boolean {
  if (input.gpcSignal === true) return true;
  if (typeof input.sentGpcHeader === "string" && input.sentGpcHeader.trim() === "1") return true;
  return hasOptOutCookie(input.cookieHeader);
}
