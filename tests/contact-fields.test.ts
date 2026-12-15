import { test } from "node:test";
import assert from "node:assert/strict";
import { contactFields, isContactField } from "../src/lib/contact-fields.ts";

test("a name is 2 to 80 characters once trimmed", () => {
  const { isValid } = contactFields.name;
  assert.equal(isValid("A"), false);
  assert.equal(isValid("  A  "), false);
  assert.equal(isValid("Al"), true);
  assert.equal(isValid(`  ${"a".repeat(80)}  `), true);
  assert.equal(isValid("a".repeat(81)), false);
});

test("an email follows the server's pattern and is at most 254 characters", () => {
  const { isValid } = contactFields.email;
  assert.equal(isValid(" Ana@Example.COM "), true);
  assert.equal(isValid("a@b.c"), true);
  assert.equal(isValid("ana@example"), false);
  assert.equal(isValid("ana example@b.co"), false);
  assert.equal(isValid("a@@b.co"), false);
  assert.equal(isValid(`${"x".repeat(254 - "@b.co".length)}@b.co`), true);
  assert.equal(isValid(`${"x".repeat(255 - "@b.co".length)}@b.co`), false);
});

test("a phone number is 7 to 30 phone characters with at least 7 digits", () => {
  const { isValid } = contactFields.phone;
  assert.equal(isValid("(555) 123-4567"), true);
  assert.equal(isValid(" +1 555.123.4567 "), true);
  assert.equal(isValid("123456"), false);
  assert.equal(isValid("(-) (-) (-) 12 34 56"), false);
  assert.equal(isValid("555-abc-4567"), false);
  assert.equal(isValid("1".repeat(30)), true);
  assert.equal(isValid("1".repeat(31)), false);
});

test("each input's maxLength is where its rule stops accepting", () => {
  assert.equal(contactFields.name.isValid("a".repeat(contactFields.name.maxLength)), true);
  assert.equal(contactFields.name.isValid("a".repeat(contactFields.name.maxLength + 1)), false);
  assert.equal(contactFields.email.isValid(`${"x".repeat(contactFields.email.maxLength - 5)}@b.co`), true);
  assert.equal(contactFields.email.isValid(`${"x".repeat(contactFields.email.maxLength - 4)}@b.co`), false);
  assert.equal(contactFields.phone.isValid("1".repeat(contactFields.phone.maxLength)), true);
  assert.equal(contactFields.phone.isValid("1".repeat(contactFields.phone.maxLength + 1)), false);
});

test("only the form's own inputs are contact fields", () => {
  for (const name of ["name", "email", "phone"]) assert.equal(isContactField(name), true);
  for (const name of ["interest", "companyWebsite", "constructor", "toString"]) assert.equal(isContactField(name), false);
});
