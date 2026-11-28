"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { TrendingUp, Users, Target, Award, Star } from "lucide-react";

interface Review { id: number; employee_id: number; period: string | null; rating: number | null; status: string; created_at: string | null; }
interface Kpi { id: number; name: string; status: string; }
interface Employee { id: number; full_name: string | null; }
interface Page<T> { items: T[]; total: number; }

const quickLinks = [
  { label: "KPI Management", href: "/hr/performance/kpis", icon: <Target className="h-5 w-5" /> },
  { label: "Performance Reviews", href: "/hr/performance/reviews", icon: <TrendingUp className="h-5 w-5" /> },
  { label: "Appraisals", href: "/hr/performance/appraisals", icon: <Award className="h-5 w-5" /> },
];

export default function PerformancePage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [kpis, setKpis] = useState<Kpi[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [totalReviews, setTotalReviews] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [reviewRes, kpiRes, employeeRes] = await Promise.all([
          apiGet<Page<Review>>("/hr/performance-reviews?per_page=100"),
          apiGet<Page<Kpi>>("/hr/kpis?per_page=100"),
          apiGet<Page<Employee>>("/hr/employees?per_page=100"),
        ]);
        if (!active) return;
        setReviews(reviewRes.items || []);
        setTotalReviews(reviewRes.total || 0);
        setKpis(kpiRes.items || []);
        setEmployees(employeeRes.items || []);
      } catch {
        if (active) setError("Could not load performance data.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const nameOf = (id: number) => employees.find((e) => e.id === id)?.full_name || `Employee #${id}`;
  const rated = reviews.filter((r) => typeof r.rating === "number");
  const avg = rated.length ? (rated.reduce((n, r) => n + (r.rating || 0), 0) / rated.length).toFixed(1) : "—";
  const buckets = [5, 4, 3, 2, 1].map((score) => ({ score, count: reviews.filter((r) => Math.round(r.rating || 0) === score).length }));
  const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Performance Management"
        description="Performance reviews and KPIs recorded in the system."
        icon={<TrendingUp className="h-6 w-6 text-primary" />}
      />
      {loading ? <LoadingSkeleton variant="cards" /> : error ? (
        <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Total reviews</p><p className="num mt-2 text-2xl font-bold">{totalReviews}</p></div>
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Completed (loaded)</p><p className="num mt-2 text-2xl font-bold text-success">{reviews.filter((r) => r.status === "completed").length}</p></div>
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Active KPIs</p><p className="num mt-2 text-2xl font-bold">{kpis.filter((k) => k.status === "active").length}</p></div>
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Average rating (rated reviews)</p><p className="num mt-2 text-2xl font-bold">{avg}</p></div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="panel p-6">
              <h3 className="mb-4 text-sm font-semibold">Review rating distribution (loaded reviews)</h3>
              <div className="space-y-3">
                {buckets.map((b) => (
                  <div key={b.score}>
                    <div className="mb-1 flex items-center justify-between text-sm"><span className="text-muted-foreground">{b.score} / 5</span><span className="num font-medium">{b.count}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(b.count / maxBucket) * 100}%` }} /></div>
                  </div>
                ))}
                {reviews.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No reviews recorded yet.</p>}
              </div>
            </div>
            <div className="panel p-6">
              <h3 className="mb-4 text-sm font-semibold">Quick actions</h3>
              <div className="space-y-3">
                {quickLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="flex items-center gap-4 rounded-xl bg-muted p-4 transition-colors hover:bg-muted/80">
                    <span className="rounded-xl bg-primary/10 p-3 text-primary">{link.icon}</span>
                    <span className="text-sm font-semibold">{link.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="panel overflow-hidden">
            <div className="border-b border-border p-4"><h3 className="text-sm font-semibold">Latest reviews</h3></div>
            <div className="divide-y divide-border">
              {reviews.slice(0, 8).map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-4 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"><Star className="h-4 w-4" /></div>
                    <div><p className="text-sm font-medium">{nameOf(r.employee_id)}</p><p className="text-xs text-muted-foreground">{r.period || "No period"} · {r.status}</p></div>
                  </div>
                  <span className="num text-sm text-muted-foreground">{r.rating === null ? "—" : `${r.rating}/5`}</span>
                </div>
              ))}
              {reviews.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No performance reviews found.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
