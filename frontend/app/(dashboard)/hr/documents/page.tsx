"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost } from "@/lib/api";
import { FileText, Search, Plus, ChevronLeft, ChevronRight, X, Download } from "lucide-react";

interface Document {
  id: number;
  employee_id: number;
  category: string | null;
  doc_type: string | null;
  title: string | null;
  file_url: string | null;
  version: number;
  uploaded_at: string | null;
  expiry_date: string | null;
}
interface Employee { id: number; full_name: string | null; }
interface Page<T> { items: T[]; total: number; page: number; pages: number; }
const PER_PAGE = 15;
const fmt = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";

export default function DocumentsPage() {
  const [items, setItems] = useState<Document[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ employee_id: "", title: "", category: "", file_url: "" });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Document>>("/hr/employee-documents", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load employee documents."); }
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
    if (!form.employee_id || !form.title.trim()) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/employee-documents", {
        employee_id: Number(form.employee_id), title: form.title.trim(),
        category: form.category.trim() || null, file_url: form.file_url.trim() || null,
      });
      setShowCreate(false); setForm({ employee_id: "", title: "", category: "", file_url: "" }); await load();
    } catch { setError("Could not add the document."); }
    finally { setSaving(false); }
  }

  const categories = [...new Set(items.map((d) => d.category).filter((c): c is string => !!c))];
  const shown = category ? items.filter((d) => d.category === category) : items;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Documents"
        description="Documents recorded for employees."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Documents" }]}
        icon={<FileText className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Add Document</button>}
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Add document record</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="space-y-1 text-xs text-muted-foreground">Employee *<select className="field" value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}><option value="">Select…</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
            <input className="field" placeholder="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input className="field" placeholder="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <input className="field" placeholder="File URL" value={form.file_url} onChange={(e) => setForm({ ...form, file_url: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.employee_id || !form.title.trim()} onClick={() => void create()}>{saving ? "Saving…" : "Add document"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search documents…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
          <select className="field sm:w-44" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Document</th><th className="hidden md:table-cell">Employee</th><th className="hidden lg:table-cell">Uploaded</th><th className="hidden xl:table-cell">Version</th><th className="text-right">File</th></tr></thead>
              <tbody>
                {shown.map((d) => (
                  <tr key={d.id}>
                    <td><span className="font-medium">{d.title || `Document #${d.id}`}</span><span className="block text-xs text-muted-foreground">{[d.category, d.doc_type].filter(Boolean).join(" · ") || "—"}</span></td>
                    <td className="hidden md:table-cell text-muted-foreground">{name(d.employee_id)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmt(d.uploaded_at)}</td>
                    <td className="hidden xl:table-cell num text-muted-foreground">{d.version}</td>
                    <td className="text-right">{d.file_url ? <a href={d.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost h-8 w-8 px-0" aria-label="Open document"><Download className="h-4 w-4" /></a> : <span className="text-xs text-muted-foreground">No file</span>}</td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No documents found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {shown.length} of {total} documents</p>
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
