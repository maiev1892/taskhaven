"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";

type Priority = "low" | "medium" | "high";
type Filter = "today" | "upcoming" | "all" | "completed";

type Task = {
  id: string;
  title: string;
  notes: string;
  dueDate: string;
  priority: Priority;
  category: string;
  completed: boolean;
  createdAt: string;
};

const DB_NAME = "taskhaven-tasks";
const LEGACY_DB_NAME = "ruang-tasks";
const STORE = "tasks";

const openNamedDb = (name: string) =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const openDb = () => openNamedDb(DB_NAME);

const readLegacyTasks = async (): Promise<Task[]> => {
  if (!(await indexedDB.databases()).some((database) => database.name === LEGACY_DB_NAME)) return [];
  const db = await openNamedDb(LEGACY_DB_NAME);
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE).objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result as Task[]);
    request.onerror = () => reject(request.error);
  });
};

const taskRepository = {
  async all(): Promise<Task[]> {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).getAll();
      request.onsuccess = () => resolve(request.result as Task[]);
      request.onerror = () => reject(request.error);
    });
  },
  async put(task: Task) {
    const db = await openDb();
    return new Promise<void>((resolve, reject) => {
      const request = db.transaction(STORE, "readwrite").objectStore(STORE).put(task);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
  async remove(id: string) {
    const db = await openDb();
    return new Promise<void>((resolve, reject) => {
      const request = db.transaction(STORE, "readwrite").objectStore(STORE).delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  },
  async replaceAll(tasks: Task[]) {
    const db = await openDb();
    return new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      const store = tx.objectStore(STORE);
      store.clear();
      tasks.forEach((task) => store.put(task));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  },
};

const todayKey = () => new Date().toISOString().slice(0, 10);
const tomorrowKey = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
};

const starterTasks = (): Task[] => [
  { id: crypto.randomUUID(), title: "Review weekly priorities", notes: "Choose the three outcomes that matter most.", dueDate: todayKey(), priority: "high", category: "Personal", completed: false, createdAt: new Date().toISOString() },
  { id: crypto.randomUUID(), title: "30 minute evening walk", notes: "Leave the phone at home.", dueDate: todayKey(), priority: "medium", category: "Wellbeing", completed: false, createdAt: new Date().toISOString() },
  { id: crypto.randomUUID(), title: "Organize portfolio notes", notes: "Collect ideas for the project case study.", dueDate: tomorrowKey(), priority: "low", category: "Creative", completed: false, createdAt: new Date().toISOString() },
];

export function TaskDashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>("today");
  const [query, setQuery] = useState("");
  const [isComposerOpen, setComposerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    taskRepository.all().then(async (saved) => {
      const legacyTasks = saved.length ? [] : await readLegacyTasks();
      const initial = saved.length ? saved : legacyTasks.length ? legacyTasks : starterTasks();
      if (!saved.length) await Promise.all(initial.map(taskRepository.put));
      setTasks(initial);
      setReady(true);
    });
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
  }, []);

  const counts = useMemo(() => ({
    today: tasks.filter((task) => !task.completed && task.dueDate === todayKey()).length,
    upcoming: tasks.filter((task) => !task.completed && task.dueDate > todayKey()).length,
    all: tasks.filter((task) => !task.completed).length,
    completed: tasks.filter((task) => task.completed).length,
  }), [tasks]);

  const visibleTasks = useMemo(() => tasks
    .filter((task) => {
      if (filter === "today") return !task.completed && task.dueDate === todayKey();
      if (filter === "upcoming") return !task.completed && task.dueDate > todayKey();
      if (filter === "completed") return task.completed;
      return !task.completed;
    })
    .filter((task) => `${task.title} ${task.notes} ${task.category}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate)), [tasks, filter, query]);

  const updateTask = async (task: Task) => {
    setTasks((current) => current.map((item) => item.id === task.id ? task : item));
    await taskRepository.put(task);
  };

  const removeTask = async (id: string) => {
    setTasks((current) => current.filter((task) => task.id !== id));
    await taskRepository.remove(id);
    showToast("Task removed");
  };

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), tasks }, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `taskhaven-backup-${todayKey()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast("Backup downloaded");
  };

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data.tasks)) throw new Error("Invalid backup");
      await taskRepository.replaceAll(data.tasks);
      setTasks(data.tasks);
      showToast("Backup restored");
    } catch {
      showToast("This backup could not be read");
    }
    event.target.value = "";
  };

  const labels: Record<Filter, { title: string; eyebrow: string }> = {
    today: { title: "Today", eyebrow: "Make space for what matters" },
    upcoming: { title: "Upcoming", eyebrow: "A gentle look ahead" },
    all: { title: "All tasks", eyebrow: "Everything in one place" },
    completed: { title: "Completed", eyebrow: "Progress worth noticing" },
  };

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><Image className="brand-mark" src="/favicon.svg" width={38} height={38} alt="" /><span>TaskHaven</span></div>
        <nav aria-label="Task views">
          <p className="nav-label">Workspace</p>
          {(["today", "upcoming", "all", "completed"] as Filter[]).map((item) => (
            <button key={item} className={`nav-item ${filter === item ? "active" : ""}`} onClick={() => setFilter(item)}>
              <span className="nav-icon" aria-hidden="true">{item === "today" ? "☀" : item === "upcoming" ? "◷" : item === "all" ? "□" : "✓"}</span>
              <span>{item === "all" ? "All tasks" : item[0].toUpperCase() + item.slice(1)}</span>
              <span className="count">{counts[item]}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="local-badge"><span className="status-dot" /> Stored on this device</div>
          <div className="data-actions">
            <button onClick={exportData}>Export</button><span>·</span><button onClick={() => importRef.current?.click()}>Import</button>
            <input ref={importRef} type="file" accept="application/json" onChange={importData} hidden />
          </div>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div className="search-wrap"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your tasks…" aria-label="Search tasks" /></div>
          <button className="avatar" aria-label="Local profile">A</button>
        </header>

        <div className="workspace">
          <div className="heading-row">
            <div><p className="eyebrow">{labels[filter].eyebrow}</p><h1>{labels[filter].title}</h1><p className="date-line">{new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</p></div>
            <button className="add-button" onClick={() => { setEditingTask(null); setComposerOpen(true); }}><span>＋</span> Add task</button>
          </div>

          <div className="progress-card">
            <div><p>Daily progress</p><strong>{counts.today === 0 ? "All clear" : `${counts.today} task${counts.today === 1 ? "" : "s"} left`}</strong></div>
            <div className="progress-track"><span style={{ width: `${tasks.filter((t) => t.dueDate === todayKey()).length ? (tasks.filter((t) => t.dueDate === todayKey() && t.completed).length / tasks.filter((t) => t.dueDate === todayKey()).length) * 100 : 100}%` }} /></div>
            <span className="progress-note">Small steps count.</span>
          </div>

          <section className="task-section" aria-live="polite">
            <div className="section-title"><h2>{query ? "Search results" : labels[filter].title}</h2><span>{visibleTasks.length}</span></div>
            {!ready ? <div className="loading-card">Preparing your quiet space…</div> : visibleTasks.length === 0 ? (
              <div className="empty-state"><span>✓</span><h3>Nothing waiting here</h3><p>{query ? "Try a different search." : "Enjoy the breathing room, or add something new."}</p></div>
            ) : visibleTasks.map((task) => (
              <article className={`task-card ${task.completed ? "done" : ""}`} key={task.id}>
                <button className="check" aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`} onClick={() => updateTask({ ...task, completed: !task.completed })}>{task.completed ? "✓" : ""}</button>
                <button className="task-main" onClick={() => { setEditingTask(task); setComposerOpen(true); }}>
                  <span className="task-title">{task.title}</span><span className="task-notes">{task.notes || "No notes"}</span>
                  <span className="task-meta"><span className={`priority ${task.priority}`}>{task.priority}</span><span>{task.category}</span><span>Due {task.dueDate === todayKey() ? "today" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${task.dueDate}T00:00:00`))}</span></span>
                </button>
                <button className="delete" onClick={() => removeTask(task.id)} aria-label={`Delete ${task.title}`}>×</button>
              </article>
            ))}
          </section>
        </div>
      </section>

      {isComposerOpen && <TaskComposer task={editingTask} onClose={() => setComposerOpen(false)} onSave={async (task) => { await updateTask(task); setComposerOpen(false); showToast(editingTask ? "Task updated" : "Task added"); }} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}

function TaskComposer({ task, onClose, onSave }: { task: Task | null; onClose: () => void; onSave: (task: Task) => void }) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [notes, setNotes] = useState(task?.notes ?? "");
  const [dueDate, setDueDate] = useState(task?.dueDate ?? todayKey());
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium");
  const [category, setCategory] = useState(task?.category ?? "Personal");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    onSave({ id: task?.id ?? crypto.randomUUID(), title: title.trim(), notes: notes.trim(), dueDate, priority, category: category.trim() || "Personal", completed: task?.completed ?? false, createdAt: task?.createdAt ?? new Date().toISOString() });
  };
  return <div className="modal-backdrop" role="presentation">
    <form className="composer" onSubmit={submit}>
      <div className="composer-head"><div><p className="eyebrow">A clear intention</p><h2>{task ? "Edit task" : "New task"}</h2></div><button type="button" onClick={onClose} aria-label="Close">×</button></div>
      <label>Task title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What would you like to do?" required /></label>
      <label>Notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add a little context…" rows={3} /></label>
      <div className="form-grid"><label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required /></label><label>Category<input value={category} onChange={(e) => setCategory(e.target.value)} /></label></div>
      <fieldset><legend>Priority</legend><div className="priority-options">{(["low", "medium", "high"] as Priority[]).map((value) => <button type="button" key={value} className={priority === value ? "selected" : ""} onClick={() => setPriority(value)}>{value}</button>)}</div></fieldset>
      <div className="composer-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary">{task ? "Save changes" : "Create task"}</button></div>
    </form>
  </div>;
}
