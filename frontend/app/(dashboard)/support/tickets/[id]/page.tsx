"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPost, apiPut } from "@/lib/api";
import { Select, selectOptions } from "@/components/ui/select";
import {
  Ticket, ArrowLeft, Edit, Calendar, User, MessageSquare, Send, AlertTriangle,
  Link2, Check,
} from "lucide-react";

interface TicketItem {
  id: number;
  ticket_number: string;
  subject: string;
  category: string | null;
  priority: string;
  status: string;
  assignee_id: number | null;
  requester_id: number | null;
  created_at: string;
  resolved_at: string | null;
  rating: number | null;
}

interface Comment {
  id: number;
  ticket_id: number;
  user_id: number | null;
  message: string;
  is_internal: boolean;
  created_at: string;
}

const statusOptions = ["open", "new", "pending", "in_progress", "resolved", "closed"];
const priorityOptions = ["critical", "high", "medium", "low"];

function fmt(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [ticket, setTicket] = useState<TicketItem | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [internal, setInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState("conversation");

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ data: { ticket: TicketItem; comments: Comment[] } }>(
        `/support/tickets/${id}/full?_=${Date.now()}`,
      );
      setTicket(res.data.ticket);
      setComments(res.data.comments || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load ticket");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function update(field: "status" | "priority", value: string) {
    if (!ticket) return;
    try {
      const res = await apiPut<{ data: TicketItem }>(`/support/tickets/${id}`, { [field]: value });
      setTicket(res.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update ticket");
    }
  }

  async function send() {
    if (!message.trim()) return;
    setSending(true);
    setError(null);
    try {
      await apiPost(`/support/tickets/${id}/comments`, {
        ticket_id: Number(id),
        message: message.trim(),
        is_internal: internal,
      });
      setMessage("");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send reply");
    } finally {
      setSending(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch { /* clipboard unavailable */ }
  }

  if (loading) return <LoadingSkeleton variant="detail" />;
  if (error || !ticket) {
    return (
      <div className="panel flex flex-col items-center gap-3 p-12 text-center">
        <AlertTriangle className="h-8 w-8 text-danger" />
        <p className="text-sm text-danger">{error || "Ticket not found"}</p>
        <button type="button" onClick={() => router.push("/support/tickets")} className="btn btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to tickets
        </button>
      </div>
    );
  }

  const visibleComments = tab === "notes" ? comments.filter((c) => c.is_internal) : comments.filter((c) => !c.is_internal);

  return (
    <div className="space-y-6">
      <PageHeader
        title={ticket.subject}
        description={ticket.ticket_number}
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Tickets", href: "/support/tickets" }, { label: ticket.ticket_number }]}
        icon={<Ticket className="h-6 w-6" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => router.push("/support/tickets")} className="btn btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button type="button" onClick={copyLink} className="btn btn-secondary">
              {copied ? <Check className="h-4 w-4 text-success" /> : <Link2 className="h-4 w-4" />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <button type="button" onClick={() => router.push(`/support/tickets/${id}/edit`)} className="btn btn-primary">
              <Edit className="h-4 w-4" /> Edit
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className="flex gap-1 border-b border-border">
            {[{ id: "conversation", label: "Conversation" }, { id: "details", label: "Details" }, { id: "notes", label: "Internal notes" }].map((t) => (
              <button key={t.id} type="button" onClick={() => setTab(t.id)} className={`px-4 py-3 text-[13px] font-medium transition-colors ${tab === t.id ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === "details" ? (
            <div className="panel space-y-3 p-6">
              <h3 className="text-[15px] font-semibold">Ticket details</h3>
              <p className="text-[13px] text-muted-foreground">{ticket.category || "No category set."}</p>
              <dl className="mt-4 divide-y divide-border text-[13px]">
                <div className="flex justify-between py-2"><dt className="text-muted-foreground">Created</dt><dd>{fmt(ticket.created_at)}</dd></div>
                <div className="flex justify-between py-2"><dt className="text-muted-foreground">Resolved</dt><dd>{fmt(ticket.resolved_at)}</dd></div>
                <div className="flex justify-between py-2"><dt className="text-muted-foreground">Assignee</dt><dd>{ticket.assignee_id ? `User #${ticket.assignee_id}` : "Unassigned"}</dd></div>
                <div className="flex justify-between py-2"><dt className="text-muted-foreground">Requester</dt><dd>{ticket.requester_id ? `User #${ticket.requester_id}` : "—"}</dd></div>
                <div className="flex justify-between py-2"><dt className="text-muted-foreground">Rating</dt><dd>{ticket.rating ?? "—"}</dd></div>
              </dl>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {visibleComments.map((c) => (
                  <div key={c.id} className="panel p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-2 text-[13px] font-semibold">
                        <User className="h-4 w-4 text-muted-foreground" />
                        {c.user_id ? `User #${c.user_id}` : "System"}
                        {c.is_internal && <span className="badge badge-warning">Internal</span>}
                      </span>
                      <span className="text-xs text-muted-foreground">{fmt(c.created_at)}</span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-[13px] text-muted-foreground">{c.message}</p>
                  </div>
                ))}
                {visibleComments.length === 0 && (
                  <div className="panel p-10 text-center text-[13px] text-muted-foreground">
                    {tab === "notes" ? "No internal notes yet." : "No messages yet. Start the conversation below."}
                  </div>
                )}
              </div>

              <div className="panel p-4">
                <label htmlFor="reply" className="mb-1.5 block text-xs font-medium">Reply</label>
                <textarea id="reply" rows={3} className="field" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write a message…" />
                <div className="mt-3 flex items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                    <input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
                    Internal note
                  </label>
                  <button type="button" onClick={send} disabled={sending || !message.trim()} className="btn btn-primary">
                    <Send className="h-4 w-4" /> {sending ? "Sending…" : "Send"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="space-y-5">
          <div className="panel space-y-4 p-5">
            <div>
              <label htmlFor="status" className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><MessageSquare className="h-3.5 w-3.5" /> Status</label>
              <Select
                id="status"
                ariaLabel="Status"
                value={ticket.status}
                onValueChange={(value) => update("status", value)}
                options={selectOptions(statusOptions)}
              />
            </div>
            <div>
              <label htmlFor="priority" className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"><AlertTriangle className="h-3.5 w-3.5" /> Priority</label>
              <Select
                id="priority"
                ariaLabel="Priority"
                value={ticket.priority}
                onValueChange={(value) => update("priority", value)}
                options={selectOptions(priorityOptions)}
              />
            </div>
            <div className="border-t border-border pt-4">
              <p className="mb-2 text-xs text-muted-foreground">Current state</p>
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={ticket.status} variant={ticket.status === "resolved" ? "success" : "info"} />
                <StatusBadge status={ticket.priority} variant={ticket.priority === "critical" ? "danger" : "warning"} />
              </div>
            </div>
            <div className="flex items-center gap-1.5 border-t border-border pt-4 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" /> Created {fmt(ticket.created_at)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
