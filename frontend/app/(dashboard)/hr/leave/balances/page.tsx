"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { CalendarDays, Search, ChevronLeft, ChevronRight } from "lucide-react";

interface Balance {
  id: number;
  employee_id: number;
  leave_type_id: number | null;
  year: number;
  type: string;
  entitled: number;
  used: number;
  remaining: number;
  carried_forward: number;
}
interface Employee { id: number; full_name: string | null; department_name: string | null; }
interface Page<T> { items: T[]; total: number; page: number; pages: number; }

const PER_PAGE = 15;

export default function LeaveBalancesPage() {
  const [items, setItems] = useState<Balance[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const params: Record<string, string> = { page: String(page), per_page: String(PER_PAGE) };
    if (search) params.search = search;
    try {
      const res = await apiGet<Page<Balance>>("/hr/leave-balances", params);
      setItems(res.items || []); setTotal(res.total || 0); setPages(res.pages || 1);
    } catch { setItems([]); setError("Could not load leave balances."); }
    finally { setLoading(false); }
  }, [page, search]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    let active = true;
    apiGet<Page<Employee>>("/hr/employees?per_page=100").then((res) => { if (active) setEmployees(res.items || []); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const employee = (id: number) => employees.find((e) => e.id === id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Balances"
        description="Entitlements and remaining leave recorded per employee."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Leave", href: "/hr/leaves" }, { label: "Balances" }]}
        icon={<CalendarDays className="h-6 w-6 text-primary" />}
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error} <button type="button" className="btn btn-secondary ml-3" onClick={() => void load()}>Retry</button></div>}

      <div className="panel overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="relative max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input className="field pl-10" placeholder="Search leave type…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
        </div>
        {loading ? <LoadingSkeleton variant="table" rows={6} /> : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Employee</th><th className="hidden md:table-cell">Leave type</th><th className="hidden lg:table-cell">Year</th><th className="text-right">Entitled</th><th className="text-right">Used</th><th className="text-right">Remaining</th><th className="hidden xl:table-cell text-right">Carried</th></tr></thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id}>
                    <td><span className="font-medium">{employee(b.employee_id)?.full_name || `Employee #${b.employee_id}`}</span><span className="block text-xs text-muted-foreground">{employee(b.employee_id)?.department_name || "—"}</span></td>
                    <td className="hidden md:table-cell text-muted-foreground capitalize">{b.type}</td>
                    <td className="hidden lg:table-cell num text-muted-foreground">{b.year}</td>
                    <td className="num text-right text-muted-foreground">{b.entitled}</td>
                    <td className="num text-right">{b.used}</td>
                    <td className={`num text-right font-semibold ${b.remaining <= 2 ? "text-danger" : "text-success"}`}>{b.remaining}</td>
                    <td className="hidden xl:table-cell num text-right text-muted-foreground">{b.carried_forward}</td>
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={7} className="py-12 text-center text-sm text-muted-foreground">No leave balances found.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          <p className="text-xs text-muted-foreground">Showing {items.length} of {total} balance records</p>
          <div className="flex items-center gap-2">
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
            <span className="num text-xs text-muted-foreground">{page} / {pages}</span>
            <button type="button" className="btn btn-secondary h-8 w-8 px-0" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
