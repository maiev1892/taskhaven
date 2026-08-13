"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, Circle,
  Clock3, Download, Ellipsis, ListTodo, Moon, Plus, RefreshCw, Repeat2,
  Search, Settings, Sun, Tag, Trash2, Upload, X,
} from "lucide-react";
import { TaskService } from "@/src/application/task-service";
import { createTaskRepository } from "@/src/infrastructure/create-task-repository";
import { normalizeTask, type Priority, type Recurrence, type Task } from "@/src/domain/task";
import { UpdateManager } from "./update-manager";

type Filter = "today" | "upcoming" | "all" | "completed";
type Theme = "light" | "dark";
type ToastState = { message: string; action?: { label: string; run: () => void } } | null;

const todayKey = () => new Date().toISOString().slice(0, 10);
const tomorrowKey = () => { const date = new Date(); date.setDate(date.getDate() + 1); return date.toISOString().slice(0, 10); };
const starterTasks = (): Task[] => [
  normalizeTask({ id: crypto.randomUUID(), title: "Review weekly priorities", notes: "Choose the three outcomes that matter most.", dueDate: todayKey(), priority: "high", category: "Personal" }),
  normalizeTask({ id: crypto.randomUUID(), title: "30 minute evening walk", notes: "Leave the phone at home.", dueDate: todayKey(), priority: "medium", category: "Wellbeing" }),
  normalizeTask({ id: crypto.randomUUID(), title: "Organize portfolio notes", notes: "Collect ideas for the project case study.", dueDate: tomorrowKey(), priority: "low", category: "Creative" }),
];

const navItems = [
  { id: "today" as const, label: "Today", icon: Sun },
  { id: "upcoming" as const, label: "Upcoming", icon: CalendarDays },
  { id: "all" as const, label: "All tasks", icon: ListTodo },
  { id: "completed" as const, label: "Completed", icon: CheckCircle2 },
];

