"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet } from "@/lib/api";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";

interface Leave {
  id: number;
  employee_id: number;
  employee_name: string | null;
  type: string | null;
  leave_type_id: number | null;
  start_date: string;
  end_date: string;
  status: string;
}
interface LeaveType { id: number; name: string; }
interface Page<T> { items: T[]; }

const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const colorFor = (index: number) => ["bg-info", "bg-danger", "bg-warning", "bg-success", "bg-primary"][index % 5];

export default function LeaveCalendarPage() {
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [types, setTypes] = useState<LeaveType[]>([]);
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const [leaveRes, typeRes] = await Promise.all([
          apiGet<Page<Leave>>("/hr/leaves?per_page=100&search=approved"),
          apiGet<Page<LeaveType>>("/hr/leave-types?per_page=100"),
        ]);
        if (!active) return;
        setLeaves((leaveRes.items || []).filter((l) => l.status === "approved"));
        setTypes(typeRes.items || []);
      } catch { if (active) setError("Could not load the leave calendar."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, []);

  const grid = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const first = new Date(year, month, 1).getDay();
    const count = new Date(year, month + 1, 0).getDate();
    return [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))];
  }, [cursor]);

  const typeName = (l: Leave) => types.find((t) => t.id === l.leave_type_id)?.name || l.type || "Leave";
  const typeColor = (l: Leave) => colorFor(Math.max(0, types.findIndex((t) => t.id === l.leave_type_id)));
  const eventsOn = (d: Date) => {
    const key = dayKey(d);
    return leaves.filter((l) => l.start_date.slice(0, 10) <= key && l.end_date.slice(0, 10) >= key);
  };
  const upcoming = leaves.filter((l) => new Date(l.end_date) >= new Date()).sort((a, b) => a.start_date.localeCompare(b.start_date));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Calendar"
        description="Approved leave requests shown by date."
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Leave", href: "/hr/leaves" }, { label: "Calendar" }]}
        icon={<Calendar className="h-6 w-6 text-primary" />}
      />

      {loading ? <LoadingSkeleton variant="page" /> : error ? (
        <div className="panel p-6 text-sm text-danger">{error}</div>
      ) : (
        <>
          <div className="panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
              <div className="flex items-center gap-2">
                <button type="button" className="btn btn-secondary h-8 w-8 px-0" aria-label="Previous month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}><ChevronLeft className="h-4 w-4" /></button>
                <h3 className="text-lg font-semibold">{cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h3>
                <button type="button" className="btn btn-secondary h-8 w-8 px-0" aria-label="Next month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}><ChevronRight className="h-4 w-4" /></button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {types.map((t, i) => <span key={t.id} className="flex items-center gap-2 text-xs text-muted-foreground"><span className={`h-3 w-3 rounded-full ${colorFor(i)}`} />{t.name}</span>)}
              </div>
            </div>
            <div className="p-4">
              <div className="mb-2 grid grid-cols-7 gap-2">{weekDays.map((d) => <div key={d} className="py-2 text-center text-xs font-medium text-muted-foreground">{d}</div>)}</div>
              <div className="grid grid-cols-7 gap-2">
                {grid.map((d, i) => {
                  if (!d) return <div key={`empty-${i}`} className="min-h-[80px] rounded-xl border border-border bg-muted/20" />;
                  const events = eventsOn(d);
                  const weekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <div key={dayKey(d)} className={`min-h-[80px] rounded-xl border border-border p-2 ${weekend ? "bg-muted/30" : "bg-card"}`}>
                      <span className={`text-sm font-medium ${weekend ? "text-muted-foreground" : ""}`}>{d.getDate()}</span>
                      <div className="mt-1 space-y-1">
                        {events.map((l) => <div key={l.id} className={`truncate rounded px-1.5 py-0.5 text-[10px] text-white ${typeColor(l)}`} title={`${l.employee_name || `Employee #${l.employee_id}`} · ${typeName(l)}`}>{l.employee_name?.split(" ")[0] || `#${l.employee_id}`}</div>)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="panel p-6">
            <h3 className="mb-4 text-sm font-semibold">Upcoming approved leave</h3>
            <div className="space-y-3">
              {upcoming.slice(0, 20).map((l) => (
                <div key={l.id} className="flex items-center justify-between gap-3 rounded-xl bg-muted p-3">
                  <div className="flex min-w-0 items-center gap-3"><span className={`h-8 w-2 rounded-full ${typeColor(l)}`} /><div><p className="truncate text-sm font-medium">{l.employee_name || `Employee #${l.employee_id}`}</p><p className="text-xs text-muted-foreground">{typeName(l)}</p></div></div>
                  <span className="text-xs text-muted-foreground">{l.start_date.slice(0, 10)} – {l.end_date.slice(0, 10)}</span>
                </div>
              ))}
              {upcoming.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No upcoming approved leave recorded.</p>}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
