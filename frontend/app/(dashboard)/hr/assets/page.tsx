"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost } from "@/lib/api";
import { Laptop, Search, Plus, ChevronLeft, ChevronRight, X } from "lucide-react";

interface Asset {
  id: number;
  employee_id: number;
  asset_type: string | null;
  name: string | null;
  serial: string | null;
  condition_at_assignment: string | null;
  assigned_at: string | null;
  returned_at: string | null;
  status: string;
}
interface Employee { id: number; full_name: string | null; }
interface Page<T> { items: T[]; total: number; page: number; pages: number; }
const PER_PAGE = 15;
const fmt = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const variant = (s: string) => s === "assigned" ? "success" : s === "returned" ? "muted" : "info";

export default function AssetsPage() {
  const [items, setItems] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "", name: "", asset_type: "", serial: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Asset>>("/hr/employee-assets", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load employee assets."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    let active = true;
    apiGet<Page<Employee>>("/hr/employees?per_page=100").then((res) => { if (active) setEmployees(res.items || []); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const name = (id: number) => employees.find((e) => e.id === id)?.full_name || `Employee #${id}`;

  async function create() {
    if (!form.employee_id || !form.name.trim()) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/employee-assets", {
        employee_id: Number(form.employee_id), name: form.name.trim(),
        asset_type: form.asset_type.trim() || null, serial: form.serial.trim() || null,
      });
      setShowCreate(false); setForm({ employee_id: "", name: "", asset_type: "", serial: "" }); await load();
    } catch { setError("Could not add the asset."); }
    finally { setSaving(false); }
  }

  const shown = status ? items.filter((a) => a.status === status) : items;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asset Assignment"
        description="Assets assigned to employees and their recorded state."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Assets" }]}
        icon={<Laptop className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Add Asset</button>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total assets</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : total}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Assigned (this page)</p><p className="num mt-2 text-2xl font-bold text-success">{items.filter((a) => a.status === "assigned").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Returned (this page)</p><p className="num mt-2 text-2xl font-bold">{items.filter((a) => a.status === "returned").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Other (this page)</p><p className="num mt-2 text-2xl font-bold text-info">{items.filter((a) => a.status !== "assigned" && a.status !== "returned").length}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Add asset</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="space-y-1 text-xs text-muted-foreground">Employee *<select className="field" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}><option value="">Select…</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
            <input className="field" placeholder="Asset name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="field" placeholder="Type" value={form.asset_type} onChange={(e) => setForm({ ...form, asset_type: e.target.value })} />
            <input className="field" placeholder="Serial" value={form.serial} onChange={(e) => setForm({ ...form, serial: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.employee_id || !form.name.trim()} onClick={() => void create()}>{saving ? "Saving…" : "Add asset"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search assets…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
          <select className="field sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="assigned">Assigned</option><option value="returned">Returned</option><option value="available">Available</option></select>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Asset</th><th className="hidden lg:table-cell">Assigned to</th><th className="hidden lg:table-cell">Assigned at</th><th className="hidden xl:table-cell">Condition</th><th>Status</th></tr></thead>
              <tbody>
                {shown.map((a) => (
                  <tr key={a.id}>
                    <td><span className="font-medium">{a.name || `Asset #${a.id}`}</span><span className="block text-xs text-muted-foreground">{[a.asset_type, a.serial].filter(Boolean).join(" · ") || "—"}</span></td>
                    <td className="hidden lg:table-cell text-muted-foreground">{name(a.employee_id)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmt(a.assigned_at)}</td>
                    <td className="hidden xl:table-cell text-muted-foreground">{a.condition_at_assignment || "—"}</td>
                    <td><StatusBadge status={a.status} variant={variant(a.status)} /></td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No assets found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {shown.length} of {total} assets</p>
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
