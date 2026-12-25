import assert from "node:assert/strict";
import { test } from "node:test";
import { createEventReader, isRetryable } from "../lib/analysis-stream.ts";
import { idleProgress, progressReducer } from "../lib/progress.ts";

const stages = ["uploading", "reading", "scoring"].map((id) => ({ id }));
const run = (...actions) =>
  actions.reduce(progressReducer, idleProgress);
const start = { type: "start", stages };

test("follows real stages and never moves backwards", () => {
  const state = run(start, { type: "stage", id: "scoring" });
  assert.equal(state.current, 2);
  assert.equal(progressReducer(state, { type: "stage", id: "reading" }), state);
  assert.equal(progressReducer(state, { type: "stage", id: "unknown" }), state);
});

test("shows a measured percentage but never 100% while running", () => {
  assert.equal(run(start, { type: "percent", percent: 42.9 }).percent, 42);
  assert.equal(run(start, { type: "percent", percent: 99.9 }).percent, 99);
  assert.equal(run(start, { type: "percent", percent: 100 }).percent, null);
  const next = run(
    start,
    { type: "percent", percent: 42 },
    { type: "stage", id: "reading" }
  );
  assert.equal(next.percent, null);
});

test("ends once, then starts again from a clean state", () => {
  const done = run(start, { type: "succeed" });
  assert.deepEqual([done.status, done.current], ["success", 3]);
  assert.equal(progressReducer(done, { type: "stage", id: "reading" }), done);

  const failed = run(
    start,
    { type: "stage", id: "reading" },
    { type: "fail", error: "No", canRetry: true }
  );
  assert.deepEqual([failed.status, failed.current], ["error", 1]);
  assert.deepEqual(progressReducer(failed, start), run(start));
  assert.deepEqual(progressReducer(failed, { type: "reset" }), idleProgress);
});

test("reads events from a growing response", () => {
  const read = createEventReader();
  assert.deepEqual(read('{"type":"pi'), []);
  assert.deepEqual(read('{"type":"ping"}\n{"ty'), [{ type: "ping" }]);
  assert.deepEqual(read('{"type":"ping"}\n{"type":"ping"}\n'), [
    { type: "ping" },
  ]);
  assert.deepEqual(read('{"type":"ping"}\n{"type":"ping"}\n'), []);
});

test("offers a retry only when it can help", () => {
  assert.deepEqual(
    [undefined, 500, 503, 429, 400, 413, 415].map(isRetryable),
    [true, true, true, true, false, false, false]
  );
});
