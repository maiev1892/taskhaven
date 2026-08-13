import type { TaskRepository } from "@/src/application/task-repository";
import { normalizeTask, type Task } from "@/src/domain/task";

const DB_NAME = "taskhaven-tasks";
const LEGACY_DB_NAME = "ruang-tasks";
const STORE = "tasks";

const openNamedDb = (name: string) => new Promise<IDBDatabase>((resolve, reject) => {
  const request = indexedDB.open(name, 2);
  request.onupgradeneeded = () => {
    if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" });
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const readFrom = async (name: string): Promise<Task[]> => {
  const db = await openNamedDb(name);
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll();
    request.onsuccess = () => resolve((request.result as Task[]).map(normalizeTask));
    request.onerror = () => reject(request.error);
  });
};

export class IndexedDbTaskRepository implements TaskRepository {
  async findAll(): Promise<Task[]> {
    const tasks = await readFrom(DB_NAME);
    if (tasks.length || !(await indexedDB.databases()).some((database) => database.name === LEGACY_DB_NAME)) return tasks;
    const legacy = await readFrom(LEGACY_DB_NAME);
    if (legacy.length) await this.replaceAll(legacy);
    return legacy;
  }

  async save(task: Task): Promise<void> {
    const db = await openNamedDb(DB_NAME);
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readwrite").objectStore(STORE).put(normalizeTask(task));
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async remove(id: string): Promise<void> {
    const db = await openNamedDb(DB_NAME);
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE, "readwrite").objectStore(STORE).delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async replaceAll(tasks: Task[]): Promise<void> {
    const db = await openNamedDb(DB_NAME);
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, "readwrite");
      const store = transaction.objectStore(STORE);
      store.clear();
      tasks.map(normalizeTask).forEach((task) => store.put(task));
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  }
}
