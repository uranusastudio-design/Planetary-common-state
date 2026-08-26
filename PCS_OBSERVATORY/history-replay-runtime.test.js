import test from "node:test";
import assert from "node:assert/strict";
await import("./history-replay-runtime.js");
const runtime = globalThis.PCSHistoryReplayRuntime;
const frames = [
  { frame_id: "a", timestamp: "2026-08-26T00:00:00Z" },
  { frame_id: "b", timestamp: "2026-08-26T00:15:00Z" },
  { frame_id: "c", timestamp: "2026-08-26T01:00:00Z" },
];

test("previous and next stay inside the real frame index", () => {
  assert.equal(runtime.previous(0), 0);
  assert.equal(runtime.previous(2), 1);
  assert.deepEqual(runtime.next({ frames, index: 0, gapThresholdSeconds: 1800, gapPolicy: "stop" }), { index: 1, state: "FRAME_ADVANCED" });
  assert.equal(runtime.next({ frames, index: 2, gapThresholdSeconds: 1800, gapPolicy: "stop" }).state, "END_OF_ARCHIVE");
});

test("missing STOP holds and SKIP advances without interpolation", () => {
  assert.deepEqual(runtime.next({ frames, index: 1, gapThresholdSeconds: 1800, gapPolicy: "stop" }), { index: 1, state: "STOPPED_AT_MISSING_FRAME" });
  assert.deepEqual(runtime.next({ frames, index: 1, gapThresholdSeconds: 1800, gapPolicy: "skip" }), { index: 2, state: "MISSING_FRAME_SKIPPED" });
});

test("0.5x, 1x and 2x produce the requested frame cadence", () => {
  assert.equal(runtime.delayMs(0.5), 2000);
  assert.equal(runtime.delayMs(1), 1000);
  assert.equal(runtime.delayMs(2), 500);
});
