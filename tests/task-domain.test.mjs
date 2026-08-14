import assert from "node:assert/strict";
import test from "node:test";
import { isTask, normalizeTask } from "../src/domain/task.ts";
import { reminderTime } from "../src/application/reminder-service.ts";
import { calendarTasks, weeklyInsights } from "../src/domain/productivity.ts";

test("normalizes tasks created by older TaskHaven versions", () => {
  const task = normalizeTask({ id: "legacy-1", title: "Keep my data" });
  assert.equal(task.recurrence, "none");
  assert.deepEqual(task.subtasks, []);
  assert.equal(task.completed, false);
  assert.equal(task.dueTime, "");
  assert.equal(task.reminder, "none");
  assert.deepEqual(task.labels, []);
  assert.equal(task.completedAt, null);
  assert.equal(task.deletedAt, null);
  assert.ok(task.updatedAt);
});

test("builds private weekly insights from local task and focus data", () => {
  const now = new Date("2026-08-14T12:00:00");
  const tasks = [normalizeTask({ id: "done", title: "Ship", createdAt: "2026-08-10T09:00:00", completed: true, completedAt: "2026-08-12T10:00:00", category: "Work" })];
  const sessions = [{ id: "session", taskId: "done", taskTitle: "Ship", startedAt: "2026-08-12T09:30:00", endedAt: "2026-08-12T10:00:00", durationMinutes: 30 }];
  const insights = weeklyInsights(tasks, sessions, now);
  assert.equal(insights.completed, 1);
  assert.equal(insights.focusMinutes, 30);
  assert.deepEqual(insights.categories, [["Work", 1]]);
});

test("groups calendar tasks by visible month and excludes Trash", () => {
  const visible = normalizeTask({ id: "visible", title: "Visible", dueDate: "2026-08-14" });
  const deleted = normalizeTask({ id: "deleted", title: "Deleted", dueDate: "2026-08-15", deletedAt: "2026-08-10T00:00:00" });
  assert.deepEqual(calendarTasks([visible, deleted], 2026, 7).map((task) => task.id), ["visible"]);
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