export function TaskDashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>("today");
  const [query, setQuery] = useState("");
  const [isComposerOpen, setComposerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState<ToastState>(null);
  const [theme, setTheme] = useState<Theme>("light");
  const [collapsed, setCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const serviceRef = useRef<TaskService | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    createTaskRepository().then(async (repository) => {
      const taskService = new TaskService(repository);
      serviceRef.current = taskService;
      const saved = await taskService.list();
      const initial = saved.length ? saved : starterTasks();
      if (!saved.length) await Promise.all(initial.map((task) => repository.save(task)));
      setTasks(initial); setReady(true);
    }).catch(() => { setError("TaskHaven could not open local storage."); setReady(true); });
    const preferencesTimer = window.setTimeout(() => {
      const savedTheme = localStorage.getItem("taskhaven-theme") as Theme | null;
      if (savedTheme) { setTheme(savedTheme); document.documentElement.dataset.theme = savedTheme; }
      setCollapsed(localStorage.getItem("taskhaven-sidebar") === "collapsed");
    }, 0);
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production" && window.location.protocol.startsWith("http")) {
        navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((registration) => registration.update()).catch(() => undefined);
      } else {
        navigator.serviceWorker.getRegistrations().then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
          .then(() => caches.keys()).then((keys) => Promise.all(keys.filter((key) => key.startsWith("taskhaven-")).map((key) => caches.delete(key)))).catch(() => undefined);
      }
    }
    return () => window.clearTimeout(preferencesTimer);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchRef.current?.focus(); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "n") { event.preventDefault(); setEditingTask(null); setComposerOpen(true); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showToast = (next: NonNullable<ToastState>) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(next);
    toastTimerRef.current = window.setTimeout(() => setToast(null), next.action ? 6000 : 2800);
  };

  const counts = useMemo(() => ({
    today: tasks.filter((task) => !task.completed && task.dueDate === todayKey()).length,
    upcoming: tasks.filter((task) => !task.completed && task.dueDate > todayKey()).length,
    all: tasks.filter((task) => !task.completed).length,
    completed: tasks.filter((task) => task.completed).length,
  }), [tasks]);

  const visibleTasks = useMemo(() => tasks.filter((task) => {
    if (filter === "today") return !task.completed && task.dueDate === todayKey();
    if (filter === "upcoming") return !task.completed && task.dueDate > todayKey();
    if (filter === "completed") return task.completed;
    return !task.completed;
  }).filter((task) => `${task.title} ${task.notes} ${task.category}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => Number(a.completed) - Number(b.completed) || a.dueDate.localeCompare(b.dueDate) || a.order - b.order), [tasks, filter, query]);

  const saveTask = async (task: Task) => {
    setTasks((current) => current.some((item) => item.id === task.id) ? current.map((item) => item.id === task.id ? task : item) : [...current, task]);
    await serviceRef.current?.save(task);
  };

  const removeTask = async (task: Task) => {
    setTasks((current) => current.filter((item) => item.id !== task.id));
    await serviceRef.current?.remove(task.id);
    showToast({ message: `“${task.title}” deleted`, action: { label: "Undo", run: () => { void saveTask(task); setToast(null); } } });
  };

  const toggleSubtask = (task: Task, subtaskId: string) => void saveTask({ ...task, updatedAt: new Date().toISOString(), subtasks: task.subtasks.map((item) => item.id === subtaskId ? { ...item, completed: !item.completed } : item) });
  const changeTheme = (next: Theme) => { setTheme(next); document.documentElement.dataset.theme = next; localStorage.setItem("taskhaven-theme", next); };
  const toggleSidebar = () => { setCollapsed((value) => { const next = !value; localStorage.setItem("taskhaven-sidebar", next ? "collapsed" : "expanded"); return next; }); };

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), tasks }, null, 2)], { type: "application/json" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `taskhaven-backup-${todayKey()}.json`; link.click(); URL.revokeObjectURL(link.href);
    showToast({ message: "Backup downloaded" });
  };

  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return;
    try { if (!serviceRef.current) throw new Error(); const restored = await serviceRef.current.restore(JSON.parse(await file.text())); setTasks(restored); showToast({ message: "Backup restored" }); }
    catch { showToast({ message: "This backup could not be read" }); }
    event.target.value = "";
  };

  const labels: Record<Filter, { title: string; eyebrow: string }> = {
    today: { title: "Today", eyebrow: "Make space for what matters" }, upcoming: { title: "Upcoming", eyebrow: "A gentle look ahead" },
    all: { title: "All tasks", eyebrow: "Everything in one place" }, completed: { title: "Completed", eyebrow: "Progress worth noticing" },
  };
  const todayTasks = tasks.filter((task) => task.dueDate === todayKey());
  const progress = todayTasks.length ? (todayTasks.filter((task) => task.completed).length / todayTasks.length) * 100 : 100;

  return (
    <main className={`app-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <a className="skip-link" href="#task-list">Skip to tasks</a>
      <aside className="sidebar" aria-label="TaskHaven navigation">
        <div className="brand"><Image className="brand-mark" src="/favicon.svg" width={38} height={38} alt="" /><span>TaskHaven</span></div>
        <button className="collapse-button" onClick={toggleSidebar} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight /> : <ChevronLeft />}</button>
        <nav aria-label="Task views"><p className="nav-label">Workspace</p>{navItems.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${filter === id ? "active" : ""}`} onClick={() => setFilter(id)} aria-current={filter === id ? "page" : undefined}>
            <Icon className="nav-icon" aria-hidden="true" /><span className="nav-text">{label}</span><span className="count">{counts[id]}</span>
          </button>
        ))}</nav>
        <div className="sidebar-footer">
          <div className="local-badge"><span className="status-dot" /> <span>Stored on this device</span></div><UpdateManager />
          <div className="data-actions"><button onClick={exportData}><Download /> Export</button><button onClick={() => importRef.current?.click()}><Upload /> Import</button><input ref={importRef} type="file" accept="application/json" onChange={importData} hidden /></div>
          <button className="settings-button" onClick={() => setSettingsOpen((value) => !value)} aria-expanded={settingsOpen}><Settings /> <span>Settings</span></button>
          {settingsOpen && <div className="settings-popover"><strong>Appearance</strong><div className="theme-options"><button className={theme === "light" ? "selected" : ""} onClick={() => changeTheme("light")}><Sun /> Light</button><button className={theme === "dark" ? "selected" : ""} onClick={() => changeTheme("dark")}><Moon /> Dark</button></div><small>TaskHaven v0.2.2</small></div>}
        </div>
      </aside>

      <section className="content">
        <header className="topbar"><label className="search-wrap"><Search aria-hidden="true" /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your tasks..." /><kbd>Ctrl K</kbd></label><button className="icon-button theme-toggle" onClick={() => changeTheme(theme === "light" ? "dark" : "light")} aria-label={`Use ${theme === "light" ? "dark" : "light"} theme`}>{theme === "light" ? <Moon /> : <Sun />}</button></header>
        <div className="workspace">
          <div className="heading-row"><div><p className="eyebrow">{labels[filter].eyebrow}</p><h1>{labels[filter].title}</h1><p className="date-line">{new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</p></div><button className="add-button" onClick={() => { setEditingTask(null); setComposerOpen(true); }}><Plus /> <span>Add task</span><kbd>Ctrl N</kbd></button></div>
          <div className="progress-card"><div><p>Daily progress</p><strong>{counts.today === 0 ? "All clear" : `${counts.today} task${counts.today === 1 ? "" : "s"} left`}</strong></div><div className="progress-track" aria-label={`${Math.round(progress)} percent complete`}><span style={{ width: `${progress}%` }} /></div><span className="progress-note">Small steps count.</span></div>
          <section className="task-section" id="task-list" aria-live="polite"><div className="section-title"><h2>{query ? "Search results" : labels[filter].title}</h2><span>{visibleTasks.length}</span></div>
            {!ready ? <TaskSkeleton /> : error ? <div className="empty-state error-state"><RefreshCw /><h3>Local storage unavailable</h3><p>{error}</p><button className="secondary" onClick={() => window.location.reload()}>Try again</button></div> : visibleTasks.length === 0 ? <div className="empty-state"><CheckCircle2 /><h3>{query ? "No matching tasks" : "Your space is clear"}</h3><p>{query ? "Try a different phrase or clear the search." : "Enjoy the breathing room, or add a small intention."}</p>{!query && <button className="secondary" onClick={() => { setEditingTask(null); setComposerOpen(true); }}><Plus /> Add a task</button>}</div> : visibleTasks.map((task) => <TaskCard key={task.id} task={task} onSave={saveTask} onEdit={() => { setEditingTask(task); setComposerOpen(true); }} onDelete={() => void removeTask(task)} onToggleSubtask={(id) => toggleSubtask(task, id)} />)}
          </section>
        </div>
      </section>
      {isComposerOpen && <TaskComposer task={editingTask} onClose={() => setComposerOpen(false)} onSave={async (task) => { await saveTask(task); setComposerOpen(false); showToast({ message: editingTask ? "Task updated" : "Task created" }); }} />}
      {toast && <div className="toast" role="status"><CheckCircle2 /><span>{toast.message}</span>{toast.action && <button onClick={toast.action.run}>{toast.action.label}</button>}<button className="toast-close" onClick={() => setToast(null)} aria-label="Dismiss notification"><X /></button></div>}
    </main>
  );
}

function TaskCard({ task, onSave, onEdit, onDelete, onToggleSubtask }: { task: Task; onSave: (task: Task) => Promise<void>; onEdit: () => void; onDelete: () => void; onToggleSubtask: (id: string) => void }) {
  const overdue = !task.completed && task.dueDate < todayKey();
  return <article className={`task-card priority-${task.priority} ${task.completed ? "done" : ""}`}>
    <button className="check" aria-label={task.completed ? `Mark ${task.title} incomplete` : `Complete ${task.title}`} onClick={() => void onSave({ ...task, completed: !task.completed, updatedAt: new Date().toISOString() })}>{task.completed ? <Check /> : <Circle />}</button>
    <div className="task-main"><button className="task-content" onClick={onEdit}><span className="task-title">{task.title}</span>{task.notes && <span className="task-notes">{task.notes}</span>}</button>
      <div className="task-meta"><span className={`priority ${task.priority}`}>{task.priority}</span><span><Tag />{task.category}</span><span className={overdue ? "overdue" : ""}><Clock3 />{overdue ? "Overdue" : task.dueDate === todayKey() ? "Today" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${task.dueDate}T00:00:00`))}</span>{task.recurrence !== "none" && <span><Repeat2 />{task.recurrence}</span>}</div>
      {task.subtasks.length > 0 && <div className="subtask-list">{task.subtasks.map((item) => <button key={item.id} onClick={() => onToggleSubtask(item.id)} className={item.completed ? "completed" : ""}>{item.completed ? <CheckCircle2 /> : <Circle />}<span>{item.title}</span></button>)}</div>}
    </div>
    <div className="task-actions"><button className="menu-button" aria-label={`Actions for ${task.title}`} onClick={onEdit}><Ellipsis /></button><button className="delete" onClick={onDelete} aria-label={`Delete ${task.title}`}><Trash2 /></button></div>
  </article>;
}

