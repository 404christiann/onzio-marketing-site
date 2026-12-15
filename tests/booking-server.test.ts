import assert from "node:assert/strict";
import test from "node:test";
import { GRAPH_API_VERSION, buildCapiUrl } from "../src/lib/booking/server.ts";

test("GRAPH_API_VERSION looks like vN.0", () => {
  assert.match(GRAPH_API_VERSION, /^v\d+\.0$/);
});

test("buildCapiUrl builds the versioned events URL", () => {
  assert.equal(
    buildCapiUrl("12345", "tok"),
    "https://graph.facebook.com/v27.0/12345/events?access_token=tok",
  );
});

test("buildCapiUrl encodes special characters", () => {
  const pixel = "a/b?c";
  const token = "t&k=1 #x/+";
  const url = buildCapiUrl(pixel, token);
  assert.ok(
    url.startsWith(
      `https://graph.facebook.com/v27.0/${encodeURIComponent(pixel)}/events?access_token=${encodeURIComponent(token)}`,
    ),
  );
  assert.ok(!url.includes(" ") && !url.includes("#"));
  assert.equal(url.split("?").length, 2);
});
