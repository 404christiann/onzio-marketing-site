import { test } from "node:test";
import assert from "node:assert/strict";
import { contactFallbackAction } from "../src/lib/booking/contact-fallback.ts";

test("a page with a contact section jumps to it", () => {
  assert.deepEqual(
    contactFallbackAction({ hasContactSection: true, currentHash: "", fallbackHref: "#contact" }),
    { type: "hash", hash: "#contact" },
  );
  assert.deepEqual(
    contactFallbackAction({ hasContactSection: true, currentHash: "#pricing", fallbackHref: "#contact" }),
    { type: "hash", hash: "#contact" },
  );
});

test("already at #contact, the form is scrolled into view again", () => {
  assert.deepEqual(
    contactFallbackAction({ hasContactSection: true, currentHash: "#contact", fallbackHref: "#contact" }),
    { type: "scroll" },
  );
});

test("a page without a contact section goes to the clicked button's fallbackHref", () => {
  assert.deepEqual(
    contactFallbackAction({ hasContactSection: false, currentHash: "", fallbackHref: "/#contact" }),
    { type: "navigate", href: "/#contact" },
  );
  assert.deepEqual(
    contactFallbackAction({ hasContactSection: false, currentHash: "#top", fallbackHref: "/es#contact" }),
    { type: "navigate", href: "/es#contact" },
  );
});

test("a contact section on the page wins over the fallbackHref", () => {
  const action = contactFallbackAction({ hasContactSection: true, currentHash: "", fallbackHref: "/es#contact" });
  assert.equal(action.type, "hash");
});
