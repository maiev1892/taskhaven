import assert from "node:assert/strict";
import test from "node:test";
import { isTask, normalizeTask } from "../src/domain/task.ts";

test("normalizes tasks created by older TaskHaven versions", () => {
  const task = normalizeTask({ id: "legacy-1", title: "Keep my data" });
  assert.equal(task.recurrence, "none");
  assert.deepEqual(task.subtasks, []);
  assert.equal(task.completed, false);
  assert.ok(task.updatedAt);
});

test("rejects malformed backup records", () => {
  assert.equal(isTask({ id: "1", title: "Valid" }), true);
  assert.equal(isTask({ id: "1" }), false);
  assert.equal(isTask(null), false);
});
