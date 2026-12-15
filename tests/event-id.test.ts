import { test } from "node:test";
import assert from "node:assert/strict";
import { createDeduper, createEventId, isValidEventId } from "../src/lib/tracking/event-id.ts";

test("createEventId returns a valid id by default", () => {
  const id = createEventId();
  assert.equal(isValidEventId(id), true);
  assert.notEqual(createEventId(), id);
});

test("createEventId uses the injected random source", () => {
  assert.equal(createEventId(() => "fixed_id_123"), "fixed_id_123");
});

test("isValidEventId", () => {
  assert.equal(isValidEventId("abcd1234"), true);
  assert.equal(isValidEventId("123e4567-e89b-12d3-a456-426614174000"), true);
  assert.equal(isValidEventId("a".repeat(64)), true);
  assert.equal(isValidEventId("a".repeat(65)), false);
  assert.equal(isValidEventId("short"), false);
  assert.equal(isValidEventId("has space 123"), false);
  assert.equal(isValidEventId("<script>abc"), false);
  assert.equal(isValidEventId(12345678), false);
  assert.equal(isValidEventId(undefined), false);
});

test("deduper fires a (name, eventId) pair only once", () => {
  const deduper = createDeduper();
  assert.equal(deduper.shouldFire("Lead", "event-0001"), true);
  assert.equal(deduper.shouldFire("Lead", "event-0001"), false);
  assert.equal(deduper.shouldFire("PageView", "event-0001"), true);
  assert.equal(deduper.shouldFire("Lead", "event-0002"), true);
});

test("dedupers are independent", () => {
  const a = createDeduper();
  const b = createDeduper();
  assert.equal(a.shouldFire("Lead", "event-0001"), true);
  assert.equal(b.shouldFire("Lead", "event-0001"), true);
});
