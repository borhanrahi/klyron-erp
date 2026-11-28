"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { Bug, ArrowLeft, Save, Calendar, X, Clock } from "lucide-react";

interface BugItem {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  severity: string | null;
  status: string;
  reporter_id: number | null;
  assignee_id: number | null;
  created_at: string;
  resolved_at: string | null;
}
interface Project { id: number; name: string; }
interface Employee { id: number; full_name: string | null; }
interface Page<T> { items: T[]; }
interface Response<T> { data: T }

const fmt = (v?: string | null) => v ? new Date(v).toLocaleString() : "—";
const variant = (s: string) => s === "open" || s === "critical" ? "danger" : s === "in_progress" ? "info" : s === "resolved" || s === "closed" ? "success" : "warning";

export default function BugDetailPage() {
  const params = useParams<{ id: string }>();
  const [bug, setBug] = useState<BugItem | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", severity: "", status: "", reporter_id: "", assignee_id: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const [bugRes, empRes] = await Promise.all([
          apiGet<Response<BugItem>>(`/projects/bugs/${params.id}`),
          apiGet<Page<Employee>>("/hr/employees?per_page=100"),
        ]);
        if (!active) return;
        setBug(bugRes.data); setEmployees(empRes.items || []);
        try {
          const projectRes = await apiGet<Response<Project>>(`/projects/${bugRes.data.project_id}`);
          if (active) setProject(projectRes.data);
        } catch { /* project name unavailable */ }
      } catch { if (active) setError("Could not load this bug."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [params.id]);

  const name = (id: number | null) => id ? employees.find((e) => e.id === id)?.full_name || `Employee #${id}` : "—";

  function startEdit() {
    if (!bug) return;
    setForm({ title: bug.title, description: bug.description || "", severity: bug.severity || "", status: bug.status, reporter_id: bug.reporter_id ? String(bug.reporter_id) : "", assignee_id: bug.assignee_id ? String(bug.assignee_id) : "" });
    setEditing(true);
  }

  async function save() {
    if (!bug || !form.title.trim()) return;
    setSaving(true); setError("");
    try {
      const res = await apiPut<Response<BugItem>>(`/projects/bugs/${bug.id}`, {
        title: form.title.trim(), description: form.description.trim() || null,
        severity: form.severity.trim() || null, status: form.status,
        reporter_id: form.reporter_id ? Number(form.reporter_id) : null,
        assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
      });
      setBug(res.data); setEditing(false);
    } catch { setError("Could not save the bug."); }
    finally { setSaving(false); }
  }

  if (loading) return <LoadingSkeleton variant="detail" rows={8} />;
  if (!bug) return (
    <div className="space-y-6">
      <PageHeader title="Bug" breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Bugs", href: "/projects/bugs" }]} />
      <div className="panel p-6 text-sm text-danger">{error || "Bug not found."}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={bug.title}
        description={`Bug #${bug.id}`}
        breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Bugs", href: "/projects/bugs" }, { label: `#${bug.id}` }]}
        icon={<Bug className="h-6 w-6 text-danger" />}
        actions={<div className="flex flex-wrap gap-2"><Link href="/projects/bugs" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</Link><button type="button" className="btn btn-primary" onClick={startEdit}><Save className="h-4 w-4" /> Edit Bug</button></div>}
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>}

      {editing ? (
        <div className="panel space-y-5 p-6">
          <h3 className="text-lg font-semibold">Edit bug</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Title *</span><input className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Description</span><textarea rows={4} className="field resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            <label className="space-y-1 text-sm"><span className="text-muted-foreground">Severity</span><input className="field" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} /></label>
            <label className="space-y-1 text-sm"><span className="text-muted-foreground">Status</span><select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></label>
            <label className="space-y-1 text-sm"><span className="text-muted-foreground">Reporter</span><select className="field" value={form.reporter_id} onChange={(e) => setForm({ ...form, reporter_id: e.target.value })}><option value="">Unknown</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
            <label className="space-y-1 text-sm"><span className="text-muted-foreground">Assignee</span><select className="field" value={form.assignee_id} onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}><option value="">Unassigned</option>{employees.map((e) => <option key={e.id} value={e.id}>{e.full_name || `#${e.id}`}</option>)}</select></label>
          </div>
          <div className="flex gap-2"><button type="button" className="btn btn-primary" disabled={saving || !form.title.trim()} onClick={() => void save()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button><button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button></div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="panel p-6"><h3 className="mb-4 text-lg font-semibold">Description</h3><p className="text-sm leading-relaxed text-muted-foreground">{bug.description || "No description recorded."}</p></div>
            <div className="panel p-6 text-sm text-muted-foreground">No comments or attachments are recorded for bugs.</div>
          </div>
          <div className="space-y-4">
            <div className="panel space-y-4 p-5">
              <div><p className="mb-1 text-xs text-muted-foreground">Status</p><StatusBadge status={bug.status} variant={variant(bug.status)} /></div>
              <div><p className="mb-1 text-xs text-muted-foreground">Severity</p><StatusBadge status={bug.severity || "unspecified"} variant={variant(bug.severity || "")} /></div>
              <div><p className="mb-1 text-xs text-muted-foreground">Project</p>{project ? <Link href={`/projects/projects/${project.id}`} className="text-sm text-primary hover:underline">{project.name}</Link> : <span className="text-sm text-muted-foreground">Project #{bug.project_id}</span>}</div>
              <div><p className="mb-1 text-xs text-muted-foreground">Resolved</p><span className="text-sm">{fmt(bug.resolved_at)}</span></div>
            </div>
            <div className="panel space-y-4 p-5">
              <div><p className="mb-1 text-xs text-muted-foreground">Reporter</p><p className="text-sm">{name(bug.reporter_id)}</p></div>
              <div><p className="mb-1 text-xs text-muted-foreground">Assignee</p><p className="text-sm">{name(bug.assignee_id)}</p></div>
              <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-sm">{fmt(bug.created_at)}</span></div>
              <div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-sm">{fmt(bug.resolved_at || bug.created_at)}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
