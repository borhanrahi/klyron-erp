"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost } from "@/lib/api";
import { LogOut, Plus, X, AlertTriangle, Calendar } from "lucide-react";

interface Resignation {
  id: number;
  employee_id: number;
  reason: string | null;
  last_working_date: string | null;
  status: string;
  notice_period_days: number;
}
interface Clearance { id: number; resignation_id: number; item: string | null; department: string | null; status: string; }
interface Employee { id: number; full_name: string | null; department_name: string | null; }
interface Page<T> { items: T[]; }
const fmt = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const variant = (s: string) => s === "completed" || s === "approved" ? "success" : s === "pending" ? "muted" : "info";

export default function OffboardingPage() {
  const [items, setItems] = useState<Resignation[]>([]);
  const [clearances, setClearances] = useState<Clearance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "", reason: "", last_working_date: "" });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  async function load() {
    setLoading(true); setError("");
    try {
      const [res, clr, emp] = await Promise.all([
        apiGet<Page<Resignation>>("/hr/resignations?per_page=100"),
        apiGet<Page<Clearance>>("/hr/clearance-checklists?per_page=100"),
        apiGet<Page<Employee>>("/hr/employees?per_page=100"),
      ]);
      setItems(res.items || []); setClearances(clr.items || []); setEmployees(emp.items || []);
    } catch { setError("Could not load offboarding records."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const name = (id: number) => employees.find((e) => e.id === id)?.full_name || `Employee #${id}`;

  async function create() {
    if (!form.employee_id) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/resignations", {
        employee_id: Number(form.employee_id),
        reason: form.reason.trim() || null,
        last_working_date: form.last_working_date || null,
      });
      setShowCreate(false); setForm({ employee_id: "", reason: "", last_working_date: "" }); await load();
    } catch { setError("Could not initiate offboarding."); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Offboarding"
        description="Resignations and clearance checklists recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Offboarding" }]}
        icon={<LogOut className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Initiate Offboarding</button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total records</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : items.length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Pending</p><p className="num mt-2 text-2xl font-bold text-warning">{items.filter((r) => r.status === "pending").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Completed</p><p className="num mt-2 text-2xl font-bold text-success">{items.filter((r) => r.status === "completed" || r.status === "approved").length}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Initiate offboarding</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs text-muted-foreground">Employee *<select className="field" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}><option value="">Select…</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
            <input className="field" placeholder="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            <label className="space-y-1 text-xs text-muted-foreground">Last working date<input className="field" type="date" value={form.last_working_date} onChange={(e) => setForm({ ...form, last_working_date: e.target.value })} /></label>
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.employee_id} onClick={() => void create()}>{saving ? "Saving…" : "Initiate offboarding"}</button>
        </div>
      )}

      {loading ? <LoadingSkeleton variant="cards" /> : (
        <div className="space-y-4">
          {items.map((r) => {
            const tasks = clearances.filter((c) => c.resignation_id === r.id);
            const done = tasks.filter((c) => c.status === "cleared" || c.status === "completed").length;
            return (
              <div key={r.id} className="panel p-4">
                <button type="button" className="flex w-full flex-col gap-4 text-left lg:flex-row lg:items-center" onClick={() => setExpanded(expanded === r.id ? null : r.id)}>
                  <div className="flex items-center gap-3 lg:w-64"><div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{name(r.employee_id).slice(0, 2).toUpperCase()}</div><div><p className="text-sm font-semibold">{name(r.employee_id)}</p><p className="text-xs text-muted-foreground">{employees.find((e) => e.id === r.employee_id)?.department_name || "—"}</p></div></div>
                  <div className="grid flex-1 grid-cols-2 gap-4 lg:grid-cols-4">
                    <div><p className="text-xs text-muted-foreground">Last day</p><p className="text-sm font-medium">{fmt(r.last_working_date)}</p></div>
                    <div><p className="text-xs text-muted-foreground">Notice</p><p className="text-sm font-medium">{r.notice_period_days} days</p></div>
                    <div><p className="text-xs text-muted-foreground">Reason</p><p className="text-sm font-medium">{r.reason || "—"}</p></div>
                    <div><p className="text-xs text-muted-foreground">Clearance</p><p className="num text-sm font-medium">{done}/{tasks.length}</p></div>
                  </div>
                  <div className="flex items-center gap-3"><StatusBadge status={r.status} variant={variant(r.status)} /><AlertTriangle className="h-4 w-4 text-muted-foreground" /></div>
                </button>
                {expanded === r.id && (
                  <div className="mt-4 border-t border-border pt-4">
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Clearance items</h4>
                    {tasks.length === 0 ? <p className="text-sm text-muted-foreground">No clearance items recorded.</p> : (
                      <div className="space-y-2">{tasks.map((c) => <div key={c.id} className="flex items-center justify-between rounded-lg bg-muted p-3 text-sm"><span>{c.item || c.department || `Item #${c.id}`}</span><StatusBadge status={c.status} variant={c.status === "cleared" ? "success" : "muted"} /></div>)}</div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {items.length === 0 && <div className="panel p-12 text-center text-sm text-muted-foreground"><Calendar className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />No offboarding records found.</div>}
        </div>
      )}
    </div>
  );
}
