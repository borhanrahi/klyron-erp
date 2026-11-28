"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { AlertTriangle, Search, Plus, ChevronLeft, ChevronRight, X, Save } from "lucide-react";

interface Incident {
  id: number;
  employee_id: number;
  type: string;
  title: string;
  description: string | null;
  incident_date: string | null;
  severity: string | null;
  status: string;
  actions: { id: number; action_type: string; description: string | null; status: string }[];
}
interface Page<T> { items: T[]; total: number; page: number; pages: number; }
interface Response<T> { data: T }

const PER_PAGE = 15;
const variant = (s: string) => s === "resolved" || s === "closed" ? "success" : s === "open" || s === "active" ? "warning" : s === "escalated" ? "danger" : "muted";
const fmtDate = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";

export default function DisciplinaryPage() {
  const [items, setItems] = useState<Incident[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "", type: "", title: "", severity: "" });
  const [editing, setEditing] = useState<Incident | null>(null);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [detailActions, setDetailActions] = useState<Incident["actions"]>([]);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Incident>>("/hr/disciplinary-incidents", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load disciplinary incidents."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  async function create() {
    if (!form.employee_id || !form.type.trim() || !form.title.trim()) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/disciplinary-incidents", {
        employee_id: Number(form.employee_id), type: form.type.trim(), title: form.title.trim(),
        severity: form.severity.trim() || null,
      });
      setShowCreate(false); setForm({ employee_id: "", type: "", title: "", severity: "" }); await load();
    } catch { setError("Could not report the incident."); }
    finally { setSaving(false); }
  }

  async function showDetail(id: number) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id); setDetailActions([]);
    try { const res = await apiGet<Response<Incident>>(`/hr/disciplinary-incidents/${id}`); setDetailActions(res.data.actions || []); }
    catch { setDetailActions([]); }
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true); setError("");
    try { await apiPut(`/hr/disciplinary-incidents/${editing.id}`, { status: editing.status }); setEditing(null); await load(); }
    catch { setError("Could not save the incident."); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Disciplinary Incidents"
        description="Incidents and actions recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Disciplinary" }]}
        icon={<AlertTriangle className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Report Incident</button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total incidents</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : total}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Open (this page)</p><p className="num mt-2 text-2xl font-bold text-warning">{items.filter((i) => i.status === "open" || i.status === "active").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Resolved (this page)</p><p className="num mt-2 text-2xl font-bold text-success">{items.filter((i) => i.status === "resolved" || i.status === "closed").length}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Report an incident</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-4">
            <input className="field" type="number" placeholder="Employee ID *" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} />
            <input className="field" placeholder="Type *" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
            <input className="field" placeholder="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input className="field" placeholder="Severity" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.employee_id || !form.type.trim() || !form.title.trim()} onClick={() => void create()}>{saving ? "Saving…" : "Report incident"}</button>
        </div>
      )}

      {editing && (
        <div className="panel flex flex-wrap items-end gap-3 p-6">
          <label className="space-y-1 text-xs text-muted-foreground">Status of incident #{editing.id}<select className="field" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="open">Open</option><option value="active">Active</option><option value="resolved">Resolved</option><option value="closed">Closed</option><option value="escalated">Escalated</option></select></label>
          <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveEdit()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search incidents…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Incident</th><th className="hidden lg:table-cell">Date</th><th className="hidden xl:table-cell">Severity</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {items.map((i) => (
                  <Fragment key={i.id}>
                    <tr className="cursor-pointer" onClick={() => void showDetail(i.id)}>
                      <td><span className="font-medium">{i.title}</span><span className="block text-xs text-muted-foreground">Employee #{i.employee_id} · {i.type}</span></td>
                      <td className="hidden lg:table-cell text-muted-foreground">{fmtDate(i.incident_date)}</td>
                      <td className="hidden xl:table-cell text-muted-foreground">{i.severity || "—"}</td>
                      <td><StatusBadge status={i.status} variant={variant(i.status)} /></td>
                      <td className="text-right"><button type="button" className="btn btn-secondary h-8" onClick={(e) => { e.stopPropagation(); setEditing(i); }}>Edit</button></td>
                    </tr>
                    {expanded === i.id && <tr><td colSpan={5} className="bg-muted/40 text-sm text-muted-foreground">{i.description || "No description recorded."}{detailActions.length > 0 ? ` · Actions: ${detailActions.map((a) => a.action_type).join(", ")}` : ""}</td></tr>}
                  </Fragment>
                ))}
                {items.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No incidents match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} incidents</p>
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
