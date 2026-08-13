export type Priority = "low" | "medium" | "high";
export type Recurrence = "none" | "daily" | "weekly" | "monthly";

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
  priority: Priority;
  category: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
  order: number;
  recurrence: Recurrence;
  subtasks: Subtask[];
};

export type TaskInput = Pick<Task, "title" | "notes" | "dueDate" | "priority" | "category" | "recurrence" | "subtasks">;

export function normalizeTask(task: Partial<Task> & Pick<Task, "id" | "title">): Task {
  const createdAt = task.createdAt ?? new Date().toISOString();
  return {
    id: task.id,
    title: task.title,
    notes: task.notes ?? "",
    dueDate: task.dueDate ?? new Date().toISOString().slice(0, 10),
    priority: task.priority ?? "medium",
    category: task.category ?? "Personal",
    completed: task.completed ?? false,
    createdAt,
    updatedAt: task.updatedAt ?? createdAt,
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
