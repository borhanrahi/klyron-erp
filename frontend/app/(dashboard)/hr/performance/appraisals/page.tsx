"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { Award, Search, Plus, ChevronLeft, ChevronRight, X, Save } from "lucide-react";

interface Appraisal {
  id: number;
  employee_id: number;
  review_id: number | null;
  type: string | null;
  current_salary: number | null;
  proposed_salary: number | null;
  increment_percentage: number | null;
  status: string;
  effective_date: string | null;
}
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const PER_PAGE = 15;
const variant = (s: string) => s === "approved" ? "success" : s === "in_review" || s === "pending_approval" ? "info" : s === "rejected" ? "danger" : "muted";
const money = (v: number | null) => v === null ? "—" : v.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function AppraisalsPage() {
  const [items, setItems] = useState<Appraisal[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "", current_salary: "", proposed_salary: "" });
  const [editing, setEditing] = useState<Appraisal | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Appraisal>>("/hr/appraisals", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load appraisals."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  async function create() {
    if (!form.employee_id) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/appraisals", {
        employee_id: Number(form.employee_id),
        current_salary: form.current_salary ? Number(form.current_salary) : 0,
        proposed_salary: form.proposed_salary ? Number(form.proposed_salary) : 0,
      });
      setShowCreate(false); setForm({ employee_id: "", current_salary: "", proposed_salary: "" }); await load();
    } catch { setError("Could not create the appraisal."); }
    finally { setSaving(false); }
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true); setError("");
    try {
      await apiPut(`/hr/appraisals/${editing.id}`, { proposed_salary: editing.proposed_salary, status: editing.status });
      setEditing(null); await load();
    } catch { setError("Could not save the appraisal."); }
    finally { setSaving(false); }
  }

  const increments = items.filter((a) => a.increment_percentage !== null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appraisals"
        description="Salary appraisals recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Performance", href: "/hr/performance" }, { label: "Appraisals" }]}
        icon={<Award className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Appraisal</button>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total appraisals</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : total}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Approved (this page)</p><p className="num mt-2 text-2xl font-bold text-success">{items.filter((a) => a.status === "approved").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Avg. increase (this page)</p><p className="num mt-2 text-2xl font-bold">{increments.length ? `${(increments.reduce((s, a) => s + (a.increment_percentage || 0), 0) / increments.length).toFixed(1)}%` : "—"}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Proposed total (this page)</p><p className="num mt-2 text-2xl font-bold">{money(items.reduce((s, a) => s + (a.proposed_salary || 0), 0))}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">New appraisal</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <input className="field" type="number" placeholder="Employee ID *" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} />
            <input className="field" type="number" placeholder="Current salary" value={form.current_salary} onChange={(e) => setForm({ ...form, current_salary: e.target.value })} />
            <input className="field" type="number" placeholder="Proposed salary" value={form.proposed_salary} onChange={(e) => setForm({ ...form, proposed_salary: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.employee_id} onClick={() => void create()}>{saving ? "Saving…" : "Create appraisal"}</button>
        </div>
      )}

      {editing && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Edit appraisal #{editing.id}</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setEditing(null)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-muted-foreground">Proposed salary<input className="field" type="number" value={editing.proposed_salary ?? ""} onChange={(e) => setEditing({ ...editing, proposed_salary: e.target.value === "" ? null : Number(e.target.value) })} /></label>
            <label className="space-y-1 text-xs text-muted-foreground">Status<select className="field" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="draft">Draft</option><option value="in_review">In review</option><option value="pending_approval">Pending approval</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
          </div>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveEdit()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search appraisals…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Employee</th><th className="hidden lg:table-cell">Current</th><th className="hidden lg:table-cell">Proposed</th><th className="hidden xl:table-cell">Increase</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {items.map((a) => (
                  <tr key={a.id}>
                    <td><span className="font-medium">Employee #{a.employee_id}</span><span className="block text-xs text-muted-foreground">{a.type || "Appraisal"}</span></td>
                    <td className="hidden lg:table-cell num text-muted-foreground">{money(a.current_salary)}</td>
                    <td className="hidden lg:table-cell num font-medium text-success">{money(a.proposed_salary)}</td>
                    <td className="hidden xl:table-cell num">{a.increment_percentage === null ? "—" : `${a.increment_percentage}%`}</td>
                    <td><StatusBadge status={a.status} variant={variant(a.status)} /></td>
                    <td className="text-right"><button type="button" className="btn btn-secondary h-8" onClick={() => setEditing(a)}>Edit</button></td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">No appraisals match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} appraisals</p>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
            <span className="num text-xs text-muted-foreground">{page} / {pages}</span>
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
