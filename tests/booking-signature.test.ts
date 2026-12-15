import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { verifyCalSignature } from "../src/lib/booking/signature.ts";

const secret = "test-webhook-secret";
const body = JSON.stringify({ triggerEvent: "BOOKING_CREATED", payload: { uid: "abc123XYZ" } });

function sign(raw: string, key: string): string {
  return createHmac("sha256", key).update(raw, "utf8").digest("hex");
}

test("accepts a valid signature", () => {
  assert.equal(verifyCalSignature(body, sign(body, secret), secret), true);
});

test("accepts uppercase hex of a valid digest", () => {
  assert.equal(verifyCalSignature(body, sign(body, secret).toUpperCase(), secret), true);
});

test("rejects a signature made with the wrong secret", () => {
  assert.equal(verifyCalSignature(body, sign(body, "other-secret"), secret), false);
});

test("rejects a tampered body", () => {
  const signature = sign(body, secret);
  assert.equal(verifyCalSignature(`${body} `, signature, secret), false);
  assert.equal(verifyCalSignature(body.replace("abc123XYZ", "abc123XYz"), signature, secret), false);
});

test("rejects missing or empty headers", () => {
  assert.equal(verifyCalSignature(body, undefined, secret), false);
  assert.equal(verifyCalSignature(body, null, secret), false);
  assert.equal(verifyCalSignature(body, "", secret), false);
});

test("rejects when the secret is empty or unset", () => {
  const signature = sign(body, secret);
  assert.equal(verifyCalSignature(body, signature, ""), false);
  assert.equal(verifyCalSignature(body, signature, undefined), false);
  assert.equal(verifyCalSignature(body, signature, null), false);
  assert.equal(verifyCalSignature(body, sign(body, ""), ""), false);
});

test("rejects wrong-length signatures", () => {
  const signature = sign(body, secret);
  assert.equal(verifyCalSignature(body, signature.slice(0, 63), secret), false);
  assert.equal(verifyCalSignature(body, `${signature}0`, secret), false);
  assert.equal(verifyCalSignature(body, `${signature}${signature}`, secret), false);
});

test("rejects non-hex signatures of the right length", () => {
  const signature = sign(body, secret);
  assert.equal(verifyCalSignature(body, `${signature.slice(0, 63)}g`, secret), false);
  assert.equal(verifyCalSignature(body, "z".repeat(64), secret), false);
  assert.equal(verifyCalSignature(body, ` ${signature.slice(1)}`, secret), false);
});

test("rejects sha256= prefixed values", () => {
  assert.equal(verifyCalSignature(body, `sha256=${sign(body, secret)}`, secret), false);
});

test("rejects the no-secret-provided placeholder", () => {
  assert.equal(verifyCalSignature(body, "no-secret-provided", secret), false);
});
