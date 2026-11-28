"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { LoadingSkeleton } from "@/components/common/LoadingSkeleton";
import { apiGet, apiPut } from "@/lib/api";
import { Calendar, ArrowLeft, CheckCircle, XCircle, Clock, User, FileText } from "lucide-react";

interface Leave {
  id: number;
  employee_id: number;
  employee_name?: string | null;
  employee_code?: string | null;
  leave_type_id: number | null;
  type: string | null;
  start_date: string;
  end_date: string;
  days: number;
  reason: string | null;
  status: string;
  rejection_reason: string | null;
  approved_by: number | null;
  applied_at: string | null;
  created_at: string | null;
}
interface Employee { id: number; full_name: string | null; department_name: string | null; designation: string | null; email: string | null; }
interface LeaveType { id: number; name: string; }
interface Page<T> { items: T[]; }
interface Response<T> { data: T; }

const fmt = (v?: string | null) => v ? new Date(v).toLocaleString() : "—";
const variant = (s: string) => s === "approved" ? "success" : s === "pending" ? "warning" : s === "rejected" ? "danger" : "muted";

export default function LeaveDetailPage() {
  const params = useParams<{ id: string }>();
  const [leave, setLeave] = useState<Leave | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [leaveType, setLeaveType] = useState<LeaveType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true); setError("");
      try {
        const [detail, empRes, types] = await Promise.all([
          apiGet<Response<Leave>>(`/hr/leaves/${params.id}`),
          apiGet<Page<Employee>>("/hr/employees?per_page=100"),
          apiGet<Page<LeaveType>>("/hr/leave-types?per_page=100"),
        ]);
        if (!active) return;
        setLeave(detail.data);
        setEmployee(empRes.items.find((e) => e.id === detail.data.employee_id) || null);
        setLeaveType(types.items.find((t) => t.id === detail.data.leave_type_id) || null);
      } catch { if (active) setError("Could not load this leave request."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [params.id]);

  async function decide(status: "approved" | "rejected") {
    if (!leave) return;
    setSaving(true); setError("");
    try {
      await apiPut(`/hr/leaves/${leave.id}`, {
        status,
        rejection_reason: status === "rejected" ? rejectReason.trim() || null : null,
      });
      setLeave(await apiGet<Response<Leave>>(`/hr/leaves/${leave.id}`).then((r) => r.data));
    } catch { setError(`Could not ${status} the request.`); }
    finally { setSaving(false); }
  }

  if (loading) return <LoadingSkeleton variant="detail" rows={8} />;
  if (!leave) return (
    <div className="space-y-6">
      <PageHeader title="Leave request" breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Leaves", href: "/hr/leaves" }]} />
      <div className="panel p-6 text-sm text-danger">{error || "Leave request not found."}</div>
    </div>
  );

  const timeline = [
    { date: fmt(leave.applied_at || leave.created_at), action: "Request submitted", icon: FileText },
    ...(leave.status !== "pending" ? [{ date: fmt(leave.created_at), action: `Request ${leave.status}`, icon: leave.status === "approved" ? CheckCircle : XCircle }] : []),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Leave request #${leave.id}`}
        description={employee?.full_name || leave.employee_name || `Employee #${leave.employee_id}`}
        breadcrumbs={[{ label: "HRM", href: "/hr" }, { label: "Leaves", href: "/hr/leaves" }, { label: `#${leave.id}` }]}
        icon={<Calendar className="h-6 w-6 text-primary" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/hr/leaves" className="btn btn-secondary"><ArrowLeft className="h-4 w-4" /> Back</Link>
            {leave.status === "pending" && (
              <>
                <button type="button" className="btn btn-danger" disabled={saving} onClick={() => void decide("rejected")}><XCircle className="h-4 w-4" /> Reject</button>
                <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void decide("approved")}><CheckCircle className="h-4 w-4" /> Approve</button>
              </>
            )}
          </div>
        }
      />

      {error && <div className="panel border-danger/30 p-4 text-sm text-danger">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="panel p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-lg font-bold text-primary">{(employee?.full_name || leave.employee_name || "#").slice(0, 2).toUpperCase()}</div>
              <div>
                <h3 className="text-lg font-semibold">{employee?.full_name || leave.employee_name || `Employee #${leave.employee_id}`}</h3>
                <p className="text-sm text-muted-foreground">{[employee?.designation, employee?.department_name].filter(Boolean).join(" · ") || "—"}</p>
                <p className="text-sm text-muted-foreground">{employee?.email || "—"}</p>
              </div>
            </div>
          </div>

          <div className="panel p-6">
            <h3 className="mb-4 text-lg font-semibold">Leave details</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-muted p-4"><p className="text-xs text-muted-foreground">Type</p><p className="text-sm font-medium">{leaveType?.name || leave.type || "—"}</p></div>
              <div className="rounded-xl bg-muted p-4"><p className="text-xs text-muted-foreground">Duration</p><p className="text-sm font-medium">{fmt(leave.start_date)} – {fmt(leave.end_date)}</p><p className="text-xs text-muted-foreground">{leave.days} day(s)</p></div>
              <div className="rounded-xl bg-muted p-4"><p className="text-xs text-muted-foreground">Applied at</p><p className="text-sm font-medium">{fmt(leave.applied_at || leave.created_at)}</p></div>
              <div className="rounded-xl bg-muted p-4"><p className="text-xs text-muted-foreground">Approved by</p><p className="text-sm font-medium">{leave.approved_by ? `#${leave.approved_by}` : "—"}</p></div>
            </div>
            <div className="mt-4 rounded-xl bg-muted p-4"><p className="text-xs text-muted-foreground">Reason</p><p className="text-sm">{leave.reason || "No reason provided."}</p></div>
            {leave.rejection_reason && <div className="mt-4 rounded-xl bg-danger/5 p-4"><p className="text-xs text-muted-foreground">Rejection reason</p><p className="text-sm">{leave.rejection_reason}</p></div>}
          </div>

          {leave.status === "pending" && (
            <div className="panel p-6">
              <h3 className="mb-4 text-lg font-semibold">Rejection note</h3>
              <textarea rows={3} className="field resize-none" placeholder="Reason for rejection (optional)" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="panel p-6">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</h3>
            <div className="text-center"><StatusBadge status={leave.status} variant={variant(leave.status)} /></div>
          </div>
          <div className="panel p-6">
            <h3 className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Activity</h3>
            <div className="space-y-4">
              {timeline.map((event, i) => (
                <div key={i} className="flex gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary"><event.icon className="h-4 w-4" /></div>
                  <div><p className="text-sm font-medium">{event.action}</p><p className="text-xs text-muted-foreground">{event.date}</p></div>
                </div>
              ))}
              {leave.status === "pending" && <div className="flex gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-warning/10 text-warning"><Clock className="h-4 w-4" /></div><div><p className="text-sm font-medium">Awaiting decision</p><p className="text-xs text-muted-foreground">Pending</p></div></div>}
            </div>
          </div>
          <div className="panel p-6 text-xs text-muted-foreground"><User className="mr-1 inline h-3 w-3" /> Employee #{leave.employee_id}</div>
        </div>
      </div>
    </div>
  );
}
