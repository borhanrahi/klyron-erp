"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost } from "@/lib/api";
import { Users, Search, Plus, ChevronLeft, ChevronRight, X } from "lucide-react";

interface Candidate {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  requisition_id: number | null;
  source: string | null;
  stage: string;
  rating: number | null;
  applied_date: string | null;
  created_at: string | null;
}
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const PER_PAGE = 15;
const fmtDate = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const variant = (s: string) => s === "hired" ? "success" : s === "rejected" ? "danger" : s === "offer" ? "warning" : s === "interview" ? "info" : "muted";

export default function CandidatesPage() {
  const [items, setItems] = useState<Candidate[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", source: "" });
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Candidate>>("/hr/candidates", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load candidates."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);

  async function create() {
    if (!form.name.trim()) return;
    setSaving(true); setError("");
    try {
      await apiPost("/hr/candidates", {
        name: form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        source: form.source.trim() || null,
      });
      setShowCreate(false); setForm({ name: "", email: "", phone: "", source: "" }); await load();
    } catch { setError("Could not add the candidate."); }
    finally { setSaving(false); }
  }

  const shown = stage ? items.filter((c) => c.stage === stage) : items;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidates"
        description="Job applicants recorded in the system."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Recruitment", href: "/hr/recruitment" }, { label: "Candidates" }]}
        icon={<Users className="h-6 w-6 text-primary" />}
        actions={<button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Add Candidate</button>}
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      {showCreate && (
        <div className="panel space-y-4 p-6">
          <div className="flex items-center justify-between"><h3 className="font-semibold">Add candidate</h3><button type="button" className="btn btn-ghost h-8 w-8 px-0" onClick={() => setShowCreate(false)} aria-label="Close"><X className="h-4 w-4" /></button></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className="field" placeholder="Full name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="field" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="field" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input className="field" placeholder="Source" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} />
          </div>
          <button type="button" className="btn btn-primary" disabled={saving || !form.name.trim()} onClick={() => void create()}>{saving ? "Saving…" : "Add candidate"}</button>
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search candidates…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
          <select className="field sm:w-44" value={stage} onChange={(e) => setStage(e.target.value)}>
            <option value="">All stages</option>
            {["applied", "screening", "interview", "offer", "hired", "rejected"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Candidate</th><th className="hidden md:table-cell">Source</th><th className="hidden lg:table-cell">Applied</th><th className="hidden xl:table-cell">Rating</th><th>Stage</th></tr></thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id} className="cursor-pointer" onClick={() => setExpanded(expanded === c.id ? null : c.id)}>
                    <td><span className="font-medium">{c.name}</span><span className="block text-xs text-muted-foreground">{c.email || "No email"}</span></td>
                    <td className="hidden md:table-cell text-muted-foreground">{c.source || "—"}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmtDate(c.applied_date || c.created_at)}</td>
                    <td className="hidden xl:table-cell num">{c.rating === null ? "—" : `${c.rating}/5`}</td>
                    <td><StatusBadge status={c.stage} variant={variant(c.stage)} /></td>
                  </tr>
                ))}
                {expanded !== null && items.find((c) => c.id === expanded) && (
                  <tr><td colSpan={5} className="bg-muted/40 text-sm text-muted-foreground">Phone: {items.find((c) => c.id === expanded)?.phone || "—"} · Requisition: {items.find((c) => c.id === expanded)?.requisition_id ? `#${items.find((c) => c.id === expanded)?.requisition_id}` : "—"}</td></tr>
                )}
                {shown.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-sm text-muted-foreground">No candidates found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {shown.length} of {total} candidates</p>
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
