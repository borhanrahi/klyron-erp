"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import { PageHeader } from "@/components/common/PageHeader";
import { KPICard } from "@/components/common/KPICard";
import {
  ArrowUpRight, AlertCircle, Receipt, Package, DollarSign, Users,
  ShoppingCart, Download, ArrowRight,
} from "lucide-react";

interface DashboardData {
  revenue: { total: number; pending: number; expenses: number; profit: number };
  customers: { total: number; new_this_month: number };
  orders: { total: number; pending: number };
  leads: { total: number; active: number };
  deals: { total: number; won: number };
  pos_today: number;
  tickets: { open: number };
  employees: number;
  recent_invoices: { id: number; invoice_number: string; total: number; status: string; created_at: string }[];
  recent_orders: { id: number; order_number: string; total: number; status: string; created_at: string }[];
}

function formatCurrency(value: number): string {
  return `$${Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatNumber(value: number): string {
  return Number(value || 0).toLocaleString("en-US");
}

function statusClass(status: string) {
  const map: Record<string, string> = {
    paid: "badge-success", confirmed: "badge-success", completed: "badge-success",
    pending: "badge-warning", overdue: "badge-danger", cancelled: "badge-danger",
    draft: "badge-neutral",
  };
  return map[status] || "badge-neutral";
}

function Skeleton({ className }: { className?: string }) {
  return <div className={`skeleton ${className ?? ""}`} />;
}

function FinancialBar({ label, value, max, tone }: { label: string; value: number; max: number; tone: string }) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div className="grid grid-cols-[minmax(120px,1fr)_minmax(0,2fr)_auto] items-center gap-4 py-2.5">
      <span className="text-[12px] text-muted-foreground">{label}</span>
      <span className="h-1.5 overflow-hidden rounded-full bg-muted">
        <span className={`block h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </span>
      <span className="num text-right text-[12px] font-semibold">{formatCurrency(value)}</span>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiGet<{ data: DashboardData }>("/dashboard/executive");
        if (!cancelled) setData(res.data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "The dashboard could not be loaded.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  function exportCsv() {
    if (!data) return;
    const rows = [
      ["Type", "Reference", "Amount", "Status", "Date"],
      ...data.recent_invoices.map((inv) => ["Invoice", inv.invoice_number, inv.total, inv.status, inv.created_at]),
      ...data.recent_orders.map((ord) => ["Order", ord.order_number, ord.total, ord.status, ord.created_at]),
    ];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "klyron-recent-activity.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const header = (
    <PageHeader
      title="Overview"
      description="A live view of revenue, orders and operations across the business."
      icon={<DollarSign className="h-6 w-6" />}
      actions={
        <button type="button" onClick={exportCsv} className="btn btn-secondary" disabled={!data}>
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      }
    />
  );

  if (error) {
    return (
      <>
        {header}
        <div className="panel flex flex-col items-center gap-3 px-6 py-16 text-center">
          <AlertCircle className="h-8 w-8 text-danger" />
          <p className="text-[15px] font-semibold">Dashboard unavailable</p>
          <p className="max-w-md text-[13px] text-muted-foreground">{error}</p>
        </div>
      </>
    );
  }

  if (loading || !data) {
    return (
      <>
        {header}
        <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[132px]" />)}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
          <Skeleton className="h-64 xl:col-span-2" />
          <Skeleton className="h-64" />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </>
    );
  }

  const maxFinancial = Math.max(data.revenue.total, data.revenue.expenses, Math.abs(data.revenue.profit), data.revenue.pending, 1);

  return (
    <>
      {header}

      <div className="grid grid-cols-1 gap-4 xs:grid-cols-2 xl:grid-cols-4">
        <KPICard label="Total revenue" value={formatCurrency(data.revenue.total)} icon={<DollarSign className="h-4 w-4" />} color="primary" />
        <KPICard
          label="Customers"
          value={formatNumber(data.customers.total)}
          change={`${formatNumber(data.customers.new_this_month)} new this month`}
          changeType="up"
          icon={<Users className="h-4 w-4" />}
          color="success"
        />
        <KPICard
          label="Pending orders"
          value={formatNumber(data.orders.pending)}
          change={`${formatNumber(data.orders.total)} total orders`}
          icon={<ShoppingCart className="h-4 w-4" />}
          color="warning"
        />
        <KPICard label="Open tickets" value={formatNumber(data.tickets.open)} icon={<AlertCircle className="h-4 w-4" />} color="danger" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="panel p-6 xl:col-span-2">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Financial position</h2>
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">All time</span>
          </div>
          <div className="divide-y divide-border">
            <FinancialBar label="Revenue" value={data.revenue.total} max={maxFinancial} tone="bg-primary" />
            <FinancialBar label="Expenses" value={data.revenue.expenses} max={maxFinancial} tone="bg-accent" />
            <FinancialBar label="Net profit" value={data.revenue.profit} max={maxFinancial} tone={data.revenue.profit >= 0 ? "bg-success" : "bg-danger"} />
            <FinancialBar label="Awaiting payment" value={data.revenue.pending} max={maxFinancial} tone="bg-warning" />
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="mb-5 text-[15px] font-semibold tracking-[-0.01em]">Today at a glance</h2>
          <dl className="divide-y divide-border">
            {[
              ["Point of sale", formatCurrency(data.pos_today)],
              ["Active leads", `${formatNumber(data.leads.active)} of ${formatNumber(data.leads.total)}`],
              ["Deals won", `${formatNumber(data.deals.won)} of ${formatNumber(data.deals.total)}`],
              ["Employees", formatNumber(data.employees)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-4 py-3">
                <dt className="text-[12px] text-muted-foreground">{label}</dt>
                <dd className="num text-[13px] font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <Link href="/reports" className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:text-primary-hover">
            All reports <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
              <Receipt className="h-4 w-4 text-muted-foreground" /> Recent invoices
            </h2>
            <Link href="/finance/invoices" aria-label="View all invoices" className="btn btn-ghost h-8 w-8 px-0">
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Invoice</th><th className="num text-right">Amount</th><th>Status</th><th className="num text-right">Date</th></tr>
            </thead>
            <tbody>
              {data.recent_invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="font-medium">{inv.invoice_number}</td>
                  <td className="num text-right font-medium">{formatCurrency(inv.total)}</td>
                  <td><span className={`badge ${statusClass(inv.status)}`}>{inv.status}</span></td>
                  <td className="num text-right text-muted-foreground">{new Date(inv.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {data.recent_invoices.length === 0 && (
                <tr><td colSpan={4} className="py-10 text-center text-muted-foreground">No invoices recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </section>

        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em]">
              <Package className="h-4 w-4 text-muted-foreground" /> Recent orders
            </h2>
            <Link href="/sales/orders" aria-label="View all orders" className="btn btn-ghost h-8 w-8 px-0">
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Order</th><th className="num text-right">Total</th><th>Status</th><th className="num text-right">Date</th></tr>
            </thead>
            <tbody>
              {data.recent_orders.map((ord) => (
                <tr key={ord.id}>
                  <td className="font-medium">{ord.order_number}</td>
                  <td className="num text-right font-medium">{formatCurrency(ord.total)}</td>
                  <td><span className={`badge ${statusClass(ord.status)}`}>{ord.status}</span></td>
                  <td className="num text-right text-muted-foreground">{new Date(ord.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {data.recent_orders.length === 0 && (
                <tr><td colSpan={4} className="py-10 text-center text-muted-foreground">No orders recorded yet.</td></tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
