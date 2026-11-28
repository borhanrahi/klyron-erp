"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/common/PageHeader";
import { KPICard } from "@/components/common/KPICard";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import {
  Users, UserCheck, CalendarOff, Clock, UserPlus, ClipboardCheck,
  TrendingUp, ArrowRight, Briefcase, DollarSign, GraduationCap, AlertTriangle,
} from "lucide-react";
import { RequirePermission } from "@/components/common/RequirePermission";

interface DashboardData {
  total_employees: number;
  active_employees: number;
  on_leave: number;
  today_attendance: number;
  pending_approvals: number;
  new_hires: number;
  resignations: number;
}
interface Employee { id: number; department_name: string | null; }
interface Leave { id: number; employee_name: string | null; start_date: string; end_date: string; status: string; days: number; }
interface Holiday { id: number; name: string; date: string; }
interface Page<T> { items: T[]; }

const quickLinks = [
  { label: "Employee Directory", href: "/hr/employees", icon: <Users className="h-5 w-5" /> },
  { label: "Attendance", href: "/hr/attendance", icon: <Clock className="h-5 w-5" /> },
  { label: "Leave Requests", href: "/hr/leaves", icon: <CalendarOff className="h-5 w-5" /> },
  { label: "Payroll", href: "/hr/payroll", icon: <DollarSign className="h-5 w-5" /> },
  { label: "Recruitment", href: "/hr/recruitment", icon: <Briefcase className="h-5 w-5" /> },
  { label: "Training", href: "/hr/training", icon: <GraduationCap className="h-5 w-5" /> },
  { label: "Performance", href: "/hr/performance", icon: <TrendingUp className="h-5 w-5" /> },
  { label: "Reports", href: "/hr/reports", icon: <AlertTriangle className="h-5 w-5" /> },
];

const fmt = (v: string) => new Date(v).toLocaleDateString();
const zero: DashboardData = { total_employees: 0, active_employees: 0, on_leave: 0, today_attendance: 0, pending_approvals: 0, new_hires: 0, resignations: 0 };

export default function HRDashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardData>(zero);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const [dash, emps, lev, hol] = await Promise.all([
          apiGet<{ data: DashboardData }>("/hr/dashboard"),
          apiGet<Page<Employee>>("/hr/employees?per_page=100"),
          apiGet<Page<Leave>>("/hr/leaves?per_page=5"),
          apiGet<Page<Holiday>>("/hr/holidays?per_page=5"),
        ]);
        if (!active) return;
        setDashboard(dash.data || zero); setEmployees(emps.items || []); setLeaves(lev.items || []); setHolidays(hol.items || []);
      } catch { if (active) setError("Could not load HR dashboard data."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const departments = Object.entries(employees.reduce<Record<string, number>>((acc, e) => {
    const key = e.department_name || "Unassigned";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {})).sort((a, b) => b[1] - a[1]);
  const maxDept = Math.max(1, ...departments.map((d) => d[1]));

  if (loading) return <LoadingSkeleton variant="page" />;

  const kpis = [
    { label: "Total employees", value: String(dashboard.total_employees), change: "All time", changeType: "up" as const, icon: <Users className="h-5 w-5" />, color: "primary" as const },
    { label: "Active employees", value: String(dashboard.active_employees), change: "Currently active", changeType: "up" as const, icon: <UserCheck className="h-5 w-5" />, color: "success" as const },
    { label: "Approved leave", value: String(dashboard.on_leave), change: "Recorded as approved", changeType: "up" as const, icon: <CalendarOff className="h-5 w-5" />, color: "warning" as const },
    { label: "Attendance today", value: String(dashboard.today_attendance), change: "Records today", changeType: "up" as const, icon: <Clock className="h-5 w-5" />, color: "accent" as const },
    { label: "New hires", value: String(dashboard.new_hires), change: "Joining today", changeType: "up" as const, icon: <UserPlus className="h-5 w-5" />, color: "success" as const },
    { label: "Pending approvals", value: String(dashboard.pending_approvals), change: "Leave requests pending", changeType: dashboard.pending_approvals > 0 ? "down" as const : "up" as const, icon: <ClipboardCheck className="h-5 w-5" />, color: "warning" as const },
  ];

  return (
    <RequirePermission module="hr.employees">
      <div className="space-y-6">
        <PageHeader title="HR Dashboard" description="Overview of workforce data recorded in the system." icon={<Users className="h-6 w-6 text-primary" />} />
        {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {kpis.map((kpi) => <KPICard key={kpi.label} {...kpi} />)}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="panel overflow-hidden lg:col-span-2">
            <div className="flex items-center justify-between border-b border-border p-4"><h3 className="text-sm font-semibold">Recent leave requests</h3><Link href="/hr/leaves" className="flex items-center gap-1 text-xs text-primary hover:underline">View all <ArrowRight className="h-3 w-3" /></Link></div>
            <div className="divide-y divide-border">
              {leaves.map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div><p className="text-sm font-medium">{l.employee_name || `Employee #${l.id}`}</p><p className="text-xs text-muted-foreground">{fmt(l.start_date)} – {fmt(l.end_date)} · {l.days} day(s)</p></div>
                  <StatusBadge status={l.status} variant={l.status === "approved" ? "success" : l.status === "pending" ? "warning" : "muted"} />
                </div>
              ))}
              {leaves.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No leave requests recorded.</p>}
            </div>
          </div>

          <div className="space-y-6">
            <div className="panel overflow-hidden">
              <div className="border-b border-border p-4"><h3 className="text-sm font-semibold">Upcoming holidays</h3></div>
              <div className="space-y-3 p-4">
                {holidays.map((h) => <div key={h.id} className="flex items-center gap-3 rounded-xl bg-muted p-3"><span className="rounded-lg bg-primary/10 p-2 text-primary"><CalendarOff className="h-4 w-4" /></span><div><p className="text-sm font-medium">{h.name}</p><p className="text-xs text-muted-foreground">{fmt(h.date)}</p></div></div>)}
                {holidays.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No holidays recorded.</p>}
              </div>
            </div>

            <div className="panel p-6">
              <h3 className="mb-4 text-sm font-semibold">Department distribution</h3>
              <div className="space-y-3">
                {departments.map(([name, count]) => (
                  <div key={name}>
                    <div className="mb-1 flex items-center justify-between text-sm"><span className="text-muted-foreground">{name}</span><span className="num font-medium">{count}</span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(count / maxDept) * 100}%` }} /></div>
                  </div>
                ))}
                {departments.length === 0 && <p className="text-sm text-muted-foreground">No employees recorded.</p>}
              </div>
            </div>
          </div>
        </div>

        <div className="panel p-6">
          <h3 className="mb-4 text-sm font-semibold">Quick links</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {quickLinks.map((link) => (
              <Link key={link.href} href={link.href} className="flex flex-col items-center gap-2 rounded-xl bg-muted p-4 transition-colors hover:bg-muted/80 active:scale-95">
                <span className="text-primary">{link.icon}</span><span className="text-center text-xs font-medium">{link.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </RequirePermission>
  );
}
