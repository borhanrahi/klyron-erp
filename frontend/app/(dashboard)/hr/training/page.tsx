"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiDelete } from "@/lib/api";
import { GraduationCap, Search, Plus, ChevronLeft, ChevronRight, X } from "lucide-react";

interface Training {
  id: number;
  title: string;
  description: string | null;
  trainer: string | null;
  training_type: string;
  start_date: string | null;
  end_date: string | null;
  duration_hours: number | null;
  max_participants: number | null;
  status: string;
  enrollments: { id: number; employee_id: number }[];
}

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}
interface Response<T> { data: T }

const PER_PAGE = 15;
const fmtDate = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const variant = (s: string) => s === "completed" ? "muted" : s === "in_progress" ? "success" : "info";

export default function TrainingPage() {
  const [items, setItems] = useState<Training[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", trainer: "", training_type: "internal", start_date: "" });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [detail, setDetail] = useState<Training | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Training>>("/hr/trainings", params);
      setItems(res.items || []);
      setTotal(res.total || 0);
      setPages(res.pages || 1);
    } catch {
      setItems([]);
      setError("Could not load training programs.");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  async function create() {
    if (!form.title.trim()) return;
    setSaving(true);
    setError("");
    try {
      await apiPost("/hr/trainings", {
        title: form.title.trim(),
        trainer: form.trainer.trim() || null,
        training_type: form.training_type,
        start_date: form.start_date || null,
      });
      setShowCreate(false);
      setForm({ title: "", trainer: "", training_type: "internal", start_date: "" });
      await load();
    } catch {
      setError("Could not create the training program.");
    } finally {
      setSaving(false);
    }
  }

  async function showDetail(id: number) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id); setDetail(null);
    try { const res = await apiGet<Response<Training>>(`/hr/trainings/${id}`); setDetail(res.data); }
    catch { setDetail(null); }
  }

  async function remove(id: number) {
    if (!window.confirm("Delete this training program?")) return;
    try { await apiDelete(`/hr/trainings/${id}`); await load(); }
    catch { setError("Could not delete the training program."); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Training Programs"
        description="Employee training and development programs recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Training" }]}
        icon={<GraduationCap className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Program</button>}
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Total programs</p><p className="num mt-2 text-2xl font-bold">{loading ? "—" : total}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Upcoming (this page)</p><p className="num mt-2 text-2xl font-bold">{items.filter((t) => t.status === "upcoming").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">In progress (this page)</p><p className="num mt-2 text-2xl font-bold">{items.filter((t) => t.status === "in_progress").length}</p></div>
        <div className="panel p-5"><p className="text-xs text-muted-foreground">Completed (this page)</p><p className="num mt-2 text-2xl font-bold text-muted-foreground">{items.filter((t) => t.status === "completed").length}</p></div>
      </div>

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">New training program</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="field" placeholder="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <input className="field" placeholder="Trainer" value={form.trainer} onChange={(e) => setForm({ ...form, trainer: e.target.value })} />
            <select className="field" value={form.training_type} onChange={(e) => setForm({ ...form, training_type: e.target.value })}><option value="internal">Internal</option><option value="external">External</option><option value="compliance">Compliance</option></select>
            <input type="date" className="field" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.title.trim()} onClick={() => void create()}>{saving ? "Saving…" : "Create program"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search programs…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Program</th><th className="hidden md:table-cell">Trainer</th><th className="hidden lg:table-cell">Start</th><th className="hidden xl:table-cell">Duration</th><th>Enrolled</th><th>Status</th></tr></thead>
              <tbody>
                {items.map((t) => (
                  <tr key={t.id} className="cursor-pointer" onClick={() => void showDetail(t.id)}>
                    <td><span className="font-medium">{t.title}</span><span className="block text-xs text-muted-foreground capitalize">{t.training_type}</span></td>
                    <td className="hidden md:table-cell text-muted-foreground">{t.trainer || "—"}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmtDate(t.start_date)}</td>
                    <td className="hidden xl:table-cell text-muted-foreground">{t.duration_hours ? `${t.duration_hours}h` : "—"}</td>
                    <td className="num">{detail?.id === t.id ? detail.enrollments?.length || 0 : "—"}{t.max_participants ? ` / ${t.max_participants}` : ""}</td>
                    <td><StatusBadge status={t.status} variant={variant(t.status)} /></td>
                  </tr>
                ))}
                {expanded !== null && items.find((t) => t.id === expanded) && (
                  <tr><td colSpan={6} className="bg-muted/40">
                    <div className="flex items-start justify-between gap-4">
                      <div><p className="text-sm">{detail?.description || items.find((t) => t.id === expanded)?.description || "No description provided."}</p><p className="mt-1 text-xs text-muted-foreground">{fmtDate(items.find((t) => t.id === expanded)?.start_date)} – {fmtDate(items.find((t) => t.id === expanded)?.end_date)}</p></div>
                      <button type="button" className="btn btn-danger" onClick={() => void remove(expanded)}>Delete</button>
                    </div>
                  </td></tr>
                )}
                {items.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">No training programs found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} programs</p>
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
