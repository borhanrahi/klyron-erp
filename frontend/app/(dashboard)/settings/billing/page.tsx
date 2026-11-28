"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { CreditCard, Download, Receipt, Check, ArrowRight, Users, HardDrive, GitBranch, X } from "lucide-react";

interface Subscription {
  id: number;
  plan_id: number | null;
  status: string;
  started_at: string | null;
  expires_at: string | null;
  auto_renew: boolean;
}
interface Plan {
  id: number;
  name: string;
  price_monthly: number;
  price_yearly: number;
  max_users: number;
  max_branches: number;
  max_storage: number;
  features_json: Record<string, unknown>;
  is_active: boolean;
}
interface Payment {
  id: number;
  subscription_id: number | null;
  gateway: string | null;
  amount: number;
  currency: string;
  status: string;
  paid_at: string | null;
  receipt_url: string | null;
  created_at: string;
}
interface Page<T> { items: T[]; total: number; }
interface Response<T> { data: T }

const fmt = (v?: string | null) => v ? new Date(v).toLocaleDateString() : "—";
const money = (v: number, currency = "USD") => v.toLocaleString(undefined, { style: "currency", currency, maximumFractionDigits: 2 });
const variant = (s: string) => s === "active" ? "success" : s === "cancelled" || s === "expired" ? "danger" : "warning";

