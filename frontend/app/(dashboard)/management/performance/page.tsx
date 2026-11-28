"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { TrendingUp, Search, Plus, ChevronLeft, ChevronRight, X, Save } from "lucide-react";

interface Review {
  id: number;
  employee_id: number;
  reviewer_id: number | null;
  period: string | null;
  rating: number | null;
  status: string;
}
interface Employee { id: number; full_name: string | null; department_name: string | null; }
interface Page<T> { items: T[]; total: number; page: number; pages: number; }
const PER_PAGE = 15;
const variant = (s: string) => s === "completed" ? "success" : s === "in_progress" ? "info" : s === "scheduled" ? "warning" : "muted";

export default function TeamPerformance() {
  const [items, setItems] = useState<Review[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "", period: "" });
  const [editing, setEditing] = useState<Review | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Review>>("/hr/performance-reviews", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load performance reviews."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    let active = true;
    apiGet<Page<Employee>>("/hr/employees?per_page=100").then((res) => { if (active) setEmployees(res.items || []); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const name = (id: number) => employees.find((e) => e.id === id)?.full_name || `Employee #${id}`;
  const rated = items.filter((r) => r.rating !== null);
  const avg = rated.length ? (rated.reduce((s, r) => s + (r.rating || 0), 0) / rated.length).toFixed(1) : "—";

  async function create() {
    if (!form.employee_id) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/performance-reviews", { employee_id: Number(form.employee_id), period: form.period.trim() || null });
      setShowCreate(false); setForm({ employee_id: "", period: "" }); await load();
    } catch { setError("Could not start the review."); }
    finally { setSaving(false); }
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true); setError("");
    try { await apiPut(`/hr/performance-reviews/${editing.id}`, { rating: editing.rating, status: editing.status }); setEditing(null); await load(); }
    catch { setError("Could not save the review."); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Performance"
        description="Performance reviews recorded in the system."
        breadcrumbs={[{ label: "Management", href: "/management" }, { label: "Performance" }]}
        icon={<TrendingUp className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Start Review</button>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total reviews</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : total}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Completed (this page)</p><p className="num mt-2 text-2xl font-bold text-success">{items.filter((r) => r.status === "completed").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">In progress (this page)</p><p className="num mt-2 text-2xl font-bold text-info">{items.filter((r) => r.status === "in_progress").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Avg. rating (rated, this page)</p><p className="num mt-2 text-2xl font-bold">{avg}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Start a review</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-muted-foreground">Employee *<select className="field" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}><option value="">Select…</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
            <input className="field" placeholder="Review period" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.employee_id} onClick={() => void create()}>{saving ? "Saving…" : "Start review"}</button>
        </div>
      )}

      {editing && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Edit review #{editing.id}</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setEditing(null)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-muted-foreground">Rating<input className="field" type="number" min={1} max={5} step={0.1} value={editing.rating ?? ""} onChange={(e) => setEditing({ ...editing, rating: e.target.value === "" ? null : Number(e.target.value) })} /></label>
            <label className="space-y-1 text-xs text-muted-foreground">Status<select className="field" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="in_progress">In progress</option><option value="completed">Completed</option></select></label>
          </div>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveEdit()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search reviews…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto"><table className="data-table">
            <thead><tr><th>Employee</th><th className="hidden lg:table-cell">Period</th><th className="hidden xl:table-cell">Reviewer</th><th className="hidden xl:table-cell">Rating</th><th>Status</th><th className="text-right">Action</th></tr></thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id}>
                  <td><span className="font-medium">{name(r.employee_id)}</span><span className="block text-xs text-muted-foreground">{employees.find((e) => e.id === r.employee_id)?.department_name || "—"}</span></td>
                  <td className="hidden lg:table-cell text-muted-foreground">{r.period || "—"}</td>
                  <td className="hidden xl:table-cell text-muted-foreground">{r.reviewer_id ? name(r.reviewer_id) : "—"}</td>
                  <td className="hidden xl:table-cell num">{r.rating === null ? "—" : `${r.rating}/5`}</td>
                  <td><StatusBadge status={r.status} variant={variant(r.status)} /></td>
                  <td className="text-right"><button type="button" className="btn btn-secondary h-8" onClick={() => setEditing(r)}>Edit</button></td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">No reviews found.</td></tr>}
            </tbody>
          </table></div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} reviews</p>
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
