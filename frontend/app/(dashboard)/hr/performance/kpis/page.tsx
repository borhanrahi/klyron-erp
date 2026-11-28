"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { Target, Search, Plus, ChevronLeft, ChevronRight, X, Save, TrendingUp, TrendingDown } from "lucide-react";

interface Kpi {
  id: number;
  name: string;
  description: string | null;
  type: string;
  employee_id: number | null;
  department_id: number | null;
  target_value: number | null;
  actual_value: number;
  unit: string | null;
  weight: number;
  period: string | null;
  status: string;
}
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const PER_PAGE = 15;
const variant = (s: string) => s === "active" || s === "on_track" ? "success" : s === "at_risk" ? "warning" : s === "behind" ? "danger" : "muted";

export default function KPIsPage() {
  const [items, setItems] = useState<Kpi[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", target_value: "", actual_value: "", unit: "" });
  const [editing, setEditing] = useState<Kpi | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Kpi>>("/hr/kpis", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load KPIs."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  async function create() {
    if (!form.name.trim()) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/kpis", {
        name: form.name.trim(),
        target_value: form.target_value ? Number(form.target_value) : null,
        actual_value: form.actual_value ? Number(form.actual_value) : 0,
        unit: form.unit.trim() || null,
      });
      setShowCreate(false); setForm({ name: "", target_value: "", actual_value: "", unit: "" }); await load();
    } catch { setError("Could not create the KPI."); }
    finally { setSaving(false); }
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true); setError("");
    try {
      await apiPut(`/hr/kpis/${editing.id}`, { actual_value: editing.actual_value, status: editing.status });
      setEditing(null); await load();
    } catch { setError("Could not save the KPI."); }
    finally { setSaving(false); }
  }

  const progress = (k: Kpi) => k.target_value ? Math.round((k.actual_value / k.target_value) * 100) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="KPI Management"
        description="Key performance indicators recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Performance", href: "/hr/performance" }, { label: "KPIs" }]}
        icon={<Target className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Add KPI</button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="panel flex items-center gap-3 p-5"><span className="rounded-xl bg-success/10 p-3 text-success"><TrendingUp className="h-5 w-5" /></span><div><p className="text-xs text-muted-foreground">On track (this page)</p><p className="num text-2xl font-bold">{items.filter((k) => k.status === "active" || k.status === "on_track").length}</p></div></div>
        <div className="panel flex items-center gap-3 p-5"><span className="rounded-xl bg-warning/10 p-3 text-warning"><TrendingDown className="h-5 w-5" /></span><div><p className="text-xs text-muted-foreground">At risk (this page)</p><p className="num text-2xl font-bold">{items.filter((k) => k.status === "at_risk").length}</p></div></div>
        <div className="panel flex items-center gap-3 p-5"><span className="rounded-xl bg-danger/10 p-3 text-danger"><TrendingDown className="h-5 w-5" /></span><div><p className="text-xs text-muted-foreground">Behind (this page)</p><p className="num text-2xl font-bold">{items.filter((k) => k.status === "behind").length}</p></div></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Add KPI</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-4">
            <input className="field sm:col-span-4" placeholder="KPI name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="field" type="number" placeholder="Target value" value={form.target_value} onChange={(e) => setForm({ ...form, target_value: e.target.value })} />
            <input className="field" type="number" placeholder="Actual value" value={form.actual_value} onChange={(e) => setForm({ ...form, actual_value: e.target.value })} />
            <input className="field" placeholder="Unit" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.name.trim()} onClick={() => void create()}>{saving ? "Saving…" : "Create KPI"}</button>
        </div>
      )}

      {editing && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Edit KPI: {editing.name}</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setEditing(null)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-muted-foreground">Actual value<input className="field" type="number" step="any" value={editing.actual_value} onChange={(e) => setEditing({ ...editing, actual_value: Number(e.target.value) })} /></label>
            <label className="space-y-1 text-xs text-muted-foreground">Status<select className="field" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="active">Active</option><option value="on_track">On track</option><option value="at_risk">At risk</option><option value="behind">Behind</option><option value="inactive">Inactive</option></select></label>
          </div>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveEdit()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search KPIs…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>KPI</th><th className="hidden lg:table-cell">Target</th><th className="hidden lg:table-cell">Actual</th><th className="hidden xl:table-cell">Progress</th><th className="hidden xl:table-cell">Period</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {items.map((k) => {
                  const pct = progress(k);
                  return (
                    <tr key={k.id}>
                      <td><span className="font-medium">{k.name}</span><span className="block text-xs text-muted-foreground">{k.type}{k.employee_id ? ` · Employee #${k.employee_id}` : ""}</span></td>
                      <td className="hidden lg:table-cell num">{k.target_value === null ? "—" : `${k.target_value}${k.unit ? ` ${k.unit}` : ""}`}</td>
                      <td className="hidden lg:table-cell num font-medium">{k.actual_value}{k.unit ? ` ${k.unit}` : ""}</td>
                      <td className="hidden xl:table-cell">
                        <div className="w-24"><div className="num mb-1 text-xs">{pct === null ? "—" : `${pct}%`}</div><div className="h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${pct !== null && pct >= 100 ? "bg-success" : pct !== null && pct >= 80 ? "bg-warning" : "bg-danger"}`} style={{ width: `${Math.min(100, pct || 0)}%` }} /></div></div>
                      </td>
                      <td className="hidden xl:table-cell text-muted-foreground">{k.period || "—"}</td>
                      <td><StatusBadge status={k.status} variant={variant(k.status)} /></td>
                      <td className="text-right"><button type="button" className="btn btn-secondary h-8" onClick={() => setEditing(k)}>Edit</button></td>
                    </tr>
                  );
                })}
                {items.length === 0 && <tr><td colSpan={7} className="py-12 text-center text-sm text-muted-foreground">No KPIs match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} KPIs</p>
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