export default function BillingPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [employeeTotal, setEmployeeTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPlans, setShowPlans] = useState(false);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true); setError("");
    try {
      const [subRes, planRes, payRes, empRes] = await Promise.all([
        apiGet<Page<Subscription>>("/subscriptions/?per_page=25"),
        apiGet<Page<Plan>>("/subscriptions/plans?per_page=100"),
        apiGet<Page<Payment>>("/subscriptions/payments/list?per_page=25"),
        apiGet<Page<unknown>>("/hr/employees?per_page=1"),
      ]);
      setSubscriptions(subRes.items || []); setPlans(planRes.items || []); setPayments(payRes.items || []); setEmployeeTotal(empRes.total ?? null);
    } catch { setError("Could not load billing data."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const subscription = subscriptions.find((s) => s.status === "active") || subscriptions[0] || null;
  const plan = plans.find((p) => p.id === subscription?.plan_id) || null;
  const latestPayment = payments[0] || null;
  const features = plan ? Object.entries(plan.features_json || {}).filter(([, v]) => typeof v === "string" || typeof v === "number" || typeof v === "boolean") : [];

  async function switchPlan(planId: number) {
    if (!subscription) return;
    setSaving(true); setError("");
    try { await apiPut(`/subscriptions/${subscription.id}`, { plan_id: planId }); setShowPlans(false); await load(); }
    catch { setError("Could not change the plan."); }
    finally { setSaving(false); }
  }

  async function cancel() {
    if (!subscription || !window.confirm("Cancel this subscription?")) return;
    setSaving(true); setError("");
    try { await apiPut(`/subscriptions/${subscription.id}`, { status: "cancelled", auto_renew: false }); await load(); }
    catch { setError("Could not cancel the subscription."); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Subscription"
        description="Subscription, plan and payment records."
        breadcrumbs={[{ label: "Settings", href: "/settings" }, { label: "Billing" }]}
        icon={<CreditCard className="h-6 w-6 text-primary" />}
      />

      {loading ? <LoadingSkeleton variant="page" /> : error ? (
        <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>
      ) : (
        <>
          <div className="panel p-6">
            {subscription ? (
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="mb-2 flex items-center gap-3"><h3 className="text-xl font-bold">{plan?.name || `Plan #${subscription.plan_id ?? "—"}`}</h3><StatusBadge status={subscription.status} variant={variant(subscription.status)} /></div>
                  <p className="num text-3xl font-bold">{plan ? money(plan.price_monthly) : "—"}<span className="text-sm font-normal text-muted-foreground">/month</span></p>
                  <p className="mt-1 text-sm text-muted-foreground">Started: {fmt(subscription.started_at)} · Expires: {fmt(subscription.expires_at)}</p>
                  <p className="text-sm text-muted-foreground">Auto-renew: {subscription.auto_renew ? "On" : "Off"}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowPlans((v) => !v)}>Change Plan</button>
                  {subscription.status !== "cancelled" && <button type="button" className="btn btn-danger" disabled={saving} onClick={() => void cancel()}>Cancel</button>}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center"><p className="text-sm text-muted-foreground">No subscription is recorded for this workspace.</p></div>
            )}
          </div>

          {showPlans && plans.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-3">
              {plans.filter((p) => p.is_active).map((p) => (
                <div key={p.id} className={`panel p-6 ${p.id === subscription?.plan_id ? "border-primary" : ""}`}>
                  <h4 className="text-lg font-bold">{p.name}</h4><p className="num mt-1 text-2xl font-bold">{money(p.price_monthly)}<span className="text-sm font-normal text-muted-foreground">/month</span></p>
                  <ul className="mt-4 mb-6 space-y-2">{features.length > 0 ? features.map(([k, v]) => <li key={k} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-success" />{k}: {String(v)}</li>) : <li className="text-sm text-muted-foreground">No features listed</li>}</ul>
                  <button type="button" className="btn btn-primary w-full" disabled={saving || p.id === subscription?.plan_id} onClick={() => void switchPlan(p.id)}>{p.id === subscription?.plan_id ? "Current plan" : "Switch plan"} <ArrowRight className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="panel p-5"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">Employees</p><Users className="h-4 w-4 text-muted-foreground" /></div><p className="num mt-2 text-2xl font-bold">{employeeTotal ?? "—"}<span className="text-sm font-normal text-muted-foreground"> / {plan?.max_users ?? "—"}</span></p><p className="mt-1 text-xs text-muted-foreground">Plan user allowance</p></div>
            <div className="panel p-5"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">Branch allowance</p><GitBranch className="h-4 w-4 text-muted-foreground" /></div><p className="num mt-2 text-2xl font-bold">{plan?.max_branches ?? "—"}</p><p className="mt-1 text-xs text-muted-foreground">From current plan</p></div>
            <div className="panel p-5"><div className="flex items-center justify-between"><p className="text-xs text-muted-foreground">Storage allowance</p><HardDrive className="h-4 w-4 text-muted-foreground" /></div><p className="num mt-2 text-2xl font-bold">{plan ? `${plan.max_storage} MB` : "—"}</p><p className="mt-1 text-xs text-muted-foreground">From current plan</p></div>
          </div>

          <div className="panel p-6">
            <h3 className="mb-4 text-lg font-semibold">Payment method</h3>
            {latestPayment ? (
              <div className="flex items-center justify-between gap-4 rounded-xl bg-muted/50 p-4">
                <div className="flex items-center gap-4"><span className="flex h-8 w-12 items-center justify-center rounded bg-primary/20 text-primary"><CreditCard className="h-5 w-5" /></span><div><p className="text-sm font-medium">{latestPayment.gateway || "Gateway not recorded"}</p><p className="text-xs text-muted-foreground">Last payment: {money(latestPayment.amount, latestPayment.currency)} on {fmt(latestPayment.paid_at || latestPayment.created_at)}</p></div></div>
                {latestPayment.receipt_url && <a href={latestPayment.receipt_url} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">Receipt <Download className="h-4 w-4" /></a>}
              </div>
            ) : <p className="text-sm text-muted-foreground">No payment records found.</p>}
          </div>

          <div className="panel overflow-hidden">
            <div className="border-b border-border p-6"><h3 className="text-lg font-semibold">Payment history</h3></div>
            <div className="overflow-x-auto"><table className="data-table">
              <thead><tr><th>Payment</th><th className="hidden md:table-cell">Date</th><th className="hidden lg:table-cell">Gateway</th><th>Amount</th><th>Status</th><th className="text-right">Receipt</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td><span className="num font-medium">#{p.id}</span><span className="block text-xs text-muted-foreground">Subscription {p.subscription_id ? `#${p.subscription_id}` : "—"}</span></td>
                    <td className="hidden md:table-cell text-muted-foreground">{fmt(p.paid_at || p.created_at)}</td>
                    <td className="hidden lg:table-cell text-muted-foreground">{p.gateway || "—"}</td>
                    <td className="num font-medium">{money(p.amount, p.currency)}</td>
                    <td><StatusBadge status={p.status} variant={p.status === "paid" ? "success" : p.status === "failed" ? "danger" : "warning"} /></td>
                    <td className="text-right">{p.receipt_url ? <a href={p.receipt_url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost h-8 w-8 px-0" aria-label="Download receipt"><Download className="h-4 w-4" /></a> : <span className="text-xs text-muted-foreground">—</span>}</td>
                  </tr>
                ))}
                {payments.length === 0 && <tr><td colSpan={6} className="py-12 text-center text-sm text-muted-foreground"><Receipt className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />No payments recorded.</td></tr>}
              </tbody>
            </table></div>
          </div>
        </>
      )}
    </div>
  );
}
