import Database from "@tauri-apps/plugin-sql";
import type { TaskRepository } from "@/src/application/task-repository";
import { normalizeTask, type Task } from "@/src/domain/task";

type TaskRow = {
  id: string;
  title: string;
  notes: string;
  due_date: string;
  due_time: string;
  reminder: Task["reminder"];
  priority: Task["priority"];
  category: string;
  labels_json: string;
  completed: number;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  deleted_at: string | null;
  sort_order: number;
  recurrence: Task["recurrence"];
  subtasks_json: string;
};

export class TauriSqliteTaskRepository implements TaskRepository {
  private databasePromise = Database.load("sqlite:taskhaven.db");

  async findAll(): Promise<Task[]> {
    const database = await this.databasePromise;
    const rows = await database.select<TaskRow[]>("SELECT * FROM tasks ORDER BY sort_order, due_date");
    return rows.map((row) => normalizeTask({
      id: row.id,
      title: row.title,
      notes: row.notes,
      dueDate: row.due_date,
      dueTime: row.due_time,
      reminder: row.reminder,
      priority: row.priority,
      category: row.category,
      labels: JSON.parse(row.labels_json || "[]"),
      completed: Boolean(row.completed),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      completedAt: row.completed_at,
      deletedAt: row.deleted_at,
      order: row.sort_order,
      recurrence: row.recurrence,
      subtasks: JSON.parse(row.subtasks_json),
    }));
  }

  async save(task: Task): Promise<void> {
    const database = await this.databasePromise;
    await database.execute(
      `INSERT INTO tasks (id, title, notes, due_date, due_time, reminder, priority, category, labels_json, completed, created_at, updated_at, completed_at, deleted_at, sort_order, recurrence, subtasks_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET title = excluded.title, notes = excluded.notes, due_date = excluded.due_date,
       due_time = excluded.due_time, reminder = excluded.reminder, priority = excluded.priority, category = excluded.category,
       labels_json = excluded.labels_json, completed = excluded.completed, updated_at = excluded.updated_at, completed_at = excluded.completed_at, deleted_at = excluded.deleted_at,
       sort_order = excluded.sort_order, recurrence = excluded.recurrence, subtasks_json = excluded.subtasks_json`,
      [task.id, task.title, task.notes, task.dueDate, task.dueTime, task.reminder, task.priority, task.category, JSON.stringify(task.labels), Number(task.completed), task.createdAt, task.updatedAt, task.completedAt, task.deletedAt, task.order, task.recurrence, JSON.stringify(task.subtasks)],
    );
  }

  async remove(id: string): Promise<void> {
    const database = await this.databasePromise;
    await database.execute("DELETE FROM tasks WHERE id = ?", [id]);
  }

  async replaceAll(tasks: Task[]): Promise<void> {
    const database = await this.databasePromise;
    await database.execute("DELETE FROM tasks");
    for (const task of tasks) await this.save(task);
  }
}
