import type { Activity, ActivityKind, FocusSession } from "@/src/domain/productivity";

const read = <T>(key: string): T[] => { try { return JSON.parse(localStorage.getItem(key) || "[]") as T[]; } catch { return []; } };
export const focusStore = {
  list: () => read<FocusSession>("taskhaven-focus-sessions"),
  add: (session: FocusSession) => { const next = [session, ...focusStore.list()].slice(0, 500); localStorage.setItem("taskhaven-focus-sessions", JSON.stringify(next)); return next; },
};
export const activityStore = {
  list: () => read<Activity>("taskhaven-activity"),
  add: (kind: ActivityKind, taskId: string, taskTitle: string) => { const activity: Activity = { id: crypto.randomUUID(), kind, taskId, taskTitle, createdAt: new Date().toISOString() }; const next = [activity, ...activityStore.list()].slice(0, 500); localStorage.setItem("taskhaven-activity", JSON.stringify(next)); return next; },
};
