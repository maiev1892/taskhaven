import type { Task } from "@/src/domain/task";

export interface TaskRepository {
  findAll(): Promise<Task[]>;
  save(task: Task): Promise<void>;
  remove(id: string): Promise<void>;
  replaceAll(tasks: Task[]): Promise<void>;
}
