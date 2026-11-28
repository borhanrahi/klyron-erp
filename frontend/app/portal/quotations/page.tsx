"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { FileText, Search, ChevronLeft, ChevronRight } from "lucide-react";

type Variant = "success" | "warning" | "danger" | "info" | "primary" | "muted";

const STATUS_VARIANTS: Record<string, Variant> = {
  draft: "muted",
  sent: "info",
  pending: "warning",
  accepted: "success",
  approved: "success",
  rejected: "danger",
  expired: "muted",
  cancelled: "danger",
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

function formatMoney(value?: number | null): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value || 0);
}

interface QuotationRow {
  id: number;
  quote_number: string;
  date?: string | null;
  expiry?: string | null;
  status: string;
  total: number;
  items?: unknown[];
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

export default function PortalQuotationsPage() {
  const [rows, setRows] = useState<QuotationRow[]>([]);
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

    apiGet<Paged<QuotationRow>>("/portal/quotations", params)
      .then((res) => {
        if (!active) return;
        setRows(Array.isArray(res.items) ? res.items : []);
        setTotal(res.total || 0);
        setPages(res.pages || 0);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Unable to load quotations");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [page, search, reload]);

  const header = (
    <PageHeader
      title="Quotations"
      description="Quotations prepared for your account and their validity dates."
      icon={<FileText className="h-6 w-6 text-primary" />}
    />
  );

  if (loading) {
    return <>{header}<LoadingSkeleton variant="table" rows={6} /></>;
  }

  return (
    <>
      {header}

      <div className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              className="field pl-9"
              placeholder="Search by quote number..."
              aria-label="Search quotations"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">{total} quotation{total === 1 ? "" : "s"} found</p>
        </div>

        {error ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-danger">Could not load quotations</p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <button type="button" className="btn btn-secondary mt-4" onClick={() => setReload((n) => n + 1)}>Retry</button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="mx-auto mb-3 h-12 w-12 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {search ? "No quotations match your search." : "No quotations found for your account."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Quote</th>
                  <th scope="col" className="hidden md:table-cell">Date</th>
                  <th scope="col" className="hidden lg:table-cell">Valid until</th>
                  <th scope="col" className="hidden lg:table-cell">Items</th>
                  <th scope="col" className="text-right">Total</th>
                  <th scope="col" className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((quote) => (
                  <tr key={quote.id}>
                    <td className="font-medium text-primary">{quote.quote_number || `#${quote.id}`}</td>
                    <td className="hidden md:table-cell text-muted-foreground">{formatDate(quote.date)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{formatDate(quote.expiry)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{Array.isArray(quote.items) ? quote.items.length : 0} item{Array.isArray(quote.items) && quote.items.length === 1 ? "" : "s"}</td>
                    <td className="num text-right font-semibold">{formatMoney(quote.total)}</td>
                    <td className="text-right"><StatusBadge status={quote.status || "draft"} variant={variantFor(quote.status)} /></td>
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
