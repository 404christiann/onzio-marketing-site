import { test } from "node:test";
import assert from "node:assert/strict";
import {
  VIEW_CONTENT_ATTRIBUTE,
  VIEW_CONTENT_FRACTION,
  VIEW_CONTENT_NAMES,
  VIEW_CONTENT_THRESHOLDS,
  isEnoughInView,
  isViewContentName,
  viewContentAttributes,
} from "../src/lib/tracking/view-content.ts";

const VIEWPORT = { width: 1000, height: 800 };

function section(height: number, visible: number) {
  return { intersection: { width: 1000, height: visible }, target: { width: 1000, height }, viewport: VIEWPORT };
}

test("the fraction is 40%", () => {
  assert.equal(VIEW_CONTENT_FRACTION, 0.4);
});

test("a section shorter than the viewport needs 40% of itself showing", () => {
  assert.equal(isEnoughInView(section(500, 199)), false);
  assert.equal(isEnoughInView(section(500, 200)), true);
  assert.equal(isEnoughInView(section(500, 500)), true);
});

test("a section taller than the viewport needs 40% of the viewport showing", () => {
  // 3 viewports tall: intersectionRatio can never pass 0.34, but 40% of the viewport is reachable.
  assert.equal(isEnoughInView(section(2400, 319)), false);
  assert.equal(isEnoughInView(section(2400, 320)), true);
  assert.equal(isEnoughInView(section(2400, 800)), true);
});

test("a 10-viewport-tall section still fires", () => {
  assert.equal(isEnoughInView(section(8000, 320)), true);
  assert.equal(isEnoughInView(section(8000, 100)), false);
});

test("the old ratio test could not fire for a tall section, this one can", () => {
  const tall = section(2400, 800);
  const ratio = (tall.intersection.height * tall.intersection.width) / (tall.target.height * tall.target.width);
  assert.ok(ratio < VIEW_CONTENT_FRACTION, `ratio ${ratio}`);
  assert.equal(isEnoughInView(tall), true);
});

test("a section exactly as tall as the viewport", () => {
  assert.equal(isEnoughInView(section(800, 319)), false);
  assert.equal(isEnoughInView(section(800, 320)), true);
});

test("float error right at the boundary does not hide a 40% overlap", () => {
  const input = { intersection: { width: 1, height: 0.4 * 3 }, target: { width: 1, height: 3 }, viewport: { width: 1, height: 3 } };
  assert.equal(isEnoughInView(input), true);
});

test("empty or invalid sizes are never in view", () => {
  assert.equal(isEnoughInView(section(0, 0)), false);
  assert.equal(isEnoughInView({ intersection: { width: 0, height: 0 }, target: { width: 1000, height: 500 }, viewport: VIEWPORT }), false);
  assert.equal(isEnoughInView({ ...section(500, 500), viewport: { width: 0, height: 0 } }), false);
  assert.equal(isEnoughInView({ ...section(500, 500), target: { width: Number.NaN, height: 500 } }), false);
});

test("the fraction can be overridden", () => {
  assert.equal(isEnoughInView(section(500, 250), 0.5), true);
  assert.equal(isEnoughInView(section(500, 249), 0.5), false);
});

test("a section that is half off the side of the screen counts by area", () => {
  const input = { intersection: { width: 500, height: 500 }, target: { width: 1000, height: 500 }, viewport: VIEWPORT };
  assert.equal(isEnoughInView(input), true);
  assert.equal(isEnoughInView({ ...input, intersection: { width: 150, height: 500 } }), false);
});

test("thresholds run 0 to 1 in fine steps, so the 40% moment is not skipped", () => {
  assert.equal(VIEW_CONTENT_THRESHOLDS[0], 0);
  assert.equal(VIEW_CONTENT_THRESHOLDS.at(-1), 1);
  for (let index = 1; index < VIEW_CONTENT_THRESHOLDS.length; index += 1) {
    const step = VIEW_CONTENT_THRESHOLDS[index] - VIEW_CONTENT_THRESHOLDS[index - 1];
    assert.ok(step > 0 && step <= 0.011, `step ${step} at ${index}`);
  }
});

test("view-content names and the attribute that carries them", () => {
  assert.deepEqual([...VIEW_CONTENT_NAMES], ["pricing", "teams_features", "leagues_features"]);
  for (const name of VIEW_CONTENT_NAMES) {
    assert.equal(isViewContentName(name), true);
    assert.deepEqual(viewContentAttributes(name), { [VIEW_CONTENT_ATTRIBUTE]: name });
  }
  assert.equal(VIEW_CONTENT_ATTRIBUTE, "data-view-content");
  for (const value of ["Pricing", "features", "", "constructor", null, undefined, 1]) assert.equal(isViewContentName(value), false, JSON.stringify(value));
});
