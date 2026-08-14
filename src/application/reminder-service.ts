import type { Task } from "@/src/domain/task";

const offsets = { "at-time": 0, "10-minutes": 10 * 60_000, "1-hour": 60 * 60_000, "1-day": 24 * 60 * 60_000 } as const;

export function reminderTime(task: Task): number | null {
  if (task.completed || task.deletedAt || task.reminder === "none" || !task.dueTime) return null;
  const due = new Date(`${task.dueDate}T${task.dueTime}:00`).getTime();
  return due - offsets[task.reminder];
}

export async function notifyDueTasks(tasks: Task[]): Promise<number> {
  const now = Date.now();
  const notified = new Set<string>(JSON.parse(localStorage.getItem("taskhaven-notified") || "[]"));
  const due = tasks.filter((task) => {
    const time = reminderTime(task);
    return time !== null && time <= now && now - time < 15 * 60_000 && !notified.has(`${task.id}:${task.updatedAt}`);
  });
  if (!due.length) return 0;
  if ("__TAURI_INTERNALS__" in window) {
    const { isPermissionGranted, requestPermission, sendNotification } = await import("@tauri-apps/plugin-notification");
    let granted = await isPermissionGranted();
    if (!granted) granted = (await requestPermission()) === "granted";
    if (granted) due.forEach((task) => sendNotification({ title: `TaskHaven · ${task.title}`, body: task.dueTime ? `Due at ${task.dueTime}` : "This task is due." }));
  } else if ("Notification" in window) {
    const permission = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (permission === "granted") due.forEach((task) => new Notification(`TaskHaven · ${task.title}`, { body: `Due at ${task.dueTime}` }));
  }
  due.forEach((task) => notified.add(`${task.id}:${task.updatedAt}`));
  localStorage.setItem("taskhaven-notified", JSON.stringify([...notified].slice(-200)));
  return due.length;
}
