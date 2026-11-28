"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import {
  Ticket, Search, Plus, Eye, ChevronLeft, ChevronRight, Clock,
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
}

interface Page<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

const PER_PAGE = 15;

function fmtDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function SupportTicketsPage() {
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [stats, setStats] = useState({ total: 0, open: 0, resolved: 0, critical: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), per_page: String(PER_PAGE), _: String(Date.now()) });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    try {
      const res = await apiGet<Page<TicketItem>>(`/support/tickets?${params}`);
      setTickets(res.items || []);
      setTotal(res.total || 0);
      setPages(res.pages || 1);
    } catch {
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, status, priority]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [overview, resolved, critical] = await Promise.all([
          apiGet<{ data: { support: { tickets: number; open_tickets: number } } }>("/reports/dashboard"),
          apiGet<Page<TicketItem>>("/support/tickets?status=resolved&per_page=1"),
          apiGet<Page<TicketItem>>("/support/tickets?priority=critical&per_page=1"),
        ]);
        if (active) setStats({
          total: overview.data.support.tickets,
          open: overview.data.support.open_tickets,
          resolved: resolved.total || 0,
          critical: critical.total || 0,
        });
      } catch { /* keep zeros */ }
    })();
    return () => { active = false; };
  }, []);

  const cards = [
    { label: "Total tickets", value: stats.total, note: "Across all statuses" },
    { label: "Open", value: stats.open, note: "Open, new or pending" },
    { label: "Resolved", value: stats.resolved, note: "Completed tickets" },
    { label: "Critical priority", value: stats.critical, note: "Needs attention" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Support Tickets"
        description="Track and resolve customer support requests."
        breadcrumbs={[{ label: "Support", href: "/support" }, { label: "Tickets" }]}
        icon={<Ticket className="h-6 w-6" />}
        actions={
          <button type="button" onClick={() => router.push("/support/tickets/new")} className="btn btn-primary">
            <Plus className="h-4 w-4" /> New Ticket
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="panel p-5">
            <p className="text-xs text-muted-foreground">{card.label}</p>
            <p className="num mt-2 text-2xl font-bold tracking-[-0.03em]">{card.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by subject or ticket number…"
              className="field pl-10"
            />
          </div>
          <div className="flex gap-2">
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="field sm:w-40">
              <option value="">All statuses</option>
              <option value="open">Open</option>
              <option value="new">New</option>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(1); }} className="field sm:w-40">
              <option value="">All priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>

        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th className="hidden md:table-cell">Category</th>
                  <th className="hidden lg:table-cell">Priority</th>
                  <th className="hidden xl:table-cell">Assignee</th>
                  <th className="hidden lg:table-cell">Created</th>
                  <th>Status</th>
                  <th className="text-right">Open</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <span className="num block text-[11px] font-medium text-primary">{ticket.ticket_number}</span>
                      <span className="block max-w-[280px] truncate font-medium">{ticket.subject}</span>
                    </td>
                    <td className="hidden md:table-cell text-muted-foreground">{ticket.category || "—"}</td>
                    <td className="hidden lg:table-cell"><StatusBadge status={ticket.priority} variant={ticket.priority === "critical" ? "danger" : ticket.priority === "high" ? "warning" : ticket.priority === "low" ? "muted" : "info"} /></td>
                    <td className="hidden xl:table-cell text-muted-foreground">{ticket.assignee_id ? `#${ticket.assignee_id}` : "Unassigned"}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{fmtDate(ticket.created_at)}</td>
                    <td><StatusBadge status={ticket.status} variant={ticket.status === "resolved" ? "success" : ticket.status === "open" || ticket.status === "new" ? "info" : ticket.status === "closed" ? "muted" : "warning"} /></td>
                    <td className="text-right">
                      <button type="button" onClick={() => router.push(`/support/tickets/${ticket.id}`)} aria-label={`Open ${ticket.ticket_number}`} className="btn btn-ghost h-8 w-8 px-0">
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {tickets.length === 0 && (
                  <tr><td colSpan={7} className="py-12 text-center text-sm text-muted-foreground">No tickets match these filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> Showing {tickets.length} of {total} tickets
          </p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn btn-secondary h-8 w-8 px-0">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="num text-xs text-muted-foreground">{page} / {pages}</span>
            <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))} className="btn btn-secondary h-8 w-8 px-0">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
