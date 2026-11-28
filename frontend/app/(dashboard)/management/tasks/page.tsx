"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { ClipboardList, Search, Plus, ChevronLeft, ChevronRight, Clock, X } from "lucide-react";

interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  assignee_id: number | null;
  priority: string;
  status: string;
  due_date: string | null;
  created_at: string;
}
interface Employee { id: number; full_name: string | null; }
interface Project { id: number; name: string; }
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const PER_PAGE = 50;
const priorityVariant = (p: string) => p === "high" || p === "critical" ? "danger" : p === "medium" ? "warning" : "info";
const statusVariant = (s: string) => s === "done" ? "success" : s === "in_progress" ? "info" : s === "review" ? "warning" : "muted";
const fmt = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";

export default function TeamTasks() {
  const [items, setItems] = useState<Task[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "kanban">("list");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ project_id: "", title: "", description: "", assignee_id: "", priority: "medium", due_date: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Task>>("/projects/tasks/list", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load tasks."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<Page<Employee>>("/hr/employees?per_page=100"),
      apiGet<Page<Project>>("/projects/?per_page=100"),
    ]).then(([e, p]) => { if (active) { setEmployees(e.items || []); setProjects(p.items || []); } }).catch(() => {});
    return () => { active = false; };
  }, []);

  const name = (id: number | null) => id ? employees.find((e) => e.id === id)?.full_name || `Employee #${id}` : "Unassigned";
  const project = (id: number) => projects.find((p) => p.id === id)?.name || `Project #${id}`;

  async function create() {
    if (!form.project_id || !form.title.trim()) return;
    setSaving(true); setError("");
    try {
      await apiPost("/projects/tasks", {
        project_id: Number(form.project_id), title: form.title.trim(), description: form.description.trim() || null,
        assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
        priority: form.priority, due_date: form.due_date || null,
      });
      setShowCreate(false); setForm({ project_id: "", title: "", description: "", assignee_id: "", priority: "medium", due_date: "" }); await load();
    } catch { setError("Could not create the task."); }
    finally { setSaving(false); }
  }

  async function changeStatus(task: Task, status: string) {
    try { await apiPut(`/projects/tasks/${task.id}`, { status }); await load(); }
    catch { setError("Could not update the task status."); }
  }

  const columns = [
    { key: "todo", label: "To Do" },
    { key: "in_progress", label: "In Progress" },
    { key: "review", label: "Review" },
    { key: "done", label: "Done" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Tasks"
        description="Tasks recorded in projects."
        breadcrumbs={[{ label: "Management", href: "/management" }, { label: "Tasks" }]}
        icon={<ClipboardList className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Task</button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[200px] flex-1 max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search tasks…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        <div className="flex gap-1 rounded-lg border border-border bg-muted p-0.5">{(["list", "kanban"] as const).map((m) => <button key={m} type="button" onClick={() => setView(m)} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-all ${view === m ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{m}</button>)}</div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Create task</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs text-muted-foreground">Project *<select className="field" value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}><option value="">Select…</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
            <input className="field sm:col-span-2" placeholder="Task title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input className="field sm:col-span-3" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <label className="space-y-1 text-xs text-muted-foreground">Assignee<select className="field" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}><option value="">Unassigned</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
            <label className="space-y-1 text-xs text-muted-foreground">Priority<select className="field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label>
            <label className="space-y-1 text-xs text-muted-foreground">Due date<input type="date" className="field" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></label>
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.project_id || !form.title.trim()} onClick={() => void create()}>{saving ? "Saving…" : "Create task"}</button>
        </div>
      )}

      {loading ? <LoadingSkeleton variant="table" rows={6} /> : view === "list" ? (
        <div className="panel overflow-hidden">
          <div className="overflow-x-auto"><table className="data-table">
            <thead><tr><th>Task</th><th className="hidden lg:table-cell">Project</th><th className="hidden md:table-cell">Assignee</th><th className="hidden lg:table-cell">Due</th><th>Priority</th><th>Status</th></tr></thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td><span className="font-medium">{t.title}</span><span className="block text-xs text-muted-foreground">{t.description || "—"}</span></td>
                  <td className="hidden lg:table-cell text-muted-foreground">{project(t.project_id)}</td>
                  <td className="hidden md:table-cell text-muted-foreground">{name(t.assignee_id)}</td>
                  <td className="hidden lg:table-cell text-muted-foreground">{fmt(t.due_date)}</td>
                  <td><StatusBadge status={t.priority} variant={priorityVariant(t.priority)} /></td>
                  <td><select className="field h-8 py-1 text-xs" value={t.status} onChange={(e) => void changeStatus(t, e.target.value)}>{columns.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">No tasks found.</td></tr>}
            </tbody>
          </table></div>
          <div className="flex items-center justify-between gap-3 border-t border-border p-4">
            <p className="text-xs text-muted-foreground">Showing {items.length} of {total} tasks</p>
            <div className="flex items-center gap-2">
              <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
              <span className="num text-xs text-muted-foreground">{page} / {pages}</span>
              <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-4">
          {columns.map((col) => {
            const tasks = items.filter((t) => t.status === col.key);
            return (
              <div key={col.key} className="rounded-xl border border-border bg-muted/30 p-3">
                <div className="mb-3 flex items-center justify-between px-1"><h3 className="text-sm font-semibold text-muted-foreground">{col.label}</h3><span className="num rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">{tasks.length}</span></div>
                <div className="space-y-2">
                  {tasks.map((t) => (
                    <div key={t.id} className="rounded-lg border border-border bg-card p-3">
                      <p className="text-sm font-medium">{t.title}</p><p className="mt-1 text-xs text-muted-foreground">{t.description || project(t.project_id)}</p>
                      <div className="mt-3 flex items-center justify-between gap-2"><span className="truncate text-xs text-muted-foreground">{name(t.assignee_id)}</span><StatusBadge status={t.priority} variant={priorityVariant(t.priority)} /></div>
                      <div className="mt-2 flex items-center justify-between gap-2"><span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{fmt(t.due_date)}</span><select className="field h-7 py-0 text-[11px]" value={t.status} onChange={(e) => void changeStatus(t, e.target.value)} aria-label={`Status for ${t.title}`}>{columns.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></div>
                    </div>
                  ))}
                  {tasks.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No tasks</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
