"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import {
  ScrollText,
  Search,
  Download,
  Eye,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertCircle,
  X,
} from "lucide-react";

interface AuditLogItem {
  id: number;
  user_id: number;
  action: string;
  entity: string;
  entity_id: number | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  ip: string | null;
  timestamp: string;
}

const PER_PAGE = 25;

function fmtDate(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function actionVariant(action: string): "success" | "warning" | "danger" | "info" {
  const value = action.toLowerCase();
  if (/(delete|remove|fail)/.test(value)) return "danger";
  if (/(export|update|change)/.test(value)) return "warning";
  if (/(login|create|backup)/.test(value)) return "success";
  return "info";
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [selected, setSelected] = useState<AuditLogItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    apiGet<{ items: AuditLogItem[]; total: number; page: number; pages: number }>(
      "/admin/audit-logs",
      {
        page: String(page),
        per_page: String(PER_PAGE),
        ...(search ? { search } : {}),
      }
    )
      .then((res) => {
        setLogs(res.items || []);
        setTotal(res.total || 0);
        setPage(res.page || page);
        setPages(res.pages || 1);
      })
      .catch(() => setError("Could not load audit logs. Please try again."))
      .finally(() => setLoading(false));
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id: number) => {
    setDetailLoading(true);
    try {
      const res = await apiGet<{ data: AuditLogItem }>(`/admin/audit-logs/${id}`);
      setSelected(res.data);
    } catch {
      setError("Could not load this audit log entry.");
    } finally {
      setDetailLoading(false);
    }
  };

  const exportCsv = () => {
    const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const rows = [
      ["ID", "Timestamp", "User ID", "Action", "Entity", "Entity ID", "IP"].map(escape).join(","),
      ...logs.map((log) =>
        [log.id, log.timestamp, log.user_id, log.action, log.entity, log.entity_id, log.ip]
          .map(escape)
          .join(",")
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-logs-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="System activities and security events recorded for your company."
        icon={<ScrollText className="h-6 w-6 text-primary" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Audit Logs" },
        ]}
        actions={
          <button type="button" onClick={exportCsv} disabled={logs.length === 0} className="btn btn-secondary">
            <Download className="h-4 w-4" /> Export page
          </button>
        }
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4" /> {error}
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search by entity…"
              className="field pl-10"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton variant="table" rows={8} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action</th>
                  <th className="hidden md:table-cell">Entity</th>
                  <th className="hidden lg:table-cell">Details</th>
                  <th className="hidden xl:table-cell">IP</th>
                  <th className="text-right">Open</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0" /> {fmtDate(log.timestamp)}
                      </span>
                    </td>
                    <td><StatusBadge status={log.action} variant={actionVariant(log.action)} /></td>
                    <td className="hidden md:table-cell text-muted-foreground">
                      {log.entity}{log.entity_id ? ` #${log.entity_id}` : ""}
                    </td>
                    <td className="hidden lg:table-cell max-w-[280px] truncate text-muted-foreground">
                      {log.new_values ? JSON.stringify(log.new_values) : "—"}
                    </td>
                    <td className="hidden xl:table-cell num text-muted-foreground">{log.ip || "—"}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(log.id)}
                        aria-label={`View log ${log.id}`}
                        className="btn btn-ghost h-8 w-8 px-0"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {logs.length === 0 && (
                  <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground">
                    {search ? "No audit logs match this search." : "No audit logs recorded yet."}
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {logs.length} of {total} events</p>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => setPage((p) => Math.max(1, p - 1))} className="btn btn-secondary h-8 w-8 px-0">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="num text-xs text-muted-foreground">{page} / {pages}</span>
            <button type="button" aria-label="Next page" disabled={page >= pages || loading} onClick={() => setPage((p) => Math.min(pages, p + 1))} className="btn btn-secondary h-8 w-8 px-0">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {(selected || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Audit log details">
          <div className="panel w-full max-w-lg p-6">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold">Log #{selected?.id ?? "—"}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{fmtDate(selected?.timestamp)}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="btn btn-ghost h-8 w-8 px-0">
                <X className="h-4 w-4" />
              </button>
            </div>
            {detailLoading ? (
              <LoadingSkeleton variant="detail" rows={4} />
            ) : selected ? (
              <dl className="space-y-3 text-sm">
                {[
                  ["Action", selected.action],
                  ["Entity", `${selected.entity}${selected.entity_id ? ` #${selected.entity_id}` : ""}`],
                  ["User ID", String(selected.user_id)],
                  ["IP address", selected.ip || "—"],
                  ["Previous values", selected.old_values ? JSON.stringify(selected.old_values, null, 2) : "—"],
                  ["New values", selected.new_values ? JSON.stringify(selected.new_values, null, 2) : "—"],
                ].map(([label, value]) => (
                  <div key={label} className="grid grid-cols-[130px_1fr] gap-3 border-b border-border pb-2 last:border-0">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="break-words font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
