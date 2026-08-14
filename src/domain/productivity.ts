import type { Task } from "./task";

export type FocusSession = { id: string; taskId: string; taskTitle: string; startedAt: string; endedAt: string; durationMinutes: number };
export type ActivityKind = "created" | "updated" | "completed" | "reopened" | "deleted" | "restored" | "focused";
export type Activity = { id: string; taskId: string; taskTitle: string; kind: ActivityKind; createdAt: string };

export function weeklyInsights(tasks: Task[], sessions: FocusSession[], now = new Date()) {
  const start = new Date(now); start.setDate(now.getDate() - 6); start.setHours(0, 0, 0, 0);
  const active = tasks.filter((task) => !task.deletedAt);
  const completed = active.filter((task) => task.completedAt && new Date(task.completedAt) >= start);
  const created = active.filter((task) => new Date(task.createdAt) >= start);
  const focusMinutes = sessions.filter((session) => new Date(session.endedAt) >= start).reduce((sum, session) => sum + session.durationMinutes, 0);
  const days = Array.from({ length: 7 }, (_, index) => { const date = new Date(start); date.setDate(start.getDate() + index); const key = date.toISOString().slice(0, 10); return { key, label: new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(date), completed: completed.filter((task) => task.completedAt?.slice(0, 10) === key).length }; });
  const categories = Object.entries(active.reduce<Record<string, number>>((result, task) => ({ ...result, [task.category]: (result[task.category] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  return { completed: completed.length, created: created.length, rate: created.length ? Math.min(100, Math.round(completed.length / created.length * 100)) : completed.length ? 100 : 0, focusMinutes, days, categories };
}

export function calendarTasks(tasks: Task[], year: number, month: number) {
  return tasks.filter((task) => !task.deletedAt && new Date(`${task.dueDate}T00:00:00`).getFullYear() === year && new Date(`${task.dueDate}T00:00:00`).getMonth() === month);
}
