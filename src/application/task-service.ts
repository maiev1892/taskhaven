import { isTask, normalizeTask, type Task, type TaskInput } from "@/src/domain/task";
import type { TaskRepository } from "./task-repository";

export class TaskService {
  constructor(private readonly repository: TaskRepository) {}

  async list(): Promise<Task[]> {
    return (await this.repository.findAll()).map(normalizeTask);
  }

  async create(input: TaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const task = normalizeTask({ ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now });
    await this.repository.save(task);
    return task;
  }

  async save(task: Task): Promise<Task> {
    const normalized = normalizeTask({ ...task, updatedAt: new Date().toISOString() });
    await this.repository.save(normalized);
    return normalized;
  }

  async remove(id: string): Promise<void> {
    await this.repository.remove(id);
  }

  async restore(value: unknown): Promise<Task[]> {
    if (!value || typeof value !== "object" || !Array.isArray((value as { tasks?: unknown }).tasks)) {
      throw new Error("Backup does not contain a task list");
    }
    const backup = value as { version?: unknown; tasks: unknown[] };
    if (typeof backup.version === "number" && backup.version > 2) throw new Error("Backup was created by a newer TaskHaven version");
    const rawTasks = backup.tasks;
    if (!rawTasks.every(isTask)) throw new Error("Backup contains invalid tasks");
    const tasks = rawTasks.map(normalizeTask);
    await this.repository.replaceAll(tasks);
    return tasks;
  }
}
