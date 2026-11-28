"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { Clock, ArrowLeft, Save, Calendar, CheckCircle, XCircle, ListTodo } from "lucide-react";

interface Timesheet {
  id: number;
  employee_id: number | null;
  project_id: number | null;
  task_id: number | null;
  date: string;
  hours: number;
  description: string | null;
  billable: boolean;
  approved_by: number | null;
  created_at: string;
}
interface Project { id: number; name: string; }
interface Task { id: number; title: string; }
interface Employee { id: number; full_name: string | null; }
interface Page<T> { items: T[]; }
interface Response<T> { data: T }
interface Me { id: number; full_name: string | null; }

const fmt = (v?: string | null) => v ? new Date(v).toLocaleString() : "—";
const weekOf = (iso: string) => {
  const d = new Date(iso);
  const day = (d.getDay() + 6) % 7;
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day);
  return monday.toISOString().slice(0, 10);
};

export default function TimesheetDetailPage() {
  const params = useParams<{ id: string }>();
  const [entry, setEntry] = useState<Timesheet | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [weekly, setWeekly] = useState<Timesheet[]>([]);
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ hours: "", description: "", billable: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const [detailRes, empRes, meRes] = await Promise.all([
          apiGet<Response<Timesheet>>(`/projects/timesheets/${params.id}`),
          apiGet<Page<Employee>>("/hr/employees?per_page=100"),
          apiGet<Me>("/auth/me").catch(() => null),
        ]);
        if (!active) return;
        const entry = detailRes.data;
        setEntry(entry); setEmployees(empRes.items || []); setMe(meRes);
        try {
          const [projectRes, taskRes, listRes] = await Promise.all([
            entry.project_id ? apiGet<Response<Project>>(`/projects/${entry.project_id}`) : Promise.resolve(null),
            entry.task_id ? apiGet<Response<Task>>(`/projects/tasks/${entry.task_id}`) : Promise.resolve(null),
            apiGet<Page<Timesheet>>("/projects/timesheets/list?per_page=100"),
          ]);
          if (!active) return;
          setProject(projectRes?.data || null); setTask(taskRes?.data || null);
          setWeekly((listRes.items || []).filter((t) => t.employee_id === entry.employee_id && weekOf(t.date) === weekOf(entry.date)));
        } catch { /* related records unavailable */ }
      } catch { if (active) setError("Could not load this timesheet."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [params.id]);

  const name = (id: number | null) => id ? employees.find((e) => e.id === id)?.full_name || `Employee #${id}` : "—";

  function startEdit() {
    if (!entry) return;
    setForm({ hours: String(entry.hours), description: entry.description || "", billable: entry.billable });
    setEditing(true);
  }

  async function save() {
    if (!entry) return;
    setSaving(true); setError("");
    try {
      const res = await apiPut<Response<Timesheet>>(`/projects/timesheets/${entry.id}`, {
        hours: Number(form.hours), description: form.description.trim() || null, billable: form.billable,
      });
      setEntry(res.data); setEditing(false);
    } catch { setError("Could not save the timesheet."); }
    finally { setSaving(false); }
  }

  async function setApproval(approvedById: number | null) {
    if (!entry) return;
    setSaving(true); setError("");
    try {
      const res = await apiPut<Response<Timesheet>>(`/projects/timesheets/${entry.id}`, { approved_by: approvedById });
      setEntry(res.data);
    } catch { setError("Could not update approval."); }
    finally { setSaving(false); }
  }

  if (loading) return <LoadingSkeleton variant="detail" rows={8} />;
  if (!entry) return (
    <div className="space-y-6">
      <PageHeader title="Timesheet" breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Timesheets", href: "/projects/timesheets" }]} />
      <div className="panel p-6 text-sm text-danger">{error || "Timesheet not found."}</div>
    </div>
  );

  const total = weekly.reduce((s, t) => s + t.hours, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Timesheet #${entry.id}`}
        description={`${name(entry.employee_id)} · ${fmt(entry.date)}`}
        breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Timesheets", href: "/projects/timesheets" }, { label: `#${entry.id}` }]}
        icon={<Clock className="h-6 w-6 text-primary" />}
        actions={<div className="flex flex-wrap gap-2"><Link href="/projects/timesheets" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</Link><button type="button" className="btn btn-primary" onClick={startEdit}><Save className="h-4 w-4" /> Edit Entry</button></div>}
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>}

      {editing ? (
        <div className="panel space-y-5 p-6">
          <h3 className="text-lg font-semibold">Edit timesheet entry</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm"><span className="text-muted-foreground">Hours</span><input className="field" type="number" step="0.25" min="0" value={form.hours} onChange={(e) => setForm({ ...form, hours: e.target.value })} /></label>
            <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={form.billable} onChange={(e) => setForm({ ...form, billable: e.target.checked })} /> Billable</label>
            <label className="space-y-1 text-sm md:col-span-2"><span className="text-muted-foreground">Work description</span><textarea rows={4} className="field resize-none" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
          </div>
          <div className="flex gap-2"><button type="button" className="btn btn-primary" disabled={saving} onClick={() => void save()}><Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}</button><button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button></div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="panel p-6">
              <h3 className="mb-4 text-lg font-semibold">Entry details</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex justify-between border-b border-border/50 py-2"><span className="text-sm text-muted-foreground">Employee</span><span className="text-sm font-medium">{name(entry.employee_id)}</span></div>
                <div className="flex justify-between border-b border-border/50 py-2"><span className="text-sm text-muted-foreground">Date</span><span className="text-sm font-medium">{fmt(entry.date)}</span></div>
                <div className="flex justify-between border-b border-border/50 py-2"><span className="text-sm text-muted-foreground">Project</span><span className="text-sm font-medium">{project?.name || (entry.project_id ? `Project #${entry.project_id}` : "—")}</span></div>
                <div className="flex justify-between border-b border-border/50 py-2"><span className="text-sm text-muted-foreground">Task</span><span className="text-sm font-medium">{task?.title || (entry.task_id ? `Task #${entry.task_id}` : "—")}</span></div>
                <div className="flex justify-between border-b border-border/50 py-2"><span className="text-sm text-muted-foreground">Hours</span><span className="num text-sm font-bold text-primary">{entry.hours}h</span></div>
                <div className="flex justify-between border-b border-border/50 py-2"><span className="text-sm text-muted-foreground">Billable</span><span className="text-sm font-medium">{entry.billable ? "Yes" : "No"}</span></div>
                <div className="flex justify-between border-b border-border/50 py-2"><span className="text-sm text-muted-foreground">Approved by</span><span className="text-sm font-medium">{entry.approved_by ? name(entry.approved_by) : "—"}</span></div>
              </div>
            </div>

            <div className="panel p-6"><h3 className="mb-4 text-lg font-semibold">Work description</h3><p className="text-sm leading-relaxed text-muted-foreground">{entry.description || "No description recorded."}</p></div>

            <div className="panel overflow-hidden">
              <div className="flex items-center justify-between border-b border-border p-4"><h3 className="text-sm font-semibold">Entries in the same week</h3><span className="text-xs text-muted-foreground">Total: <span className="num font-bold text-primary">{total}h</span></span></div>
              <table className="data-table">
                <thead><tr><th>Date</th><th className="hidden md:table-cell">Project</th><th className="text-right">Hours</th></tr></thead>
                <tbody>
                  {weekly.map((t) => <tr key={t.id} className={t.id === entry.id ? "bg-primary/5" : ""}><td>{fmt(t.date)}</td><td className="hidden md:table-cell text-muted-foreground">{t.project_id ? `Project #${t.project_id}` : "—"}</td><td className="num text-right font-semibold">{t.hours}h</td></tr>)}
                  {weekly.length === 0 && <tr><td colSpan={3} className="py-10 text-center text-sm text-muted-foreground">No other entries this week.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4">
            <div className="panel p-5">
              <h4 className="mb-4 text-sm font-semibold">Review actions</h4>
              <div className="space-y-2">
                <button type="button" className="btn btn-primary w-full" disabled={saving || !me || entry.approved_by !== null} onClick={() => me && void setApproval(me.id)}><CheckCircle className="h-4 w-4" /> Approve as {me?.full_name || `#${me?.id ?? "—"}`}</button>
                <button type="button" className="btn btn-secondary w-full" disabled={saving || entry.approved_by === null} onClick={() => void setApproval(null)}><XCircle className="h-4 w-4" /> Clear approval</button>
              </div>
            </div>
            <div className="panel space-y-3 p-5">
              <h4 className="text-sm font-semibold">Details</h4>
              <div><p className="text-xs text-muted-foreground">Created</p><p className="text-sm">{fmt(entry.created_at)}</p></div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Calendar className="h-3.5 w-3.5" /> Timesheet #{entry.id}</div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><ListTodo className="h-3.5 w-3.5" /> {entry.billable ? "Billable entry" : "Non-billable entry"}</div>
              <div><StatusBadge status={entry.approved_by ? "approved" : "pending"} variant={entry.approved_by ? "success" : "warning"} /></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
