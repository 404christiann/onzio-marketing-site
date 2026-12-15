import { test } from "node:test";
import assert from "node:assert/strict";
import { readBodyCapped } from "../src/lib/booking/body.ts";

const encoder = new TextEncoder();

function streamRequest(
  chunks: Uint8Array[],
  counters: { pulled: number; cancelled: boolean },
  headers: Record<string, string> = {},
): Request {
  let index = 0;
  const stream = new ReadableStream<Uint8Array>(
    {
      pull(controller) {
        if (index >= chunks.length) {
          controller.close();
          return;
        }
        counters.pulled += 1;
        controller.enqueue(chunks[index]);
        index += 1;
      },
      cancel() {
        counters.cancelled = true;
      },
    },
    { highWaterMark: 0 },
  );
  return new Request("http://localhost/api/cal-webhook", {
    method: "POST",
    body: stream,
    headers,
    duplex: "half",
  } as RequestInit);
}

test("under-limit body returns its text", async () => {
  const request = new Request("http://localhost/x", { method: "POST", body: "{\"ok\":true}" });
  assert.deepEqual(await readBodyCapped(request, 100), { ok: true, text: "{\"ok\":true}" });
});

test("missing body returns empty text", async () => {
  const request = new Request("http://localhost/x", { method: "POST" });
  assert.deepEqual(await readBodyCapped(request, 100), { ok: true, text: "" });
});

test("content-length over the cap is rejected without reading", async () => {
  const counters = { pulled: 0, cancelled: false };
  const request = streamRequest([encoder.encode("abc")], counters, { "content-length": "101" });
  assert.deepEqual(await readBodyCapped(request, 100), { ok: false, reason: "too_large" });
  assert.equal(counters.pulled, 0);
});

test("oversized chunked body without content-length stops reading early", async () => {
  const counters = { pulled: 0, cancelled: false };
  const total = 1000;
  const chunks = Array.from({ length: total }, () => encoder.encode("x".repeat(100)));
  const request = streamRequest(chunks, counters);
  assert.equal(request.headers.get("content-length"), null);
  assert.deepEqual(await readBodyCapped(request, 1000), { ok: false, reason: "too_large" });
  assert.ok(counters.pulled < total, `pulled ${counters.pulled} of ${total}`);
  assert.ok(counters.pulled <= 20, `pulled ${counters.pulled}`);
  assert.equal(counters.cancelled, true);
});

test("a body of exactly the cap is accepted", async () => {
  const counters = { pulled: 0, cancelled: false };
  const request = streamRequest([encoder.encode("a".repeat(50)), encoder.encode("b".repeat(50))], counters);
  const result = await readBodyCapped(request, 100);
  assert.deepEqual(result, { ok: true, text: `${"a".repeat(50)}${"b".repeat(50)}` });
});

test("multibyte bodies are counted in bytes, not characters", async () => {
  // 40 characters but 120 bytes (3 bytes each).
  const text = "€".repeat(40);
  assert.equal(text.length, 40);
  assert.equal(encoder.encode(text).byteLength, 120);
  const counters = { pulled: 0, cancelled: false };
  const request = streamRequest([encoder.encode(text)], counters);
  assert.deepEqual(await readBodyCapped(request, 100), { ok: false, reason: "too_large" });

  const fits = new Request("http://localhost/x", { method: "POST", body: text });
  assert.deepEqual(await readBodyCapped(fits, 120), { ok: true, text });
});

test("a multibyte character split across chunks decodes intact", async () => {
  const bytes = encoder.encode("a€b");
  const counters = { pulled: 0, cancelled: false };
  const request = streamRequest([bytes.slice(0, 2), bytes.slice(2)], counters);
  assert.deepEqual(await readBodyCapped(request, 100), { ok: true, text: "a€b" });
});
