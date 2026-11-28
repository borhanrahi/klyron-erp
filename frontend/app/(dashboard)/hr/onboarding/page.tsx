"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost } from "@/lib/api";
import { ClipboardCheck, Plus, CheckCircle, Clock, AlertCircle, X } from "lucide-react";

interface Task { id: number; title: string; status: string; due_date: string | null; }
interface Checklist {
  id: number;
  employee_id: number;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  tasks: Task[];
}
interface Employee { id: number; full_name: string | null; department_name: string | null; }
interface Page<T> { items: T[]; }
interface Response<T> { data: T }
const fmt = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const variant = (s: string) => s === "completed" ? "success" : s === "in_progress" ? "info" : "warning";

export default function OnboardingPage() {
  const [items, setItems] = useState<Checklist[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "" });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [detailTasks, setDetailTasks] = useState<Task[]>([]);

  async function load() {
    setLoading(true); setError("");
    try {
      const [res, emp] = await Promise.all([
        apiGet<Page<Checklist>>("/hr/onboarding-checklists?per_page=100"),
        apiGet<Page<Employee>>("/hr/employees?per_page=100"),
      ]);
      setItems(res.items || []); setEmployees(emp.items || []);
    } catch { setError("Could not load onboarding checklists."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const name = (id: number) => employees.find((e) => e.id === id)?.full_name || `Employee #${id}`;

  async function create() {
    if (!form.employee_id) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/onboarding-checklists", { employee_id: Number(form.employee_id) });
      setShowCreate(false); setForm({ employee_id: "" }); await load();
    } catch { setError("Could not start onboarding."); }
    finally { setSaving(false); }
  }

  const pct = (c: Checklist) => c.tasks.length ? Math.round((c.tasks.filter((t) => t.status === "completed").length / c.tasks.length) * 100) : null;

  async function showDetail(id: number) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id); setDetailTasks([]);
    try { const res = await apiGet<Response<Checklist>>(`/hr/onboarding-checklists/${id}`); setDetailTasks(res.data.tasks || []); }
    catch { setDetailTasks([]); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Onboarding"
        description="New employee onboarding checklists recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Onboarding" }]}
        icon={<ClipboardCheck className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Onboarding</button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Completed</p><p className="num mt-2 text-2xl font-bold text-success">{items.filter((c) => c.status === "completed").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">In progress</p><p className="num mt-2 text-2xl font-bold text-info">{items.filter((c) => c.status === "in_progress").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Other statuses</p><p className="num mt-2 text-2xl font-bold text-warning">{items.filter((c) => c.status !== "completed" && c.status !== "in_progress").length}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Start onboarding</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <label className="block space-y-1 text-xs text-muted-foreground">Employee *<select className="field sm:w-80" value={form.employee_id} onChange={(e) => setForm({ employee_id: e.target.value })}><option value="">Select…</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
          <button type="button" className="btn btn-primary" disabled={saving || !form.employee_id} onClick={() => void create()}>{saving ? "Saving…" : "Start onboarding"}</button>
        </div>
      )}

      {loading ? <LoadingSkeleton variant="cards" /> : (
        <div className="space-y-4">
          {items.map((c) => (
            <div key={c.id} className="panel p-4">
              <button type="button" className="flex w-full flex-col gap-4 text-left lg:flex-row lg:items-center" onClick={() => void showDetail(c.id)}>
                <div className="flex items-center gap-3 lg:w-64"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{name(c.employee_id).slice(0, 2).toUpperCase()}</div><div><p className="text-sm font-semibold">{name(c.employee_id)}</p><p className="text-xs text-muted-foreground">{employees.find((e) => e.id === c.employee_id)?.department_name || "—"}</p></div></div>
                <div className="grid flex-1 grid-cols-2 gap-4 lg:grid-cols-3">
                  <div><p className="text-xs text-muted-foreground">Started</p><p className="text-sm font-medium">{fmt(c.started_at)}</p></div>
                  <div><p className="text-xs text-muted-foreground">Progress</p><div className="mt-2 flex items-center gap-2"><div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct(c) ?? 0}%` }} /></div><span className="num text-xs font-medium">{pct(c) === null ? "—" : `${pct(c)}%`}</span></div></div>
                  <div><p className="text-xs text-muted-foreground">Tasks</p><p className="num text-sm font-medium">{c.tasks.length ? `${c.tasks.filter((t) => t.status === "completed").length}/${c.tasks.length}` : "—"}</p></div>
                </div>
                <StatusBadge status={c.status} variant={variant(c.status)} />
              </button>
              {expanded === c.id && (
                <div className="mt-4 border-t border-border pt-4">
                  {detailTasks.length === 0 ? <p className="text-sm text-muted-foreground">No tasks recorded in this checklist.</p> : (
                    <div className="grid gap-2 sm:grid-cols-2">{detailTasks.map((t) => <div key={t.id} className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm"><span className="flex items-center gap-2">{t.status === "completed" ? <CheckCircle className="h-4 w-4 text-success" /> : <Clock className="h-4 w-4 text-muted-foreground" />}{t.title}</span><span className="text-xs text-muted-foreground">{fmt(t.due_date)}</span></div>)}</div>
                  )}
                </div>
              )}
            </div>
          ))}
          {items.length === 0 && <div className="panel p-12 text-center text-sm text-muted-foreground"><AlertCircle className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />No onboarding checklists found.</div>}
        </div>
      )}
    </div>
  );
}
