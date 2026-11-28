"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { KPICard } from "@/components/common/KPICard";
import { apiGet } from "@/lib/api";
import {
  CreditCard, Search, ChevronLeft, ChevronRight,
  DollarSign, Clock, CheckCircle, ExternalLink,
} from "lucide-react";

type Variant = "success" | "warning" | "danger" | "info" | "primary" | "muted";

const STATUS_VARIANTS: Record<string, Variant> = {
  paid: "success",
  completed: "success",
  succeeded: "success",
  pending: "warning",
  processing: "info",
  failed: "danger",
  cancelled: "danger",
  refunded: "muted",
};

function variantFor(status?: string | null): Variant {
  return STATUS_VARIANTS[(status || "").toLowerCase()] || "info";
}

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatMoney(value: number, currency?: string | null): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(value || 0);
}

interface PaymentRow {
  id: number;
  gateway?: string | null;
  amount: number;
  currency: string;
  status: string;
  paid_at?: string | null;
  created_at: string;
  receipt_url?: string | null;
  [key: string]: unknown;
}

interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

const PER_PAGE = 25;

export default function PortalPaymentsPage() {
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;

    apiGet<Paged<PaymentRow>>("/portal/payments", params)
      .then((res) => {
        if (!active) return;
        setRows(Array.isArray(res.items) ? res.items : []);
        setTotal(res.total || 0);
        setPages(res.pages || 0);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Unable to load payments");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [page, search, reload]);

  const isPaid = (status?: string) => ["paid", "completed", "succeeded"].includes((status || "").toLowerCase());
  const paid = rows.filter((row) => isPaid(row.status))
    .reduce((sum, row) => sum + (row.amount || 0), 0);
  const pending = rows.filter((row) => (row.status || "").toLowerCase() === "pending")
    .reduce((sum, row) => sum + (row.amount || 0), 0);
  const pageTotal = rows.reduce((sum, row) => sum + (row.amount || 0), 0);

  const header = (
    <PageHeader
      title="Payments"
      description="Payment records on your account, including gateways and receipts."
      icon={<CreditCard className="h-6 w-6 text-primary" />}
    />
  );

  if (loading) {
    return <>{header}<LoadingSkeleton variant="table" rows={6} /></>;
  }

  return (
    <>
      {header}

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KPICard label="Paid (this page)" value={formatMoney(paid)} icon={<CheckCircle className="h-5 w-5" />} color="success" />
        <KPICard label="Pending (this page)" value={formatMoney(pending)} icon={<Clock className="h-5 w-5" />} color="warning" />
        <KPICard label="Total (this page)" value={formatMoney(pageTotal)} icon={<DollarSign className="h-5 w-5" />} color="primary" />
      </div>

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              className="field pl-9"
              placeholder="Search by gateway or status..."
              aria-label="Search payments"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">{total} payment{total === 1 ? "" : "s"} found</p>
        </div>

        {error ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-danger">Could not load payments</p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <button type="button" className="btn btn-secondary mt-4" onClick={() => setReload((n) => n + 1)}>Retry</button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard className="mx-auto mb-3 h-12 w-12 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {search ? "No payments match your search." : "No payments found for your account."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Payment</th>
                  <th scope="col" className="hidden md:table-cell">Date</th>
                  <th scope="col" className="hidden lg:table-cell">Gateway</th>
                  <th scope="col" className="text-right">Amount</th>
                  <th scope="col" className="text-right">Status</th>
                  <th scope="col" className="hidden lg:table-cell text-right">Receipt</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((payment) => (
                  <tr key={payment.id}>
                    <td className="font-medium text-primary">#{payment.id}</td>
                    <td className="hidden md:table-cell text-muted-foreground">{formatDate(payment.paid_at || payment.created_at)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{payment.gateway || "—"}</td>
                    <td className="num text-right font-semibold">{formatMoney(payment.amount, payment.currency)}</td>
                    <td className="text-right"><StatusBadge status={payment.status || "pending"} variant={variantFor(payment.status)} /></td>
                    <td className="hidden lg:table-cell text-right">
                      {payment.receipt_url ? (
                        <a href={payment.receipt_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                          <ExternalLink className="h-3 w-3" /> View
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            {total === 0 ? "No results" : `Showing ${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, total)} of ${total}`}
          </p>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs text-muted-foreground">Page {page} of {Math.max(1, pages)}</span>
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" aria-label="Next page" disabled={page >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))}>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