function TaskSkeleton() { return <div className="skeleton-list" aria-label="Loading tasks">{[1, 2, 3].map((item) => <div className="task-skeleton" key={item}><span /><div><i /><i /></div></div>)}</div>; }

function TaskComposer({ task, onClose, onSave }: { task: Task | null; onClose: () => void; onSave: (task: Task) => void }) {
  const [title, setTitle] = useState(task?.title ?? ""); const [notes, setNotes] = useState(task?.notes ?? ""); const [dueDate, setDueDate] = useState(task?.dueDate ?? todayKey());
  const [priority, setPriority] = useState<Priority>(task?.priority ?? "medium"); const [category, setCategory] = useState(task?.category ?? "Personal"); const [recurrence, setRecurrence] = useState<Recurrence>(task?.recurrence ?? "none");
  const [subtasksText, setSubtasksText] = useState(task?.subtasks.map((item) => item.title).join("\n") ?? ""); const titleRef = useRef<HTMLInputElement>(null);
  useEffect(() => { titleRef.current?.focus(); const close = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); }; window.addEventListener("keydown", close); return () => window.removeEventListener("keydown", close); }, [onClose]);
  const submit = (event: FormEvent) => { event.preventDefault(); if (!title.trim()) return; const now = new Date().toISOString(); const existing = new Map(task?.subtasks.map((item) => [item.title, item]) ?? []); const subtasks = subtasksText.split("\n").map((item) => item.trim()).filter(Boolean).map((item) => existing.get(item) ?? { id: crypto.randomUUID(), title: item, completed: false }); onSave({ id: task?.id ?? crypto.randomUUID(), title: title.trim(), notes: notes.trim(), dueDate, priority, category: category.trim() || "Personal", completed: task?.completed ?? false, createdAt: task?.createdAt ?? now, updatedAt: now, order: task?.order ?? Date.now(), recurrence, subtasks }); };
  return <div className="panel-backdrop"><button className="panel-dismiss" type="button" onClick={onClose} aria-label="Close task panel" /><aside className="task-panel" role="dialog" aria-modal="true" aria-labelledby="composer-title"><form className="composer" onSubmit={submit}>
    <div className="composer-head"><div><p className="eyebrow">A clear intention</p><h2 id="composer-title">{task ? "Edit task" : "New task"}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close task panel"><X /></button></div>
    <div className="composer-scroll"><label>Task title<input ref={titleRef} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What would you like to do?" required /></label><label>Notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a little context..." rows={4} /></label>
    <section className="form-section"><h3>Checklist</h3><p>One step per line</p><textarea aria-label="Checklist steps" value={subtasksText} onChange={(event) => setSubtasksText(event.target.value)} placeholder={"First step\nSecond step"} rows={4} /></section>
    <section className="form-section"><h3>Schedule</h3><div className="form-grid"><label>Due date<input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} required /></label><label>Repeat<select value={recurrence} onChange={(event) => setRecurrence(event.target.value as Recurrence)}><option value="none">Does not repeat</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label></div></section>
    <section className="form-section"><h3>Organization</h3><label>Category<input value={category} onChange={(event) => setCategory(event.target.value)} /></label><fieldset><legend>Priority</legend><div className="priority-options">{(["low", "medium", "high"] as Priority[]).map((value) => <button type="button" key={value} className={priority === value ? "selected" : ""} onClick={() => setPriority(value)}>{value}</button>)}</div></fieldset></section></div>
    <div className="composer-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button type="submit" className="primary">{task ? "Save changes" : "Create task"}</button></div>
  </form></aside></div>;
}
