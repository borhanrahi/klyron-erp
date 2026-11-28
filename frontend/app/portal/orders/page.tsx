"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { ShoppingCart, Search, ChevronLeft, ChevronRight } from "lucide-react";

type Variant = "success" | "warning" | "danger" | "info" | "primary" | "muted";

const STATUS_VARIANTS: Record<string, Variant> = {
  draft: "muted",
  confirmed: "success",
  processing: "info",
  shipped: "info",
  delivered: "success",
  cancelled: "danger",
  pending: "warning",
  completed: "success",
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

interface OrderRow {
  id: number;
  order_number: string;
  date: string;
  status: string;
  total: number;
  delivery_date?: string | null;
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

export default function PortalOrdersPage() {
  const [rows, setRows] = useState<OrderRow[]>([]);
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

    apiGet<Paged<OrderRow>>("/portal/orders", params)
      .then((res) => {
        if (!active) return;
        setRows(Array.isArray(res.items) ? res.items : []);
        setTotal(res.total || 0);
        setPages(res.pages || 0);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Unable to load orders");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [page, search, reload]);

  const header = (
    <PageHeader
      title="Orders"
      description="Sales orders on your account and their current status."
      icon={<ShoppingCart className="h-6 w-6 text-primary" />}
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
              placeholder="Search by order number..."
              aria-label="Search orders"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">{total} order{total === 1 ? "" : "s"} found</p>
        </div>

        {error ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-danger">Could not load orders</p>
            <p className="mt-1 text-xs text-muted-foreground">{error}</p>
            <button type="button" className="btn btn-secondary mt-4" onClick={() => setReload((n) => n + 1)}>Retry</button>
          </div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <ShoppingCart className="mx-auto mb-3 h-12 w-12 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {search ? "No orders match your search." : "No orders found for your account."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col" className="hidden md:table-cell">Date</th>
                  <th scope="col" className="hidden lg:table-cell">Items</th>
                  <th scope="col" className="hidden lg:table-cell">Delivery date</th>
                  <th scope="col" className="text-right">Total</th>
                  <th scope="col" className="text-right">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((order) => (
                  <tr key={order.id}>
                    <td className="font-medium text-primary">{order.order_number || `#${order.id}`}</td>
                    <td className="hidden md:table-cell text-muted-foreground">{formatDate(order.date)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{Array.isArray(order.items) ? order.items.length : 0} item{Array.isArray(order.items) && order.items.length === 1 ? "" : "s"}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{formatDate(order.delivery_date)}</td>
                    <td className="num text-right font-semibold">{formatMoney(order.total)}</td>
                    <td className="text-right"><StatusBadge status={order.status || "draft"} variant={variantFor(order.status)} /></td>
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
