"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { TaskService } from "@/src/application/task-service";
import { createTaskRepository } from "@/src/infrastructure/create-task-repository";
import { normalizeTask, type Priority, type Recurrence, type Task } from "@/src/domain/task";
import { UpdateManager } from "./update-manager";

type Filter = "today" | "upcoming" | "all" | "completed";

const todayKey = () => new Date().toISOString().slice(0, 10);
const tomorrowKey = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
};

const starterTasks = (): Task[] => [
  normalizeTask({ id: crypto.randomUUID(), title: "Review weekly priorities", notes: "Choose the three outcomes that matter most.", dueDate: todayKey(), priority: "high", category: "Personal" }),
  normalizeTask({ id: crypto.randomUUID(), title: "30 minute evening walk", notes: "Leave the phone at home.", dueDate: todayKey(), priority: "medium", category: "Wellbeing" }),
  normalizeTask({ id: crypto.randomUUID(), title: "Organize portfolio notes", notes: "Collect ideas for the project case study.", dueDate: tomorrowKey(), priority: "low", category: "Creative" }),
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
  const serviceRef = useRef<TaskService | null>(null);

  useEffect(() => {
    createTaskRepository().then(async (repository) => {
      const taskService = new TaskService(repository);
      serviceRef.current = taskService;
      const saved = await taskService.list();
      const initial = saved.length ? saved : starterTasks();
      if (!saved.length) await Promise.all(initial.map((task) => repository.save(task)));
      setTasks(initial);
      setReady(true);
    });
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production" && window.location.protocol.startsWith("http")) {
        navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
          .then((registration) => registration.update())
          .catch(() => undefined);
      } else {
        // A PWA worker must never cache Vite's changing development assets.
        navigator.serviceWorker.getRegistrations()
          .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
          .then(() => caches.keys())
          .then((keys) => Promise.all(keys.filter((key) => key.startsWith("taskhaven-")).map((key) => caches.delete(key))))
          .catch(() => undefined);
      }
    }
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
    await serviceRef.current?.save(task);
  };

  const removeTask = async (id: string) => {
    setTasks((current) => current.filter((task) => task.id !== id));
    await serviceRef.current?.remove(id);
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
      if (!serviceRef.current) throw new Error("Storage is not ready");
      const restored = await serviceRef.current.restore(data);
      setTasks(restored);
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
          <UpdateManager />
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
                  <span className="task-meta"><span className={`priority ${task.priority}`}>{task.priority}</span><span>{task.category}</span><span>Due {task.dueDate === todayKey() ? "today" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${task.dueDate}T00:00:00`))}</span>{task.recurrence !== "none" && <span>{task.recurrence}</span>}{task.subtasks.length > 0 && <span>{task.subtasks.filter((item) => item.completed).length}/{task.subtasks.length} steps</span>}</span>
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
  const [recurrence, setRecurrence] = useState<Recurrence>(task?.recurrence ?? "none");
  const [subtasksText, setSubtasksText] = useState(task?.subtasks.map((item) => item.title).join("\n") ?? "");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const existingByTitle = new Map(task?.subtasks.map((item) => [item.title, item]) ?? []);
    const subtasks = subtasksText.split("\n").map((item) => item.trim()).filter(Boolean).map((item) => existingByTitle.get(item) ?? { id: crypto.randomUUID(), title: item, completed: false });
    onSave({ id: task?.id ?? crypto.randomUUID(), title: title.trim(), notes: notes.trim(), dueDate, priority, category: category.trim() || "Personal", completed: task?.completed ?? false, createdAt: task?.createdAt ?? now, updatedAt: now, order: task?.order ?? Date.now(), recurrence, subtasks });
  };
  return <div className="modal-backdrop" role="presentation">
    <form className="composer" onSubmit={submit}>
      <div className="composer-head"><div><p className="eyebrow">A clear intention</p><h2>{task ? "Edit task" : "New task"}</h2></div><button type="button" onClick={onClose} aria-label="Close">×</button></div>
      <label>Task title<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What would you like to do?" required /></label>
      <label>Notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add a little context…" rows={3} /></label>
      <label>Checklist <span className="field-hint">one step per line</span><textarea value={subtasksText} onChange={(e) => setSubtasksText(e.target.value)} placeholder={"First step\nSecond step"} rows={2} /></label>
      <div className="form-grid"><label>Due date<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required /></label><label>Category<input value={category} onChange={(e) => setCategory(e.target.value)} /></label></div>
      <label>Repeat<select value={recurrence} onChange={(e) => setRecurrence(e.target.value as Recurrence)}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label>
      <fieldset><legend>Priority</legend><div className="priority-options">{(["low", "medium", "high"] as Priority[]).map((value) => <button type="button" key={value} className={priority === value ? "selected" : ""} onClick={() => setPriority(value)}>{value}</button>)}</div></fieldset>
      <div className="composer-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary">{task ? "Save changes" : "Create task"}</button></div>
    </form>
  </div>;
}
