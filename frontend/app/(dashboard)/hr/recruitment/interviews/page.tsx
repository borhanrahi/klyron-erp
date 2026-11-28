"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiPut, apiDelete } from "@/lib/api";
import { Calendar, Search, Plus, ChevronLeft, ChevronRight, X, Save } from "lucide-react";

interface Interview {
  id: number;
  candidate_id: number;
  interviewer_id: number | null;
  round: number;
  type: string | null;
  scheduled_at: string | null;
  duration_minutes: number | null;
  status: string;
  feedback: string | null;
  rating: number | null;
  result: string | null;
}
interface Candidate { id: number; name: string; }
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const PER_PAGE = 15;
const fmtDateTime = (v?: string | null) => v ? new Date(v).toLocaleString() : "—";
const variant = (s: string) => s === "completed" ? "success" : s === "cancelled" ? "danger" : s === "scheduled" ? "info" : "muted";

export default function InterviewsPage() {
  const [items, setItems] = useState<Interview[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ candidate_id: "", scheduled_at: "", type: "", round: "1" });
  const [editing, setEditing] = useState<Interview | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Interview>>("/hr/interviews", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load interviews."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    let active = true;
    apiGet<Page<Candidate>>("/hr/candidates?per_page=100").then((res) => { if (active) setCandidates(res.items || []); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const candidateName = (id: number) => candidates.find((c) => c.id === id)?.name || `Candidate #${id}`;

  async function create() {
    if (!form.candidate_id) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/interviews", {
        candidate_id: Number(form.candidate_id),
        scheduled_at: form.scheduled_at ? new Date(form.scheduled_at).toISOString() : null,
        type: form.type.trim() || null,
        round: Number(form.round) || 1,
      });
      setShowCreate(false); setForm({ candidate_id: "", scheduled_at: "", type: "", round: "1" }); await load();
    } catch { setError("Could not schedule the interview."); }
    finally { setSaving(false); }
  }

  async function saveEdit() {
    if (!editing) return;
    setSaving(true); setError("");
    try {
      await apiPut(`/hr/interviews/${editing.id}`, {
        status: editing.status,
        rating: editing.rating,
        feedback: editing.feedback,
      });
      setEditing(null); await load();
    } catch { setError("Could not save the interview."); }
    finally { setSaving(false); }
  }

  async function remove(id: number) {
    if (!window.confirm("Delete this interview?")) return;
    try { await apiDelete(`/hr/interviews/${id}`); await load(); }
    catch { setError("Could not delete the interview."); }
  }

  const shown = status ? items.filter((i) => i.status === status) : items;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interview Schedule"
        description="Candidate interviews recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Recruitment", href: "/hr/recruitment" }, { label: "Interviews" }]}
        icon={<Calendar className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Schedule Interview</button>}
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Schedule interview</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-4">
            <label className="space-y-1 text-xs text-muted-foreground">Candidate *<select className="field" value={form.candidate_id} onChange={(e) => setForm({ ...form, candidate_id: e.target.value })}><option value="">Select…</option>{candidates.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="space-y-1 text-xs text-muted-foreground">Scheduled at<input className="field" type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} /></label>
            <input className="field" placeholder="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} />
            <label className="space-y-1 text-xs text-muted-foreground">Round<input className="field" type="number" min={1} value={form.round} onChange={(e) => setForm({ ...form, round: e.target.value })} /></label>
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.candidate_id} onClick={() => void create()}>{saving ? "Saving…" : "Schedule interview"}</button>
        </div>
      )}

      {editing && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Edit interview #{editing.id}</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setEditing(null)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs text-muted-foreground">Status<select className="field" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>
            <label className="space-y-1 text-xs text-muted-foreground">Rating<input className="field" type="number" min={1} max={5} value={editing.rating ?? ""} onChange={(e) => setEditing({ ...editing, rating: e.target.value === "" ? null : Number(e.target.value) })} /></label>
            <input className="field" placeholder="Feedback" value={editing.feedback || ""} onChange={(e) => setEditing({ ...editing, feedback: e.target.value })} />
          </div>
          <div className="flex gap-2"><button type="button" className="btn btn-primary" disabled={saving} onClick={() => void saveEdit()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button><button type="button" className="btn btn-danger" onClick={() => void remove(editing.id)}>Delete</button></div>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search interviews…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
          <select className="field sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Candidate</th><th className="hidden lg:table-cell">Scheduled</th><th className="hidden xl:table-cell">Interviewer</th><th className="hidden xl:table-cell">Round / Type</th><th>Status</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {shown.map((i) => (
                  <tr key={i.id}>
                    <td><span className="font-medium">{candidateName(i.candidate_id)}</span></td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmtDateTime(i.scheduled_at)}{i.duration_minutes ? ` · ${i.duration_minutes}m` : ""}</td>
                    <td className="hidden xl:table-cell text-muted-foreground">{i.interviewer_id ? `#${i.interviewer_id}` : "—"}</td>
                    <td className="hidden xl:table-cell text-muted-foreground">{i.round}{i.type ? ` · ${i.type}` : ""}</td>
                    <td><StatusBadge status={i.status} variant={variant(i.status)} /></td>
                    <td className="text-right"><button type="button" className="btn btn-secondary h-8" onClick={() => setEditing(i)}>Edit</button></td>
                  </tr>
                ))}
                {shown.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">No interviews found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {shown.length} of {total} interviews</p>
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
