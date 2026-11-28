"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { BarChart3, TrendingUp, TrendingDown, Download } from "lucide-react";

interface Attendance {
  id: number;
  employee_id: number;
  employee_name: string | null;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: string | null;
  late_minutes: number;
}
interface Leave { id: number; employee_id: number; start_date: string; end_date: string; days: number; status: string; }
interface Employee { id: number; full_name: string | null; department_name: string | null; }
interface Data<T> { data: T[] }

const monthKey = (iso: string) => iso.slice(0, 7);
const monthLabel = (key: string) => new Date(`${key}-01T00:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });
const fmtDate = (iso: string) => new Date(iso).toLocaleDateString();
const hours = (a: Attendance) => {
  if (!a.check_in || !a.check_out) return null;
  const diff = (new Date(a.check_out).getTime() - new Date(a.check_in).getTime()) / 3_600_000;
  return diff > 0 && diff < 24 ? diff : null;
};

export default function AttendanceReportsPage() {
  const [rows, setRows] = useState<Attendance[]>([]);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [month, setMonth] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const [att, emp, lev] = await Promise.all([
          apiGet<Data<Attendance>>("/hr/reports/attendance-summary"),
          apiGet<Data<Employee>>("/hr/reports/employee-list"),
          apiGet<Data<Leave>>("/hr/reports/leave-summary"),
        ]);
        if (!active) return;
        setRows(att.data || []); setEmployees(emp.data || []); setLeaves(lev.data || []);
        const keys = [...new Set((att.data || []).map((r) => monthKey(r.date)))].sort().reverse();
        setMonth(keys[0] || "");
      } catch { if (active) setError("Could not load attendance reports."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const months = useMemo(() => [...new Set(rows.map((r) => monthKey(r.date)))].sort().reverse(), [rows]);
  const selected = useMemo(() => rows.filter((r) => !month || monthKey(r.date) === month), [rows, month]);
  const nameOf = (id: number, fallback?: string | null) => employees.find((e) => e.id === id)?.full_name || fallback || `Employee #${id}`;

  const present = selected.filter((r) => r.status === "present").length;
  const absent = selected.filter((r) => r.status === "absent").length;
  const onLeave = selected.filter((r) => r.status === "leave").length;
  const logged = selected.map(hours).filter((h): h is number => h !== null);
  const avgHours = logged.length ? (logged.reduce((a, b) => a + b, 0) / logged.length).toFixed(1) : "—";
  const late = selected.filter((r) => r.late_minutes > 0);
  const rate = selected.length ? Math.round((present / selected.length) * 100) : 0;

  const departments = useMemo(() => {
    const map = new Map<string, { hours: number[]; present: number; total: number }>();
    selected.forEach((r) => {
      const dept = employees.find((e) => e.id === r.employee_id)?.department_name || "Unassigned";
      const entry = map.get(dept) || { hours: [], present: 0, total: 0 };
      entry.total += 1;
      if (r.status === "present") entry.present += 1;
      const h = hours(r); if (h !== null) entry.hours.push(h);
      map.set(dept, entry);
    });
    return [...map.entries()].map(([dept, v]) => ({
      dept,
      avg: v.hours.length ? (v.hours.reduce((a, b) => a + b, 0) / v.hours.length).toFixed(1) : "—",
      pct: v.total ? Math.round((v.present / v.total) * 100) : 0,
    })).sort((a, b) => b.pct - a.pct);
  }, [selected, employees]);

  const lateByEmployee = useMemo(() => {
    const map = new Map<number, { count: number; minutes: number }>();
    late.forEach((r) => {
      const e = map.get(r.employee_id) || { count: 0, minutes: 0 };
      e.count += 1; e.minutes += r.late_minutes; map.set(r.employee_id, e);
    });
    return [...map.entries()].map(([id, v]) => ({ id, ...v, avg: Math.round(v.minutes / v.count) })).sort((a, b) => b.count - a.count);
  }, [late]);

  const monthLeaves = leaves.filter((l) => !month || monthKey(l.start_date) === month);

  function exportCsv() {
    const header = "Employee,Date,Status,Check in,Check out,Late minutes";
    const lines = selected.map((r) => [nameOf(r.employee_id, r.employee_name), fmtDate(r.date), r.status || "", r.check_in || "", r.check_out || "", r.late_minutes].join(","));
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `attendance-${month || "all"}.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Reports"
        description="Aggregates calculated from recorded attendance and leave data."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Attendance", href: "/hr/attendance" }, { label: "Reports" }]}
        icon={<BarChart3 className="h-6 w-6 text-primary" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select className="field sm:w-48" value={month} onChange={(e) => setMonth(e.target.value)}>
              <option value="">All recorded months</option>
              {months.map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
            <button type="button" className="btn btn-secondary" onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</button>
          </div>
        }
      />

      {loading ? <LoadingSkeleton variant="cards" /> : error ? (
        <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Present rate</p><p className="num mt-2 text-2xl font-bold">{selected.length ? `${rate}%` : "—"}</p><p className="mt-1 text-xs text-muted-foreground">{present} of {selected.length} records</p></div>
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Avg. logged hours</p><p className="num mt-2 text-2xl font-bold">{avgHours}{avgHours !== "—" ? "h" : ""}</p><p className="mt-1 text-xs text-muted-foreground">From check-in / check-out</p></div>
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Late arrivals</p><p className="num mt-2 text-2xl font-bold text-warning">{late.length}</p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><TrendingDown className="h-3 w-3" /> Records with late minutes</p></div>
            <div className="panel p-5"><p className="text-xs text-muted-foreground">Absent records</p><p className="num mt-2 text-2xl font-bold text-danger">{absent}</p><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><TrendingUp className="h-3 w-3" /> {onLeave} leave records</p></div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="panel overflow-hidden">
              <div className="border-b border-border p-4"><h3 className="text-sm font-semibold">Monthly breakdown</h3></div>
              <table className="data-table">
                <thead><tr><th>Month</th><th className="text-right">Records</th><th className="text-right">Present</th><th className="text-right">Absent</th><th className="text-right">Leave</th><th className="text-right">Rate</th></tr></thead>
                <tbody>
                  {months.map((m) => {
                    const r = rows.filter((x) => monthKey(x.date) === m);
                    const p = r.filter((x) => x.status === "present").length;
                    return <tr key={m}><td>{monthLabel(m)}</td><td className="num text-right">{r.length}</td><td className="num text-right text-success">{p}</td><td className="num text-right text-danger">{r.filter((x) => x.status === "absent").length}</td><td className="num text-right text-info">{r.filter((x) => x.status === "leave").length}</td><td className="num text-right">{r.length ? `${Math.round((p / r.length) * 100)}%` : "—"}</td></tr>;
                  })}
                  {months.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-sm text-muted-foreground">No attendance records found.</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="panel p-6">
              <h3 className="mb-4 text-sm font-semibold">By department (selected period)</h3>
              <div className="space-y-4">
                {departments.map((d) => (
                  <div key={d.dept}>
                    <div className="mb-1 flex items-center justify-between text-sm"><span>{d.dept}</span><span className="flex items-center gap-2"><span className="text-xs text-muted-foreground">{d.avg === "—" ? "—" : `${d.avg}h avg`}</span><span className="num font-semibold">{d.pct}%</span></span></div>
                    <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${d.pct}%` }} /></div>
                  </div>
                ))}
                {departments.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No department data for this period.</p>}
              </div>
            </div>
          </div>

          <div className="panel overflow-hidden">
            <div className="border-b border-border p-4"><h3 className="text-sm font-semibold">Late arrivals (selected period)</h3></div>
            <table className="data-table">
              <thead><tr><th>Employee</th><th className="text-right">Late count</th><th className="text-right">Avg. delay</th></tr></thead>
              <tbody>
                {lateByEmployee.map((l) => <tr key={l.id}><td>{nameOf(l.id)}</td><td className="num text-right text-warning">{l.count}</td><td className="num text-right text-muted-foreground">{l.avg} min</td></tr>)}
                {lateByEmployee.length === 0 && <tr><td colSpan={3} className="py-10 text-center text-sm text-muted-foreground">No late arrivals recorded in this period.</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="panel overflow-hidden">
            <div className="border-b border-border p-4"><h3 className="text-sm font-semibold">Leave records (selected period)</h3></div>
            <table className="data-table">
              <thead><tr><th>Employee</th><th className="hidden md:table-cell">Dates</th><th className="text-right">Days</th><th className="text-right">Status</th></tr></thead>
              <tbody>
                {monthLeaves.slice(0, 20).map((l) => <tr key={l.id}><td>{nameOf(l.employee_id)}</td><td className="hidden md:table-cell text-muted-foreground">{fmtDate(l.start_date)} – {fmtDate(l.end_date)}</td><td className="num text-right">{l.days}</td><td className="text-right text-muted-foreground">{l.status}</td></tr>)}
                {monthLeaves.length === 0 && <tr><td colSpan={4} className="py-10 text-center text-sm text-muted-foreground">No leave records in this period.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
