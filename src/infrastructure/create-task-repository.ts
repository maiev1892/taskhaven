import type { TaskRepository } from "@/src/application/task-repository";
import { IndexedDbTaskRepository } from "./indexeddb-task-repository";

export async function createTaskRepository(): Promise<TaskRepository> {
  if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
    const { TauriSqliteTaskRepository } = await import("./tauri-sqlite-task-repository");
    return new TauriSqliteTaskRepository();
  }
  return new IndexedDbTaskRepository();
}
