"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { ListTodo, Save, ArrowLeft, Calendar } from "lucide-react";
import { DatePicker } from "@/components/ui/date-picker";

interface Task {
  id: number;
  title: string;
  description: string | null;
  assignee_id: number | null;
  priority: string;
  status: string;
  due_date: string | null;
  hours_estimated: number | null;
}

export default function EditTaskPage() {
  const params = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    assignee_id: "",
    priority: "medium",
    status: "todo",
    due_date: "",
    hours_estimated: "",
  });

  useEffect(() => {
    apiGet<{ data: Task }>(`/projects/tasks/${params.id}`)
      .then((res) => {
        const t = res.data;
        setForm({
          title: t.title,
          description: t.description || "",
          assignee_id: t.assignee_id ? String(t.assignee_id) : "",
          priority: t.priority,
          status: t.status,
          due_date: t.due_date ? t.due_date.slice(0, 10) : "",
          hours_estimated: t.hours_estimated ? String(t.hours_estimated) : "",
        });
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load task"))
      .finally(() => setLoading(false));
  }, [params.id]);

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await apiPut(`/projects/tasks/${params.id}`, {
        title: form.title,
        description: form.description || null,
        assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
        priority: form.priority,
        status: form.status,
        due_date: form.due_date || null,
        hours_estimated: form.hours_estimated ? Number(form.hours_estimated) : null,
      });
      router.push(`/projects/tasks/${params.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save task");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton variant="detail" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Task"
        description={`Task #${params.id}`}
        breadcrumbs={[
          { label: "Projects", href: "/projects" },
          { label: "Tasks", href: "/projects/tasks" },
          { label: `#${params.id}`, href: `/projects/tasks/${params.id}` },
          { label: "Edit" },
        ]}
        icon={<ListTodo className="h-6 w-6" />}
        actions={
          <button
            type="button"
            onClick={() => router.push(`/projects/tasks/${params.id}`)}
            className="btn btn-secondary"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        }
      />

      <form onSubmit={handleSubmit} className="panel max-w-3xl p-6">
        {error && (
          <p role="alert" className="mb-5 rounded-md border border-danger/25 bg-danger-light px-3 py-2.5 text-[12px] text-danger">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="title" className="mb-1.5 block text-xs font-medium">Title</label>
            <input id="title" className="field" value={form.title} onChange={(e) => updateField("title", e.target.value)} required />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description" className="mb-1.5 block text-xs font-medium">Description</label>
            <textarea id="description" rows={3} className="field" value={form.description} onChange={(e) => updateField("description", e.target.value)} />
          </div>
          <div>
            <label htmlFor="status" className="mb-1.5 block text-xs font-medium">Status</label>
            <select id="status" className="field" value={form.status} onChange={(e) => updateField("status", e.target.value)}>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label htmlFor="priority" className="mb-1.5 block text-xs font-medium">Priority</label>
            <select id="priority" className="field" value={form.priority} onChange={(e) => updateField("priority", e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label htmlFor="assignee" className="mb-1.5 block text-xs font-medium">Assignee ID</label>
            <input id="assignee" type="number" className="field" value={form.assignee_id} onChange={(e) => updateField("assignee_id", e.target.value)} />
          </div>
          <div>
            <label htmlFor="hours" className="mb-1.5 block text-xs font-medium">Hours estimated</label>
            <input id="hours" type="number" step="0.5" min="0" className="field" value={form.hours_estimated} onChange={(e) => updateField("hours_estimated", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="due" className="mb-1.5 block text-xs font-medium">Due date</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <DatePicker
                value={form.due_date}
                onChange={(d) => updateField("due_date", d)}
                className="field pl-10"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 border-t border-border pt-5">
          <button type="button" onClick={() => router.push(`/projects/tasks/${params.id}`)} className="btn btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
