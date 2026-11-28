"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiDelete } from "@/lib/api";
import { Award, Search, Plus, ChevronLeft, ChevronRight, X } from "lucide-react";

interface Certification {
  id: number;
  employee_id: number;
  name: string;
  issuing_organization: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  credential_id: string | null;
  status: string;
}
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const PER_PAGE = 15;
const fmtDate = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const variant = (s: string) => s === "active" ? "success" : s === "expired" ? "danger" : s === "expiring_soon" ? "warning" : "muted";

export default function CertificationsPage() {
  const [items, setItems] = useState<Certification[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "", name: "", issuing_organization: "", expiry_date: "" });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Certification>>("/hr/certifications", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load certifications."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  async function create() {
    if (!form.name.trim() || !form.employee_id) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/certifications", {
        employee_id: Number(form.employee_id), name: form.name.trim(),
        issuing_organization: form.issuing_organization.trim() || null,
        expiry_date: form.expiry_date || null,
      });
      setShowCreate(false); setForm({ employee_id: "", name: "", issuing_organization: "", expiry_date: "" });
      await load();
    } catch { setError("Could not add the certification."); }
    finally { setSaving(false); }
  }

  async function remove(id: number) {
    if (!window.confirm("Delete this certification?")) return;
    try { await apiDelete(`/hr/certifications/${id}`); await load(); }
    catch { setError("Could not delete the certification."); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Certifications"
        description="Professional certifications recorded for employees."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Training", href: "/hr/training" }, { label: "Certifications" }]}
        icon={<Award className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Add Certification</button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total certifications</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : total}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Expiring soon (this page)</p><p className="num mt-2 text-2xl font-bold text-warning">{items.filter((c) => c.status === "expiring_soon").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Expired (this page)</p><p className="num mt-2 text-2xl font-bold text-danger">{items.filter((c) => c.status === "expired").length}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Add certification</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="field" type="number" placeholder="Employee ID *" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} />
            <input className="field" placeholder="Certification name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="field" placeholder="Issuing organization" value={form.issuing_organization} onChange={(e) => setForm({ ...form, issuing_organization: e.target.value })} />
            <input type="date" className="field" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.name.trim() || !form.employee_id} onClick={() => void create()}>{saving ? "Saving…" : "Add certification"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search certifications…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Certification</th><th className="hidden md:table-cell">Issuer</th><th className="hidden lg:table-cell">Issued</th><th className="hidden lg:table-cell">Expires</th><th>Status</th></tr></thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="cursor-pointer" onClick={() => setExpanded(expanded === c.id ? null : c.id)}>
                    <td><span className="font-medium">{c.name}</span><span className="block text-xs text-muted-foreground">Employee #{c.employee_id}</span></td>
                    <td className="hidden md:table-cell text-muted-foreground">{c.issuing_organization || "—"}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmtDate(c.issue_date)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmtDate(c.expiry_date)}</td>
                    <td><StatusBadge status={c.status} variant={variant(c.status)} /></td>
                  </tr>
                ))}
                {expanded !== null && items.find((c) => c.id === expanded) && (
                  <tr><td colSpan={5} className="bg-muted/40">
                    <div className="flex items-center justify-between gap-4 text-sm">
                      <span className="text-muted-foreground">Credential ID: {items.find((c) => c.id === expanded)?.credential_id || "—"}</span>
                      <button type="button" className="btn btn-danger" onClick={() => void remove(expanded)}>Delete</button>
                    </div>
                  </td></tr>
                )}
                {items.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No certifications found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} certifications</p>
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
