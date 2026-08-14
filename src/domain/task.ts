export type Priority = "low" | "medium" | "high";
export type Recurrence = "none" | "daily" | "weekly" | "monthly";
export type ReminderOffset = "none" | "at-time" | "10-minutes" | "1-hour" | "1-day";

export type Subtask = {
  id: string;
  title: string;
  completed: boolean;
};

export type Task = {
  id: string;
  title: string;
  notes: string;
  dueDate: string;
  dueTime: string;
  reminder: ReminderOffset;
  priority: Priority;
  category: string;
  labels: string[];
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  deletedAt: string | null;
  order: number;
  recurrence: Recurrence;
  subtasks: Subtask[];
};

export type TaskInput = Pick<Task, "title" | "notes" | "dueDate" | "dueTime" | "reminder" | "priority" | "category" | "labels" | "recurrence" | "subtasks">;

export function normalizeTask(task: Partial<Task> & Pick<Task, "id" | "title">): Task {
  const createdAt = task.createdAt ?? new Date().toISOString();
  return {
    id: task.id,
    title: task.title,
    notes: task.notes ?? "",
    dueDate: task.dueDate ?? new Date().toISOString().slice(0, 10),
    dueTime: task.dueTime ?? "",
    reminder: task.reminder ?? "none",
    priority: task.priority ?? "medium",
    category: task.category ?? "Personal",
    labels: Array.isArray(task.labels) ? task.labels.filter((label): label is string => typeof label === "string") : [],
    completed: task.completed ?? false,
    createdAt,
    updatedAt: task.updatedAt ?? createdAt,
    completedAt: task.completedAt ?? null,
    deletedAt: task.deletedAt ?? null,
    order: task.order ?? Date.now(),
    recurrence: task.recurrence ?? "none",
    subtasks: Array.isArray(task.subtasks) ? task.subtasks : [],
  };
}

export function isTask(value: unknown): value is Task {
  if (!value || typeof value !== "object") return false;
  const task = value as Record<string, unknown>;
  return typeof task.id === "string" && typeof task.title === "string";
}
