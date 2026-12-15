import { createHmac, timingSafeEqual } from "node:crypto";

// cal.com sends `x-cal-signature-256`, a bare hex HMAC-SHA256 of the raw body. Without a secret it sends
// "no-secret-provided", which fails the hex check.
const HEX_DIGEST = /^[0-9a-fA-F]{64}$/;

export function verifyCalSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  secret: string | null | undefined,
): boolean {
  try {
    if (typeof secret !== "string" || secret.length === 0) return false;
    if (typeof signatureHeader !== "string" || signatureHeader.length === 0) return false;
    if (typeof rawBody !== "string") return false;
    if (!HEX_DIGEST.test(signatureHeader)) return false;
    const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest();
    const received = Buffer.from(signatureHeader, "hex");
    if (received.length !== expected.length) return false;
    return timingSafeEqual(received, expected);
  } catch {
    return false;
  }
}
