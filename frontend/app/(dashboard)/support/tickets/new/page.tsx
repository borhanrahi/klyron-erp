"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { apiGet, apiPost } from "@/lib/api";
import {
  Ticket, Save, ArrowLeft, Flag, User, Building2, AlertTriangle,
} from "lucide-react";

interface UserOption { id: number; full_name: string; email: string }

const categories = ["Bug Report", "Feature Request", "How To", "Account Issue", "Billing", "Integration", "Performance", "Other"];

export default function NewTicketPage() {
  const router = useRouter();
  const [users, setUsers] = useState<UserOption[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    subject: "",
    category: "",
    priority: "medium",
    status: "open",
    assignee_id: "",
    requester_id: "",
    description: "",
  });

  const ticketNumber = `TKT-${new Date().getFullYear()}-${Math.floor(Date.now() % 100000)}`;

  useEffect(() => {
    apiGet<{ items: UserOption[] }>("/admin/users?per_page=100")
      .then((res) => setUsers(res.items || []))
      .catch(() => {});
  }, []);

  function update(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.subject.trim()) {
      setError("Subject is required.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const created = await apiPost<{ data: { id: number } }>("/support/tickets", {
        ticket_number: ticketNumber,
        subject: form.subject.trim(),
        category: form.category || null,
        priority: form.priority,
        status: form.status,
        assignee_id: form.assignee_id ? Number(form.assignee_id) : null,
        requester_id: form.requester_id ? Number(form.requester_id) : null,
      });
      if (form.description.trim()) {
        await apiPost(`/support/tickets/${created.data.id}/comments`, {
          ticket_id: created.data.id,
          message: form.description.trim(),
          is_internal: false,
        });
      }
      router.push(`/support/tickets/${created.data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create ticket");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create Support Ticket"
        description={`Ticket number ${ticketNumber}`}
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Tickets", href: "/support/tickets" }, { label: "New Ticket" }]}
        icon={<Ticket className="h-6 w-6" />}
        actions={
          <button type="button" onClick={() => router.push("/support/tickets")} className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" /> Back to tickets
          </button>
        }
      />

      <form onSubmit={submit} className="panel max-w-3xl p-6">
        {error && <p role="alert" className="mb-5 rounded-md border border-danger/25 bg-danger-light px-3 py-2.5 text-xs text-danger">{error}</p>}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="subject" className="mb-1.5 block text-xs font-medium">Subject</label>
            <input id="subject" className="field" value={form.subject} onChange={(e) => update("subject", e.target.value)} placeholder="Brief description of the issue" required />
          </div>
          <div>
            <label htmlFor="category" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><Building2 className="h-3.5 w-3.5" /> Category</label>
            <select id="category" className="field" value={form.category} onChange={(e) => update("category", e.target.value)}>
              <option value="">None</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="priority" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><Flag className="h-3.5 w-3.5" /> Priority</label>
            <select id="priority" className="field" value={form.priority} onChange={(e) => update("priority", e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div>
            <label htmlFor="assignee" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><User className="h-3.5 w-3.5" /> Assign to</label>
            <select id="assignee" className="field" value={form.assignee_id} onChange={(e) => update("assignee_id", e.target.value)}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="requester" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><User className="h-3.5 w-3.5" /> Requester</label>
            <select id="requester" className="field" value={form.requester_id} onChange={(e) => update("requester_id", e.target.value)}>
              <option value="">None</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium"><AlertTriangle className="h-3.5 w-3.5" /> Description</label>
            <textarea id="description" rows={5} className="field" value={form.description} onChange={(e) => update("description", e.target.value)} placeholder="Detailed description of the issue…" />
            <p className="mt-1 text-xs text-muted-foreground">Saved as the first message on the ticket.</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 border-t border-border pt-5">
          <button type="button" onClick={() => router.push("/support/tickets")} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            <Save className="h-4 w-4" /> {submitting ? "Creating…" : "Create Ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}
