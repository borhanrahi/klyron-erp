"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { apiGet, apiPost } from "@/lib/api";
import { Bug, Save, ArrowLeft, Flag, Users, FolderKanban, AlertTriangle } from "lucide-react";

interface ProjectOption { id: number; name: string }
interface UserOption { id: number; full_name: string; email: string }

export default function NewBugPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    project_id: "", title: "", description: "", severity: "medium",
    assignee_id: "", reporter_id: "",
  });

  useEffect(() => {
    Promise.all([
      apiGet<{ items: ProjectOption[] }>("/projects/?per_page=100"),
      apiGet<{ items: UserOption[] }>("/admin/users?per_page=100"),
    ]).then(([p, u]) => {
      setProjects(p.items || []);
      setUsers(u.items || []);
    }).catch(() => {});
  }, []);

  function update(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.project_id || !form.title.trim()) {
      setError("Project and title are required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiPost<{ data: { id: number } }>("/projects/bugs", {
        project_id: Number(form.project_id),
        title: form.title.trim(),
        description: form.description || null,
        severity: form.severity,
        assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
        reporter_id: form.reporter_id ? Number(form.reporter_id) : null,
      });
      router.push(`/projects/bugs/${res.data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to report bug");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Report a Bug"
        description="Document a new bug with reproduction steps."
        breadcrumbs={[{ label: "Projects", href: "/projects" }, { label: "Bugs", href: "/projects/bugs" }, { label: "Report Bug" }]}
        icon={<Bug className="h-6 w-6" />}
        actions={
          <button type="button" onClick={() => router.push("/projects/bugs")} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" /> Back to bugs
          </button>
        }
      />

      <form onSubmit={submit} className="panel max-w-3xl p-6">
        {error && <p role="alert" className="mb-5 rounded-md border border-danger/25 bg-danger-light px-3 py-2.5 text-xs text-danger">{error}</p>}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="title" className="mb-1.5 block text-xs font-medium">Bug title</label>
            <input id="title" className="field" value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="Brief description of the bug" required />
          </div>
          <div>
            <label htmlFor="project" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><FolderKanban className="h-3.5 w-3.5" /> Project</label>
            <select id="project" className="field" value={form.project_id} onChange={(e) => update("project_id", e.target.value)} required>
              <option value="">Select project</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="severity" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><Flag className="h-3.5 w-3.5" /> Severity</label>
            <select id="severity" className="field" value={form.severity} onChange={(e) => update("severity", e.target.value)}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label htmlFor="assignee" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><Users className="h-3.5 w-3.5" /> Assign to</label>
            <select id="assignee" className="field" value={form.assignee_id} onChange={(e) => update("assignee_id", e.target.value)}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="reporter" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><AlertTriangle className="h-3.5 w-3.5" /> Reported by</label>
            <select id="reporter" className="field" value={form.reporter_id} onChange={(e) => update("reporter_id", e.target.value)}>
              <option value="">None</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description" className="mb-1.5 block text-xs font-medium">Description / reproduction steps</label>
            <textarea id="description" rows={5} className="field" value={form.description} onChange={(e) => update("description", e.target.value)} />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3 border-t border-border pt-5">
          <button type="button" onClick={() => router.push("/projects/bugs")} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            <Save className="h-4 w-4" /> {submitting ? "Saving…" : "Report bug"}
          </button>
        </div>
      </form>
    </div>
  );
}
