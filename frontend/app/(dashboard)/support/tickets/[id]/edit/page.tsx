"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { Ticket, Save, ArrowLeft } from "lucide-react";

interface TicketItem {
  id: number;
  ticket_number: string;
  subject: string;
  category: string | null;
  priority: string;
  status: string;
  assignee_id: number | null;
  requester_id: number | null;
}

const categories = ["Bug Report", "Feature Request", "How To", "Account Issue", "Billing", "Integration", "Performance", "Other"];
const statuses = ["open", "new", "pending", "in_progress", "resolved", "closed"];
const priorities = ["critical", "high", "medium", "low"];

export default function EditTicketPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ subject: "", category: "", priority: "medium", status: "open", assignee_id: "", requester_id: "" });

  useEffect(() => {
    apiGet<{ data: TicketItem }>(`/support/tickets/${id}`)
      .then((res) => setForm({
        subject: res.data.subject,
        category: res.data.category || "",
        priority: res.data.priority,
        status: res.data.status,
        assignee_id: res.data.assignee_id ? String(res.data.assignee_id) : "",
        requester_id: res.data.requester_id ? String(res.data.requester_id) : "",
      }))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load ticket"))
      .finally(() => setLoading(false));
  }, [id]);

  function update(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await apiPut(`/support/tickets/${id}`, {
        subject: form.subject,
        category: form.category || null,
        priority: form.priority,
        status: form.status,
        assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
        requester_id: form.requester_id ? Number(form.requester_id) : null,
      });
      router.push(`/support/tickets/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save ticket");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingSkeleton variant="detail" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Ticket"
        description={`Ticket #${id}`}
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Tickets", href: "/support/tickets" }, { label: `#${id}`, href: `/support/tickets/${id}` }, { label: "Edit" }]}
        icon={<Ticket className="h-6 w-6" />}
        actions={
          <button type="button" onClick={() => router.push(`/support/tickets/${id}`)} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        }
      />

      <form onSubmit={submit} className="panel max-w-3xl p-6">
        {error && <p role="alert" className="mb-5 rounded-md border border-danger/25 bg-danger-light px-3 py-2.5 text-xs text-danger">{error}</p>}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="subject" className="mb-1.5 block text-xs font-medium">Subject</label>
            <input id="subject" className="field" value={form.subject} onChange={(e) => update("subject", e.target.value)} required />
          </div>
          <div>
            <label htmlFor="category" className="mb-1.5 block text-xs font-medium">Category</label>
            <select id="category" className="field" value={form.category} onChange={(e) => update("category", e.target.value)}>
              <option value="">None</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="status" className="mb-1.5 block text-xs font-medium">Status</label>
            <select id="status" className="field" value={form.status} onChange={(e) => update("status", e.target.value)}>
              {statuses.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="priority" className="mb-1.5 block text-xs font-medium">Priority</label>
            <select id="priority" className="field" value={form.priority} onChange={(e) => update("priority", e.target.value)}>
              {priorities.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="assignee" className="mb-1.5 block text-xs font-medium">Assignee user ID</label>
            <input id="assignee" type="number" className="field" value={form.assignee_id} onChange={(e) => update("assignee_id", e.target.value)} />
          </div>
          <div>
            <label htmlFor="requester" className="mb-1.5 block text-xs font-medium">Requester user ID</label>
            <input id="requester" type="number" className="field" value={form.requester_id} onChange={(e) => update("requester_id", e.target.value)} />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3 border-t border-border pt-5">
          <button type="button" onClick={() => router.push(`/support/tickets/${id}`)} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn btn-primary">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
