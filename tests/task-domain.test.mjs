import assert from "node:assert/strict";
import test from "node:test";
import { isTask, normalizeTask } from "../src/domain/task.ts";
import { reminderTime } from "../src/application/reminder-service.ts";

test("normalizes tasks created by older TaskHaven versions", () => {
  const task = normalizeTask({ id: "legacy-1", title: "Keep my data" });
  assert.equal(task.recurrence, "none");
  assert.deepEqual(task.subtasks, []);
  assert.equal(task.completed, false);
  assert.equal(task.dueTime, "");
  assert.equal(task.reminder, "none");
  assert.deepEqual(task.labels, []);
  assert.equal(task.completedAt, null);
  assert.ok(task.updatedAt);
});

test("calculates local reminders without a server", () => {
  const task = normalizeTask({ id: "reminder", title: "Portfolio review", dueDate: "2026-08-14", dueTime: "10:00", reminder: "1-hour" });
  assert.equal(reminderTime(task), new Date("2026-08-14T09:00:00").getTime());
  assert.equal(reminderTime({ ...task, completed: true }), null);
});

test("sanitizes labels while preserving valid legacy values", () => {
  const task = normalizeTask({ id: "labels", title: "Plan", labels: ["Focus", 42, "Work"] });
  assert.deepEqual(task.labels, ["Focus", "Work"]);
});

test("rejects malformed backup records", () => {
  assert.equal(isTask({ id: "1", title: "Valid" }), true);
  assert.equal(isTask({ id: "1" }), false);
  assert.equal(isTask(null), false);
});
